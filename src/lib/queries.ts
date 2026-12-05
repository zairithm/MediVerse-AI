import { queryOptions } from "@tanstack/react-query";
import {
  getOverview,
  listAppointments,
  listMedications,
  listSymptomChecks,
  listVitals,
} from "./health.functions";
import { getAiStatus, getChatHistory } from "./ai.functions";
import type { VitalKind } from "./vitals";

export const tz = () => (typeof window === "undefined" ? 0 : new Date().getTimezoneOffset());

export const q = {
  overview: () => queryOptions({ queryKey: ["overview"], queryFn: () => getOverview({ data: { tz: tz() } }) }),
  vitals: (days = 30, kind?: VitalKind) =>
    queryOptions({ queryKey: ["vitals", days, kind ?? "all"], queryFn: () => listVitals({ data: { days, kind } }) }),
  medications: () =>
    queryOptions({ queryKey: ["medications"], queryFn: () => listMedications({ data: { tz: tz() } }) }),
  appointments: () => queryOptions({ queryKey: ["appointments"], queryFn: () => listAppointments() }),
  checks: () => queryOptions({ queryKey: ["checks"], queryFn: () => listSymptomChecks() }),
  chat: () => queryOptions({ queryKey: ["chat"], queryFn: () => getChatHistory() }),
  aiStatus: () => queryOptions({ queryKey: ["ai-status"], queryFn: () => getAiStatus(), staleTime: Infinity }),
};

export function formatDateTime(iso: string, opts?: Intl.DateTimeFormatOptions) {
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    ...opts,
  });
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

/** SQLite datetime('now') is UTC without a zone marker. */
export function sqlDate(s: string) {
  return s.includes("T") ? s : `${s.replace(" ", "T")}Z`;
}
