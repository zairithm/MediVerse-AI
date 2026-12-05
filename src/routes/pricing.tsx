import { createFileRoute, Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { PageIntro } from "@/components/site/PageIntro";

export const Route = createFileRoute("/pricing")({
  head: () => ({ meta: [{ title: "Pricing — MediVerse" }] }),
  component: Pricing,
});

const PLANS = [
  {
    name: "Personal",
    price: "Free",
    per: "",
    body: "For keeping your own record.",
    cta: "Create free account",
    to: "/login" as const,
    features: ["Unlimited readings and charts", "Medicine checklist", "Appointment reminders", "Assistant with cited sources"],
  },
  {
    name: "Family",
    price: "₹149",
    per: "per month",
    body: "One account for up to five people.",
    cta: "Join the waitlist",
    to: "/contact" as const,
    featured: true,
    features: ["Everything in Personal", "Up to 5 profiles", "Shared medicine checklist", "PDF summary to share with a doctor"],
  },
  {
    name: "Clinics",
    price: "Custom",
    per: "",
    body: "For practices that want patients to arrive prepared.",
    cta: "Talk to us",
    to: "/contact" as const,
    features: ["Patient-shared records", "Pre-visit symptom summaries", "Your clinic's branding", "Data stays in India"],
  },
];

function Pricing() {
  return (
    <div>
      <PageIntro title="Free for individuals">
        <p>Family and clinic plans are coming soon. Everything you can do today is free.</p>
      </PageIntro>
      <section className="shell py-14">
        <div className="grid gap-6 lg:grid-cols-3">
          {PLANS.map((p) => (
            <div
              key={p.name}
              className={`panel flex flex-col p-7 ${p.featured ? "border-brand ring-1 ring-brand" : ""}`}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">{p.name}</h2>
                {p.featured ? <span className="rounded-sm bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand-ink">Coming soon</span> : null}
              </div>
              <p className="mt-1 text-ink-2">{p.body}</p>
              <p className="mt-6">
                <span className="num text-4xl font-extrabold tracking-tight">{p.price}</span>
                {p.per ? <span className="text-ink-2"> {p.per}</span> : null}
              </p>
              <ul className="mt-6 flex-1 space-y-2.5 text-[0.9375rem]">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2.5">
                    <Check className="mt-1 h-4 w-4 shrink-0 text-brand" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                to={p.to}
                search={p.to === "/login" ? { mode: "signup" } : {}}
                className={`btn mt-8 w-full ${p.featured || p.to === "/login" ? "btn-primary" : "btn-secondary"}`}
              >
                {p.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
