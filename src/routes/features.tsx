import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, CalendarDays, MessageSquareText, Pill, Stethoscope, UserRound } from "lucide-react";
import { PageIntro } from "@/components/site/PageIntro";

export const Route = createFileRoute("/features")({
  head: () => ({
    meta: [
      { title: "How it works — MediVerse" },
      {
        name: "description",
        content: "How a MediVerse symptom check works, from rule-based warning screening to AI analysis with sources.",
      },
    ],
  }),
  component: Features,
});

const STEPS = [
  {
    title: "You describe it in your own words",
    body: "No forms with 40 checkboxes. Write what you'd tell a doctor, plus your age and how long it's been going on if you like.",
  },
  {
    title: "Warning signs are screened by fixed rules",
    body: "Before any AI runs, your text is checked against a list of emergency signs such as chest pain, stroke symptoms, trouble breathing and heavy bleeding. If one matches, you're told to get help immediately, and the AI can't lower that.",
  },
  {
    title: "The AI suggests likely causes, with sources",
    body: "A language model looks at your description, searches trusted medical sources when it needs to, and returns likely causes, practical next steps and the signs that should make you seek care fast.",
  },
  {
    title: "It's saved to your record",
    body: "If you're signed in, the check is kept in your history next to your readings and medicines, so you can show your doctor exactly what you noticed and when.",
  },
];

const MODULES = [
  [Stethoscope, "Symptom check", "Urgency level, likely causes, next steps and red flags for anything you describe."],
  [MessageSquareText, "Ask a question", "Plain-language answers about conditions, tests and medicines, with links to the sources used."],
  [Activity, "Vitals", "Blood pressure, heart rate, glucose, oxygen and weight, charted against the usual adult range."],
  [Pill, "Medicines", "Your schedule as a daily checklist, so you know whether you've taken today's dose."],
  [CalendarDays, "Appointments", "Upcoming visits with notes on what to bring and ask."],
  [UserRound, "Profile", "Age and sex make symptom checks more relevant. Only you can see them."],
] as const;

function Features() {
  return (
    <div>
      <PageIntro title="How a symptom check works">
        <p>Four steps, designed so that the most serious cases are never left to a model's judgement alone.</p>
      </PageIntro>

      <section className="shell py-16">
        <ol className="relative max-w-3xl border-l-2 border-line">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative pb-12 pl-10 last:pb-0">
              <span className="num absolute top-0 -left-[1.0625rem] grid h-8 w-8 place-items-center rounded-full border-2 border-brand bg-ground text-sm font-bold text-brand">
                {i + 1}
              </span>
              <h2 className="pt-0.5 text-xl font-bold">{s.title}</h2>
              <p className="mt-2 max-w-[60ch] text-ink-2">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y border-line bg-surface">
        <div className="shell py-16">
          <h2 className="text-3xl font-bold">What's in your account</h2>
          <dl className="mt-10 grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map(([Icon, title, body]) => (
              <div key={title}>
                <dt className="flex items-center gap-2.5 font-semibold">
                  <Icon className="h-5 w-5 text-brand" />
                  {title}
                </dt>
                <dd className="mt-2 text-ink-2">{body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="shell py-16">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold">Built on</h2>
          <p className="mt-4 text-ink-2">
            Answers come from GPT-OSS 120B, an open-weight model running on Groq, with live web search through Tavily for citations. Your
            account data lives in our database and is only read for requests you make while signed in.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/login" search={{ mode: "signup" }} className="btn btn-primary btn-lg">
              Create free account
            </Link>
            <Link to="/faq" className="btn btn-secondary btn-lg">
              Read the FAQ
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
