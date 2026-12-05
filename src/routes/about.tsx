import { createFileRoute, Link } from "@tanstack/react-router";
import { PageIntro } from "@/components/site/PageIntro";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [{ title: "About — MediVerse" }] }),
  component: About,
});

const PRINCIPLES = [
  ["Safety before cleverness", "Emergency signs are caught by fixed rules, not left to the model. When in doubt, we tell you to see a doctor."],
  ["Plain language", "No jargon without an explanation. If a term matters, we say what it means."],
  ["Show the source", "Answers link to where the information came from, so you can check it yourself."],
  ["Your data is yours", "No ads, no selling data. Delete anything, any time."],
] as const;

function About() {
  return (
    <div>
      <PageIntro title="Health information you can act on">
        <p>
          Most people search their symptoms before they see a doctor. The results are either terrifying or useless.
          MediVerse is our attempt at something better: a calm, clear next step, and a record that makes the
          doctor's visit go further.
        </p>
      </PageIntro>

      <section className="shell grid gap-12 py-16 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <h2 className="text-3xl font-bold">What we believe</h2>
          <p className="mt-4 max-w-[45ch] text-ink-2">
            Four rules shape every decision about what MediVerse says and how it says it.
          </p>
        </div>
        <dl className="divide-y divide-line border-y border-line">
          {PRINCIPLES.map(([t, b]) => (
            <div key={t} className="py-5">
              <dt className="font-semibold">{t}</dt>
              <dd className="mt-1 text-ink-2">{b}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="shell">
        <div className="panel flex flex-col gap-4 p-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold">Questions or feedback?</h2>
            <p className="mt-1 text-ink-2">We read every message.</p>
          </div>
          <Link to="/contact" className="btn btn-secondary">
            Contact us
          </Link>
        </div>
      </section>
    </div>
  );
}
