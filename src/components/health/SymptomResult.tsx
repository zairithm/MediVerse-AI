import { AlertTriangle, ExternalLink, Info, PhoneCall } from "lucide-react";
import type { Prediction, Urgency } from "@/lib/ai.functions";
import { renderMarkdown } from "@/lib/render-md";

export const URGENCY: Record<Urgency, { label: string; detail: string; tone: string; bar: string }> = {
  emergency: {
    label: "Get emergency care now",
    detail: "Call 112 or go to the nearest emergency department.",
    tone: "bg-signal-soft text-signal border-signal/30",
    bar: "bg-signal",
  },
  urgent: {
    label: "See a doctor today",
    detail: "Visit a clinic or urgent care within the next few hours.",
    tone: "bg-amber-soft text-amber border-amber/30",
    bar: "bg-amber",
  },
  see_doctor: {
    label: "Book a doctor's visit",
    detail: "Arrange an appointment in the next few days.",
    tone: "bg-brand-soft text-brand-ink border-brand/25",
    bar: "bg-brand",
  },
  self_care: {
    label: "Likely manageable at home",
    detail: "Rest, fluids and watch for changes.",
    tone: "bg-brand-soft text-brand-ink border-brand/25",
    bar: "bg-brand",
  },
};

export function UrgencyBadge({ urgency }: { urgency: Urgency }) {
  const u = URGENCY[urgency];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-xs font-semibold ${u.tone}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${u.bar}`} />
      {u.label}
    </span>
  );
}

export function SymptomResult({ result }: { result: Prediction }) {
  const u = URGENCY[result.urgency];
  return (
    <div className="space-y-5">
      <div className={`flex gap-3 rounded-md border p-4 ${u.tone}`}>
        {result.urgency === "emergency" ? (
          <PhoneCall className="mt-0.5 h-5 w-5 shrink-0" />
        ) : (
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
        )}
        <div>
          <p className="font-bold">{u.label}</p>
          <p className="text-sm opacity-90">{u.detail}</p>
        </div>
      </div>

      {result.conditions.length ? (
        <div>
          <h3 className="text-sm font-semibold">Possible causes</h3>
          <p className="text-[0.8125rem] text-ink-2">Relative likelihood based on what you described.</p>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {result.conditions.map((c) => (
              <li key={c.name} className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 py-3">
                <span className="font-medium">{c.name}</span>
                <span className="num text-sm text-ink-2">{c.risk}%</span>
                <div className="col-span-2 mt-2 h-1 overflow-hidden rounded-full bg-muted">
                  <div className="h-full bg-brand transition-[width] duration-700" style={{ width: `${c.risk}%` }} />
                </div>
                <p className="col-span-2 mt-1.5 text-sm text-ink-2">{c.why}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div>
        <h3 className="text-sm font-semibold">What to do next</h3>
        <div className="mt-1.5 text-[0.9375rem] text-ink-2">{renderMarkdown(result.advice)}</div>
      </div>

      {result.redFlags.length ? (
        <div>
          <h3 className="text-sm font-semibold">Get help fast if you notice</h3>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[0.9375rem] text-ink-2">
            {result.redFlags.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {result.sources.length ? (
        <div>
          <h3 className="text-sm font-semibold">Sources</h3>
          <ul className="mt-1.5 space-y-1 text-sm">
            {result.sources.map((s) => (
              <li key={s.url} className="flex items-center gap-1.5 truncate">
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-ink-3" />
                <a href={s.url} target="_blank" rel="noreferrer" className="link truncate">
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {result.note ? (
        <p className="flex gap-2 text-[0.8125rem] text-ink-2">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          {result.note}
        </p>
      ) : null}
    </div>
  );
}
