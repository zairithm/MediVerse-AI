import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, X } from "lucide-react";
import { SymptomChecker } from "@/components/health/SymptomChecker";
import { URGENCY } from "@/components/health/SymptomResult";
import type { Urgency } from "@/lib/ai.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MediVerse — Know what your symptoms mean and what to do next" },
      {
        name: "description",
        content:
          "Describe your symptoms and get a clear next step, from home care to emergency. Keep vitals, medicines and appointments in one record.",
      },
    ],
  }),
  component: Home,
});

/* ECG-style trace. Each beat is a stop on the patient's path through the product. */
const BEATS = [
  { x: 150, label: "Describe symptoms" },
  { x: 450, label: "Get a next step" },
  { x: 750, label: "Log your vitals" },
  { x: 1050, label: "Share with your doctor" },
];

function beatPath() {
  let d = "M0 60";
  for (const b of BEATS) {
    d += ` L${b.x - 40} 60 L${b.x - 28} 52 L${b.x - 18} 60 L${b.x - 8} 60 L${b.x} 14 L${b.x + 9} 96 L${b.x + 18} 60 L${b.x + 40} 60 L${b.x + 56} 48 L${b.x + 72} 60`;
  }
  return `${d} L1200 60`;
}

function Trace() {
  return (
    <div className="relative mt-16 hidden md:block" aria-hidden="true">
      <svg viewBox="0 0 1200 110" className="h-auto w-full overflow-visible" preserveAspectRatio="none">
        <path
          d={beatPath()}
          fill="none"
          stroke="var(--brand)"
          strokeWidth="2"
          strokeLinejoin="round"
          className="trace-draw"
          style={{ "--len": 2200 } as React.CSSProperties}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="relative h-6">
        {BEATS.map((b) => (
          <span
            key={b.label}
            className="absolute -translate-x-1/2 text-sm font-medium whitespace-nowrap text-ink-2"
            style={{ left: `${(b.x / 1200) * 100}%` }}
          >
            {b.label}
          </span>
        ))}
      </div>
    </div>
  );
}

const RECORD = [
  ["Blood pressure", "121/78", "mmHg", "Normal"],
  ["Resting heart rate", "73", "bpm", "Normal"],
  ["Fasting glucose", "104", "mg/dL", "High"],
  ["Oxygen saturation", "98", "%", "Normal"],
] as const;

