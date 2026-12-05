import { deleteCookie, getCookie, getRequestHeader, setCookie } from "@tanstack/react-start/server";
import { getDb } from "./db.server";
import { newToken, sha256 } from "./password.server";

export const SESSION_COOKIE = "mv_session";
const SESSION_DAYS = 30;

export type SessionUser = {
  id: number;
  name: string;
  email: string;
  birthYear: number | null;
  sex: string | null;
  city: string | null;
};

type UserRow = {
  id: number;
  name: string;
  email: string;
  birth_year: number | null;
  sex: string | null;
  city: string | null;
};

export function toSessionUser(row: UserRow): SessionUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    birthYear: row.birth_year,
    sex: row.sex,
    city: row.city,
  };
}

export function createSession(userId: number) {
  const token = newToken();
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5);
  getDb()
    .prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
    .run(sha256(token), userId, expires.toISOString());
  setCookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    // Secure only when the visitor is on https (Render sets x-forwarded-proto),
    // so the app also works over plain http on a laptop or college LAN.
    secure: getRequestHeader("x-forwarded-proto")?.split(",")[0]?.trim() === "https",
    path: "/",
    expires,
  });
}

export function destroySession() {
  const token = getCookie(SESSION_COOKIE);
  if (token) getDb().prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha256(token));
  deleteCookie(SESSION_COOKIE, { path: "/" });
}

export function getCurrentUser(): SessionUser | null {
  const token = getCookie(SESSION_COOKIE);
  if (!token) return null;
  const row = getDb()
    .prepare(
      `SELECT u.id, u.name, u.email, u.birth_year, u.sex, u.city, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`,
    )
    .get(sha256(token)) as (UserRow & { expires_at: string }) | undefined;
  if (!row) return null;
  if (new Date(row.expires_at) < new Date()) {
    destroySession();
    return null;
  }
  return toSessionUser(row);
}

export class AuthError extends Error {
  constructor() {
    super("Sign in to continue.");
  }
}

export function requireUser(): SessionUser {
  const user = getCurrentUser();
  if (!user) throw new AuthError();
  return user;
}

/** Fixed-window in-memory rate limit (per process). */
const buckets = new Map<string, { count: number; reset: number }>();
export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return;
  }
  b.count += 1;
  if (b.count > max) {
    throw new Error("Too many requests. Wait a minute and try again.");
  }
}
