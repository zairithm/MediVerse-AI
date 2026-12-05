import "./env.server";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { hashPassword } from "./password.server";

/**
 * SQLite database (Node's built-in `node:sqlite`, no native build step).
 * Path can be overridden with DATABASE_PATH, e.g. a mounted disk on Render.
 */
const DB_PATH = resolve(process.env["DATABASE_PATH"] ?? "data/mediverse.db");

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  birth_year    INTEGER,
  sex           TEXT,
  city          TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS vitals (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL,
  value       REAL NOT NULL,
  value2      REAL,
  note        TEXT,
  recorded_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS vitals_user_kind ON vitals(user_id, kind, recorded_at);

CREATE TABLE IF NOT EXISTS medications (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  dose       TEXT NOT NULL,
  times      TEXT NOT NULL,
  notes      TEXT,
  active     INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS medication_doses (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  medication_id INTEGER NOT NULL REFERENCES medications(id) ON DELETE CASCADE,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day           TEXT NOT NULL,
  slot          TEXT NOT NULL,
  taken_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(medication_id, day, slot)
);

CREATE TABLE IF NOT EXISTS appointments (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  doctor     TEXT NOT NULL,
  specialty  TEXT NOT NULL,
  location   TEXT,
  mode       TEXT NOT NULL DEFAULT 'in_person',
  starts_at  TEXT NOT NULL,
  notes      TEXT,
  status     TEXT NOT NULL DEFAULT 'scheduled',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS symptom_checks (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  symptoms   TEXT NOT NULL,
  result     TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role       TEXT NOT NULL,
  text       TEXT NOT NULL,
  sources    TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL,
  email      TEXT NOT NULL,
  topic      TEXT NOT NULL,
  message    TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS subscribers (
  email      TEXT PRIMARY KEY COLLATE NOCASE,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`;

export const DEMO_EMAIL = "demo@mediverse.ai";
export const DEMO_PASSWORD = "demo1234";

let db: DatabaseSync | undefined;

export function getDb(): DatabaseSync {
  if (db) return db;
  mkdirSync(dirname(DB_PATH), { recursive: true });
  db = new DatabaseSync(DB_PATH);
  db.exec(SCHEMA);
  seedDemo(db);
  return db;
}

function isoDaysAgo(days: number, hour = 8, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

/** Seeds a demo account with two weeks of realistic readings, once. */
function seedDemo(db: DatabaseSync) {
  const exists = db.prepare("SELECT id FROM users WHERE email = ?").get(DEMO_EMAIL);
  if (exists) return;

  const { lastInsertRowid } = db
    .prepare(
      "INSERT INTO users (name, email, password_hash, birth_year, sex, city) VALUES (?, ?, ?, ?, ?, ?)",
    )
    .run("Ananya Rao", DEMO_EMAIL, hashPassword(DEMO_PASSWORD), 1994, "female", "Bengaluru");
  const uid = Number(lastInsertRowid);

  const addVital = db.prepare(
    "INSERT INTO vitals (user_id, kind, value, value2, recorded_at) VALUES (?, ?, ?, ?, ?)",
  );
  const hr = [72, 76, 69, 81, 74, 70, 73, 75, 71, 78, 72, 70, 74, 73];
  const sys = [124, 126, 121, 129, 122, 119, 123, 127, 125, 121, 120, 122, 124, 121];
  const dia = [80, 82, 78, 85, 79, 77, 80, 83, 81, 78, 77, 79, 80, 78];
  const glu = [96, 101, 94, 108, 97, 92, 99, 104, 95, 93, 98, 96, 94, 95];
  const spo = [98, 97, 98, 96, 98, 99, 98, 97, 98, 98, 99, 97, 98, 98];
  for (let i = 0; i < 14; i++) {
    const day = 13 - i;
    addVital.run(uid, "heart_rate", hr[i]!, null, isoDaysAgo(day, 7, 30));
    addVital.run(uid, "blood_pressure", sys[i]!, dia[i]!, isoDaysAgo(day, 7, 35));
    addVital.run(uid, "spo2", spo[i]!, null, isoDaysAgo(day, 7, 40));
    if (i % 2 === 0) addVital.run(uid, "glucose", glu[i]!, null, isoDaysAgo(day, 8, 0));
    if (i % 4 === 0) addVital.run(uid, "weight", 61.8 - i * 0.05, null, isoDaysAgo(day, 7, 0));
  }

  const addMed = db.prepare(
    "INSERT INTO medications (user_id, name, dose, times, notes) VALUES (?, ?, ?, ?, ?)",
  );
  addMed.run(uid, "Vitamin D3", "60,000 IU", JSON.stringify(["09:00"]), "Weekly, after breakfast");
  addMed.run(uid, "Telmisartan", "20 mg", JSON.stringify(["08:00"]), "Blood pressure");
  addMed.run(uid, "Iron + folic acid", "1 tablet", JSON.stringify(["14:00"]), null);

  const addAppt = db.prepare(
    "INSERT INTO appointments (user_id, doctor, specialty, location, mode, starts_at, notes) VALUES (?, ?, ?, ?, ?, ?, ?)",
  );
  const soon = new Date();
  soon.setDate(soon.getDate() + 4);
  soon.setHours(10, 30, 0, 0);
  addAppt.run(
    uid,
    "Dr. Meera Iyer",
    "Cardiology",
    "Bannerghatta Road clinic",
    "in_person",
    soon.toISOString(),
    "BP follow-up, bring last 2 weeks of readings",
  );
  const later = new Date();
  later.setDate(later.getDate() + 19);
  later.setHours(17, 0, 0, 0);
  addAppt.run(uid, "Dr. Arjun Shetty", "General medicine", null, "video", later.toISOString(), null);
}
