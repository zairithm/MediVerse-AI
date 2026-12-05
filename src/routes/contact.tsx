import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { CheckCircle2, Loader2, PhoneCall } from "lucide-react";
import { PageIntro } from "@/components/site/PageIntro";
import { submitContact } from "@/lib/site.functions";

export const Route = createFileRoute("/contact")({
  head: () => ({ meta: [{ title: "Contact — MediVerse" }] }),
  component: Contact,
});

const TOPICS = [
  ["general", "General question"],
  ["support", "Help with my account"],
  ["partnership", "Clinic or partnership"],
  ["press", "Press"],
] as const;

function Contact() {
  const [form, setForm] = useState({ name: "", email: "", topic: "general" as (typeof TOPICS)[number][0], message: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const send = useServerFn(submitContact);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await send({ data: form });
      if (res.ok) setSent(true);
      else setError(res.error);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't send your message. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageIntro title="Contact us">
        <p>Questions, feedback or partnership ideas. We reply within two working days.</p>
      </PageIntro>
      <section className="shell grid gap-12 py-14 lg:grid-cols-[1fr_20rem]">
        <div className="panel max-w-2xl p-6 sm:p-8">
          {sent ? (
            <div className="py-8 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-brand" />
              <h2 className="mt-4 text-xl font-bold">Message sent</h2>
              <p className="mt-2 text-ink-2">Thanks, {form.name.split(" ")[0]}. We'll reply to {form.email}.</p>
              <button
                className="btn btn-secondary mt-6"
                onClick={() => {
                  setSent(false);
                  setForm({ name: "", email: "", topic: "general", message: "" });
                }}
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-5" noValidate>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="c-name">Name</label>
                  <input id="c-name" className="field" autoComplete="name" value={form.name} onChange={set("name")} />
                </div>
                <div>
                  <label className="label" htmlFor="c-email">Email</label>
                  <input id="c-email" type="email" className="field" autoComplete="email" value={form.email} onChange={set("email")} />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="c-topic">Topic</label>
                <select id="c-topic" className="field" value={form.topic} onChange={set("topic")}>
                  {TOPICS.map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="c-msg">Message</label>
                <textarea id="c-msg" rows={6} className="field" value={form.message} onChange={set("message")} />
                <p className="help">Please don't include medical details here.</p>
              </div>
              {error ? <p role="alert" className="rounded-md bg-signal-soft px-3 py-2 text-sm text-signal">{error}</p> : null}
              <button className="btn btn-primary" disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Send message
              </button>
            </form>
          )}
        </div>

        <aside className="h-fit rounded-lg border border-signal/30 bg-signal-soft p-5 text-signal">
          <PhoneCall className="h-5 w-5" />
          <p className="mt-3 font-bold">Medical emergency?</p>
          <p className="mt-1 text-sm">
            Don't use this form. Call <strong>112</strong> or go to the nearest emergency department.
          </p>
        </aside>
      </section>
    </div>
  );
}
