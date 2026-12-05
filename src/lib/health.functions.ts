import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { VITAL_KINDS, VITALS, type VitalKind } from "./vitals";

export type Vital = {
  id: number;
  kind: VitalKind;
  value: number;
  value2: number | null;
  note: string | null;
  recordedAt: string;
};

export type Medication = {
  id: number;
  name: string;
  dose: string;
  times: string[];
  notes: string | null;
  active: boolean;
  /** Slots (HH:MM) already marked taken today. */
  takenToday: string[];
};

export type Appointment = {
  id: number;
  doctor: string;
  specialty: string;
  location: string | null;
  mode: "in_person" | "video";
  startsAt: string;
  notes: string | null;
  status: "scheduled" | "cancelled" | "completed";
};

export type SymptomCheck = {
  id: number;
  symptoms: string;
  result: import("./ai.functions").Prediction;
  createdAt: string;
};

async function ctx() {
  const { requireUser } = await import("@/server/auth.server");
  const { getDb } = await import("@/server/db.server");
  return { user: requireUser(), db: getDb() };
}

type VitalRow = {
  id: number;
  kind: VitalKind;
  value: number;
  value2: number | null;
  note: string | null;
  recorded_at: string;
};
const toVital = (r: VitalRow): Vital => ({
  id: r.id,
  kind: r.kind,
  value: r.value,
  value2: r.value2,
  note: r.note,
  recordedAt: r.recorded_at,
});

function today(tzOffsetMin: number) {
  return new Date(Date.now() - tzOffsetMin * 60_000).toISOString().slice(0, 10);
}

/* ----------------------------- Vitals ----------------------------- */

export const listVitals = createServerFn({ method: "GET" })
  .validator((d: unknown) =>
    z.object({ kind: z.enum(VITAL_KINDS).optional(), days: z.number().int().min(1).max(365).default(30) }).parse(d ?? {}),
  )
  .handler(async ({ data }): Promise<Vital[]> => {
    const { user, db } = await ctx();
    const since = new Date(Date.now() - data.days * 864e5).toISOString();
    const rows = data.kind
      ? db
          .prepare(
            "SELECT * FROM vitals WHERE user_id = ? AND kind = ? AND recorded_at >= ? ORDER BY recorded_at",
          )
          .all(user.id, data.kind, since)
      : db
          .prepare("SELECT * FROM vitals WHERE user_id = ? AND recorded_at >= ? ORDER BY recorded_at")
          .all(user.id, since);
    return (rows as VitalRow[]).map(toVital);
  });

const VitalInput = z
  .object({
    kind: z.enum(VITAL_KINDS),
    value: z.number(),
    value2: z.number().nullable().optional(),
    note: z.string().trim().max(200).optional(),
    recordedAt: z.string().datetime().optional(),
  })
  .superRefine((v, c) => {
    const def = VITALS[v.kind];
    if (v.value < def.min || v.value > def.max) {
      c.addIssue({ code: "custom", message: `${def.label} must be between ${def.min} and ${def.max}.` });
    }
    if (v.kind === "blood_pressure") {
      if (v.value2 == null || v.value2 < 30 || v.value2 > 160) {
        c.addIssue({ code: "custom", message: "Diastolic pressure must be between 30 and 160." });
      } else if (v.value2 >= v.value) {
        c.addIssue({ code: "custom", message: "Diastolic must be lower than systolic." });
      }
    }
  });

export const addVital = createServerFn({ method: "POST" })
  .validator((d: unknown) => VitalInput.parse(d))
  .handler(async ({ data }): Promise<Vital> => {
    const { user, db } = await ctx();
    const at = data.recordedAt ?? new Date().toISOString();
    const res = db
      .prepare("INSERT INTO vitals (user_id, kind, value, value2, note, recorded_at) VALUES (?, ?, ?, ?, ?, ?)")
      .run(user.id, data.kind, data.value, data.kind === "blood_pressure" ? data.value2! : null, data.note || null, at);
    return toVital(db.prepare("SELECT * FROM vitals WHERE id = ?").get(res.lastInsertRowid) as VitalRow);
  });

export const deleteVital = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ id: z.number().int() }).parse(d))
  .handler(async ({ data }) => {
    const { user, db } = await ctx();
    db.prepare("DELETE FROM vitals WHERE id = ? AND user_id = ?").run(data.id, user.id);
    return { ok: true as const };
  });

/* --------------------------- Medications -------------------------- */

const TimeList = z.array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour time like 08:00.")).min(1).max(6);

