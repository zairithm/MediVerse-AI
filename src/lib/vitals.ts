/** Shared vital definitions, used by the server (validation) and the UI (labels, ranges). */

export const VITAL_KINDS = ["blood_pressure", "heart_rate", "glucose", "spo2", "weight"] as const;
export type VitalKind = (typeof VITAL_KINDS)[number];

export type VitalDef = {
  label: string;
  unit: string;
  min: number;
  max: number;
  /** Typical adult reference range for value (systolic for BP). */
  range: [number, number];
  range2?: [number, number];
  hint: string;
};

export const VITALS: Record<VitalKind, VitalDef> = {
  blood_pressure: {
    label: "Blood pressure",
    unit: "mmHg",
    min: 60,
    max: 260,
    range: [90, 129],
    range2: [60, 84],
    hint: "Seated, after 5 minutes of rest",
  },
  heart_rate: {
    label: "Resting heart rate",
    unit: "bpm",
    min: 25,
    max: 240,
    range: [60, 100],
    hint: "Measured at rest",
  },
  glucose: {
    label: "Fasting glucose",
    unit: "mg/dL",
    min: 20,
    max: 600,
    range: [70, 99],
    hint: "After 8 hours without food",
  },
  spo2: {
    label: "Oxygen saturation",
    unit: "%",
    min: 50,
    max: 100,
    range: [95, 100],
    hint: "Pulse oximeter reading",
  },
  weight: {
    label: "Weight",
    unit: "kg",
    min: 2,
    max: 400,
    range: [0, 999],
    hint: "Morning, before breakfast",
  },
};

export type VitalStatus = "normal" | "high" | "low" | "none";

export function vitalStatus(kind: VitalKind, value: number, value2?: number | null): VitalStatus {
  if (kind === "weight") return "none";
  const def = VITALS[kind];
  if (value > def.range[1] || (def.range2 && value2 != null && value2 > def.range2[1])) return "high";
  if (value < def.range[0] || (def.range2 && value2 != null && value2 < def.range2[0])) return "low";
  return "normal";
}

export function formatVital(kind: VitalKind, value: number, value2?: number | null) {
  if (kind === "blood_pressure") return `${Math.round(value)}/${Math.round(value2 ?? 0)}`;
  if (kind === "weight") return value.toFixed(1);
  return String(Math.round(value));
}
