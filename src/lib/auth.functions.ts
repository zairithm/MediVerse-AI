import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export type { SessionUser } from "@/server/auth.server";

const SignUpInput = z.object({
  name: z.string().trim().min(2, "Enter your full name.").max(80),
  email: z.string().trim().email("Enter a valid email address.").max(160),
  password: z.string().min(8, "Use at least 8 characters for your password.").max(200),
});

const SignInInput = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

const ProfileInput = z.object({
  name: z.string().trim().min(2).max(80),
  birthYear: z.number().int().min(1900).max(new Date().getFullYear()).nullable(),
  sex: z.enum(["female", "male", "other"]).nullable(),
  city: z.string().trim().max(80).nullable(),
});

export type AuthResult = { ok: true } | { ok: false; error: string };

function firstIssue(err: z.ZodError) {
  return err.issues[0]?.message ?? "Check the form and try again.";
}

export const getSession = createServerFn({ method: "GET" }).handler(async () => {
  const { getCurrentUser } = await import("@/server/auth.server");
  return getCurrentUser();
});

export const signUp = createServerFn({ method: "POST" })
  .validator((d: unknown) => d as z.input<typeof SignUpInput>)
  .handler(async ({ data }): Promise<AuthResult> => {
    const parsed = SignUpInput.safeParse(data);
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
    const { getDb } = await import("@/server/db.server");
    const { hashPassword } = await import("@/server/password.server");
    const { createSession, rateLimit } = await import("@/server/auth.server");
    rateLimit(`signup:${parsed.data.email}`, 5, 60_000);

    const db = getDb();
    const taken = db.prepare("SELECT 1 FROM users WHERE email = ?").get(parsed.data.email);
    if (taken) return { ok: false, error: "An account with this email already exists. Sign in instead." };

    const res = db
      .prepare("INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)")
      .run(parsed.data.name, parsed.data.email, hashPassword(parsed.data.password));
    createSession(Number(res.lastInsertRowid));
    return { ok: true };
  });

export const signIn = createServerFn({ method: "POST" })
  .validator((d: unknown) => d as z.input<typeof SignInInput>)
  .handler(async ({ data }): Promise<AuthResult> => {
    const parsed = SignInInput.safeParse(data);
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
    const { getDb } = await import("@/server/db.server");
    const { verifyPassword } = await import("@/server/password.server");
    const { createSession, rateLimit } = await import("@/server/auth.server");
    rateLimit(`signin:${parsed.data.email.toLowerCase()}`, 10, 60_000);

    const row = getDb()
      .prepare("SELECT id, password_hash FROM users WHERE email = ?")
      .get(parsed.data.email) as { id: number; password_hash: string } | undefined;
    if (!row || !verifyPassword(parsed.data.password, row.password_hash)) {
      return { ok: false, error: "That email and password don't match an account." };
    }
    createSession(row.id);
    return { ok: true };
  });

export const signInDemo = createServerFn({ method: "POST" }).handler(async (): Promise<AuthResult> => {
  const { getDb, DEMO_EMAIL } = await import("@/server/db.server");
  const { createSession } = await import("@/server/auth.server");
  const row = getDb().prepare("SELECT id FROM users WHERE email = ?").get(DEMO_EMAIL) as
    | { id: number }
    | undefined;
  if (!row) return { ok: false, error: "The demo account isn't available." };
  createSession(row.id);
  return { ok: true };
});

export const signOut = createServerFn({ method: "POST" }).handler(async () => {
  const { destroySession } = await import("@/server/auth.server");
  destroySession();
  return { ok: true as const };
});

export const updateProfile = createServerFn({ method: "POST" })
  .validator((d: unknown) => ProfileInput.parse(d))
  .handler(async ({ data }) => {
    const { requireUser } = await import("@/server/auth.server");
    const { getDb } = await import("@/server/db.server");
    const user = requireUser();
    getDb()
      .prepare("UPDATE users SET name = ?, birth_year = ?, sex = ?, city = ? WHERE id = ?")
      .run(data.name, data.birthYear, data.sex, data.city || null, user.id);
    return { ok: true as const };
  });