export const listMedications = createServerFn({ method: "GET" })
  .validator((d: unknown) => z.object({ tz: z.number().int().default(0) }).parse(d ?? {}))
  .handler(async ({ data }): Promise<Medication[]> => {
    const { user, db } = await ctx();
    const day = today(data.tz);
    const meds = db
      .prepare("SELECT * FROM medications WHERE user_id = ? ORDER BY active DESC, created_at")
      .all(user.id) as { id: number; name: string; dose: string; times: string; notes: string | null; active: number }[];
    const taken = db
      .prepare("SELECT medication_id, slot FROM medication_doses WHERE user_id = ? AND day = ?")
      .all(user.id, day) as { medication_id: number; slot: string }[];
    return meds.map((m) => ({
      id: m.id,
      name: m.name,
      dose: m.dose,
      times: (JSON.parse(m.times) as string[]).sort(),
      notes: m.notes,
      active: Boolean(m.active),
      takenToday: taken.filter((t) => t.medication_id === m.id).map((t) => t.slot),
    }));
  });

export const saveMedication = createServerFn({ method: "POST" })
  .validator((d: unknown) =>
    z
      .object({
        id: z.number().int().optional(),
        name: z.string().trim().min(1, "Enter the medicine name.").max(80),
        dose: z.string().trim().min(1, "Enter the dose.").max(40),
        times: TimeList,
        notes: z.string().trim().max(200).optional(),
        active: z.boolean().default(true),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { user, db } = await ctx();
    const times = JSON.stringify([...new Set(data.times)].sort());
    if (data.id) {
      db.prepare(
        "UPDATE medications SET name = ?, dose = ?, times = ?, notes = ?, active = ? WHERE id = ? AND user_id = ?",
      ).run(data.name, data.dose, times, data.notes || null, data.active ? 1 : 0, data.id, user.id);
    } else {
      db.prepare("INSERT INTO medications (user_id, name, dose, times, notes) VALUES (?, ?, ?, ?, ?)").run(
        user.id,
        data.name,
        data.dose,
        times,
        data.notes || null,
      );
    }
    return { ok: true as const };
  });

export const deleteMedication = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ id: z.number().int() }).parse(d))
  .handler(async ({ data }) => {
    const { user, db } = await ctx();
    db.prepare("DELETE FROM medications WHERE id = ? AND user_id = ?").run(data.id, user.id);
    return { ok: true as const };
  });

export const toggleDose = createServerFn({ method: "POST" })
  .validator((d: unknown) =>
    z.object({ medicationId: z.number().int(), slot: z.string(), taken: z.boolean(), tz: z.number().int().default(0) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { user, db } = await ctx();
    const own = db.prepare("SELECT 1 FROM medications WHERE id = ? AND user_id = ?").get(data.medicationId, user.id);
    if (!own) throw new Error("Medication not found.");
    const day = today(data.tz);
    if (data.taken) {
      db.prepare(
        "INSERT OR IGNORE INTO medication_doses (medication_id, user_id, day, slot) VALUES (?, ?, ?, ?)",
      ).run(data.medicationId, user.id, day, data.slot);
    } else {
      db.prepare("DELETE FROM medication_doses WHERE medication_id = ? AND day = ? AND slot = ?").run(
        data.medicationId,
        day,
        data.slot,
      );
    }
    return { ok: true as const };
  });

/* -------------------------- Appointments -------------------------- */

type ApptRow = {
  id: number;
  doctor: string;
  specialty: string;
  location: string | null;
  mode: Appointment["mode"];
  starts_at: string;
  notes: string | null;
  status: Appointment["status"];
};
const toAppt = (r: ApptRow): Appointment => ({
  id: r.id,
  doctor: r.doctor,
  specialty: r.specialty,
  location: r.location,
  mode: r.mode,
  startsAt: r.starts_at,
  notes: r.notes,
  status: r.status,
});

export const listAppointments = createServerFn({ method: "GET" }).handler(async (): Promise<Appointment[]> => {
  const { user, db } = await ctx();
  return (db.prepare("SELECT * FROM appointments WHERE user_id = ? ORDER BY starts_at").all(user.id) as ApptRow[]).map(
    toAppt,
  );
});

export const saveAppointment = createServerFn({ method: "POST" })
  .validator((d: unknown) =>
    z
      .object({
        id: z.number().int().optional(),
        doctor: z.string().trim().min(2, "Enter the doctor's name.").max(80),
        specialty: z.string().trim().min(2, "Enter the specialty.").max(60),
        location: z.string().trim().max(120).optional(),
        mode: z.enum(["in_person", "video"]),
        startsAt: z.string().datetime({ message: "Pick a date and time." }),
        notes: z.string().trim().max(300).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { user, db } = await ctx();
    if (data.id) {
      db.prepare(
        "UPDATE appointments SET doctor = ?, specialty = ?, location = ?, mode = ?, starts_at = ?, notes = ? WHERE id = ? AND user_id = ?",
      ).run(data.doctor, data.specialty, data.location || null, data.mode, data.startsAt, data.notes || null, data.id, user.id);
    } else {
      db.prepare(
        "INSERT INTO appointments (user_id, doctor, specialty, location, mode, starts_at, notes) VALUES (?, ?, ?, ?, ?, ?, ?)",
      ).run(user.id, data.doctor, data.specialty, data.location || null, data.mode, data.startsAt, data.notes || null);
    }
    return { ok: true as const };
  });

export const setAppointmentStatus = createServerFn({ method: "POST" })
  .validator((d: unknown) =>
    z.object({ id: z.number().int(), status: z.enum(["scheduled", "cancelled", "completed"]) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { user, db } = await ctx();
    db.prepare("UPDATE appointments SET status = ? WHERE id = ? AND user_id = ?").run(data.status, data.id, user.id);
    return { ok: true as const };
  });

/* ------------------------- Symptom checks ------------------------- */

export const listSymptomChecks = createServerFn({ method: "GET" }).handler(async (): Promise<SymptomCheck[]> => {
  const { user, db } = await ctx();
  const rows = db
    .prepare("SELECT * FROM symptom_checks WHERE user_id = ? ORDER BY created_at DESC LIMIT 50")
    .all(user.id) as { id: number; symptoms: string; result: string; created_at: string }[];
  return rows.map((r) => ({ id: r.id, symptoms: r.symptoms, result: JSON.parse(r.result), createdAt: r.created_at }));
});

export const deleteSymptomCheck = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ id: z.number().int() }).parse(d))
  .handler(async ({ data }) => {
    const { user, db } = await ctx();
    db.prepare("DELETE FROM symptom_checks WHERE id = ? AND user_id = ?").run(data.id, user.id);
    return { ok: true as const };
  });