function Home() {
  return (
    <div>
      {/* Hero */}
      <section className="border-b border-line">
        <div className="shell grid gap-12 pt-14 pb-12 lg:grid-cols-[1fr_27rem] lg:gap-16 lg:pt-20">
          <div className="lg:pt-6">
            <h1 className="max-w-[16ch] text-[2.5rem] leading-[1.05] font-extrabold tracking-[-0.03em] sm:text-6xl">
              Know what your symptoms mean, and what to do next.
            </h1>
            <p className="mt-6 max-w-[52ch] text-lg text-ink-2">
              Describe how you feel in your own words. MediVerse tells you how urgent it looks, what it might be,
              and keeps your readings, medicines and appointments in one record you can show your doctor.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/login" search={{ mode: "signup" }} className="btn btn-primary btn-lg">
                Create free account
              </Link>
              <Link to="/features" className="btn btn-secondary btn-lg">
                See how it works
              </Link>
            </div>
            <p className="mt-5 text-sm text-ink-2">
              Free for individuals. Your data stays in your account and is never sold.
            </p>
          </div>

          <div className="panel p-5 sm:p-6">
            <h2 className="text-lg font-bold">Try a symptom check</h2>
            <p className="mb-5 text-sm text-ink-2">No account needed. Not a diagnosis.</p>
            <SymptomChecker compact />
          </div>
        </div>
        <div className="shell pb-10">
          <Trace />
        </div>
      </section>

      {/* Urgency scale */}
      <section className="shell py-20">
        <div className="grid gap-10 lg:grid-cols-[22rem_1fr]">
          <div>
            <h2 className="text-3xl font-bold">Every check ends with one clear next step</h2>
            <p className="mt-4 text-ink-2">
              Warning signs like chest pain or trouble breathing are screened by fixed medical rules first, so the
              AI can never talk them down. Then the model suggests likely causes and practical advice.
            </p>
          </div>
          <ol className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2">
            {(["self_care", "see_doctor", "urgent", "emergency"] as Urgency[]).map((k, i) => (
              <li key={k} className="bg-surface p-6">
                <div className="flex items-center gap-3">
                  <span className="num text-sm text-ink-3">{i + 1} of 4</span>
                  <span className={`h-2 flex-1 rounded-full ${URGENCY[k].bar}`} style={{ opacity: 0.35 + i * 0.2 }} />
                </div>
                <h3 className="mt-4 text-lg font-bold">{URGENCY[k].label}</h3>
                <p className="mt-1 text-[0.9375rem] text-ink-2">{URGENCY[k].detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Record */}
      <section className="border-y border-line bg-surface">
        <div className="shell grid items-center gap-12 py-20 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold">A health record that's actually kept up to date</h2>
            <p className="mt-4 max-w-[52ch] text-ink-2">
              Log a reading in two taps. MediVerse compares it with the usual adult range, charts the last 30 days,
              and keeps it next to your medicines, appointments and past symptom checks.
            </p>
            <ul className="mt-6 space-y-3">
              {[
                "Blood pressure, heart rate, glucose, oxygen and weight",
                "Medicine schedule with a daily checklist",
                "Upcoming visits with notes on what to bring",
                "An assistant that answers questions with cited sources",
              ].map((t) => (
                <li key={t} className="flex gap-3">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-brand" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>

          <figure className="panel overflow-hidden bg-ground">
            <figcaption className="flex items-baseline justify-between border-b border-line px-5 py-3">
              <span className="font-semibold">Latest readings</span>
              <span className="text-sm text-ink-2">Example record</span>
            </figcaption>
            <table className="w-full text-left">
              <tbody className="divide-y divide-line">
                {RECORD.map(([name, v, unit, status]) => (
                  <tr key={name}>
                    <td className="px-5 py-3.5 text-[0.9375rem]">{name}</td>
                    <td className="num px-2 py-3.5 text-right text-lg font-semibold">
                      {v} <span className="text-sm font-normal text-ink-2">{unit}</span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <span
                        className={`text-sm font-semibold ${status === "High" ? "text-amber" : "text-brand"}`}
                      >
                        {status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </figure>
        </div>
      </section>

      {/* Honesty */}
      <section className="shell py-20">
        <h2 className="max-w-[24ch] text-3xl font-bold">What MediVerse does, and what it doesn't</h2>
        <div className="mt-10 grid gap-10 md:grid-cols-2">
          <div>
            <h3 className="font-semibold">It will</h3>
            <ul className="mt-4 space-y-3 text-ink-2">
              {[
                "Help you decide whether to rest, book a visit or go to emergency",
                "Explain medical terms and conditions in plain language",
                "Keep your readings organised so appointments go faster",
              ].map((t) => (
                <li key={t} className="flex gap-3">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-brand" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold">It won't</h3>
            <ul className="mt-4 space-y-3 text-ink-2">
              {[
                "Diagnose you or replace an examination by a doctor",
                "Prescribe or change your medicines",
                "Share your data with anyone without your say-so",
              ].map((t) => (
                <li key={t} className="flex gap-3">
                  <X className="mt-1 h-4 w-4 shrink-0 text-signal" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="shell">
        <div className="flex flex-col items-start gap-6 rounded-lg bg-brand px-8 py-12 text-white sm:px-12 md:flex-row md:items-center md:justify-between dark:text-[#06231d]">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">Start your record in under a minute</h2>
            <p className="mt-2 opacity-85">Just a name, email and password. Add readings whenever you like.</p>
          </div>
          <Link
            to="/login"
            search={{ mode: "signup" }}
            className="btn btn-lg bg-white text-brand-ink hover:bg-white/90 dark:bg-[#06231d] dark:text-brand"
          >
            Create free account
          </Link>
        </div>
      </section>
    </div>
  );
}