/* ---------------------------- Overview ---------------------------- */

export type Overview = {
  latest: Partial<Record<VitalKind, Vital>>;
  readingsThisWeek: number;
  nextAppointment: Appointment | null;
  dosesDueToday: number;
  dosesTakenToday: number;
  recentChecks: SymptomCheck[];
};

export const getOverview = createServerFn({ method: "GET" })
  .validator((d: unknown) => z.object({ tz: z.number().int().default(0) }).parse(d ?? {}))
  .handler(async ({ data }): Promise<Overview> => {
    const { user, db } = await ctx();
    const latest: Overview["latest"] = {};
    for (const kind of VITAL_KINDS) {
      const r = db
        .prepare("SELECT * FROM vitals WHERE user_id = ? AND kind = ? ORDER BY recorded_at DESC LIMIT 1")
        .get(user.id, kind) as VitalRow | undefined;
      if (r) latest[kind] = toVital(r);
    }
    const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();
    const { n } = db
      .prepare("SELECT COUNT(*) AS n FROM vitals WHERE user_id = ? AND recorded_at >= ?")
      .get(user.id, weekAgo) as { n: number };
    const next = db
      .prepare(
        "SELECT * FROM appointments WHERE user_id = ? AND status = 'scheduled' AND starts_at >= ? ORDER BY starts_at LIMIT 1",
      )
      .get(user.id, new Date().toISOString()) as ApptRow | undefined;
    const meds = db
      .prepare("SELECT times FROM medications WHERE user_id = ? AND active = 1")
      .all(user.id) as { times: string }[];
    const due = meds.reduce((s, m) => s + (JSON.parse(m.times) as string[]).length, 0);
    const { t } = db
      .prepare(
        `SELECT COUNT(*) AS t FROM medication_doses d JOIN medications m ON m.id = d.medication_id
         WHERE d.user_id = ? AND d.day = ? AND m.active = 1`,
      )
      .get(user.id, today(data.tz)) as { t: number };
    const checks = db
      .prepare("SELECT * FROM symptom_checks WHERE user_id = ? ORDER BY created_at DESC LIMIT 3")
      .all(user.id) as { id: number; symptoms: string; result: string; created_at: string }[];
    return {
      latest,
      readingsThisWeek: n,
      nextAppointment: next ? toAppt(next) : null,
      dosesDueToday: due,
      dosesTakenToday: t,
      recentChecks: checks.map((r) => ({
        id: r.id,
        symptoms: r.symptoms,
        result: JSON.parse(r.result),
        createdAt: r.created_at,
      })),
    };
  });
