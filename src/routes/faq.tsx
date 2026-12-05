import { createFileRoute, Link } from "@tanstack/react-router";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { PageIntro } from "@/components/site/PageIntro";

export const Route = createFileRoute("/faq")({
  head: () => ({ meta: [{ title: "FAQ — MediVerse" }] }),
  component: Faq,
});

const FAQS = [
  ["Can MediVerse diagnose me?", "No. It gives you a sense of how urgent your symptoms look and what they might be, so you can decide what to do next. Only a doctor who examines you can diagnose."],
  ["How does it decide something is an emergency?", "Before the AI runs, your description is checked against fixed rules for emergency signs like chest pain, stroke symptoms, trouble breathing or heavy bleeding. If any match, you're told to call 112, and the AI's answer can't lower that level."],
  ["Where do the answers come from?", "A large language model (GPT-OSS 120B, an open-weight model) writes the answer. When it needs facts, it searches the web and links the sources it used, so you can check them."],
  ["Do I need an account?", "Not for a quick symptom check on the home page. You need one to save checks, log readings, track medicines and use the assistant."],
  ["Who can see my data?", "Only you. We don't sell data or show ads. The text of a symptom check or question is sent to our AI provider to generate the answer, without your name or email."],
  ["Can I delete my data?", "Yes. You can delete any reading, check or conversation from inside the app. To delete your whole account, contact us."],
  ["What are the 'usual ranges' on my vitals?", "Typical adult reference ranges, for example blood pressure under 130/85 and fasting glucose 70–99 mg/dL. Your doctor may set different targets for you, and theirs take priority."],
  ["Is it free?", "Yes, for individuals. Family and clinic plans are planned for later."],
] as const;

function Faq() {
  return (
    <div>
      <PageIntro title="Frequently asked questions" />
      <section className="shell grid gap-12 py-12 lg:grid-cols-[1fr_18rem]">
        <Accordion type="single" collapsible className="max-w-3xl border-t border-line">
          {FAQS.map(([qn, a], i) => (
            <AccordionItem key={qn} value={`q${i}`} className="border-line">
              <AccordionTrigger className="py-5 text-left text-[1.0625rem] font-semibold hover:no-underline">
                {qn}
              </AccordionTrigger>
              <AccordionContent className="max-w-[62ch] pb-5 text-base leading-relaxed text-ink-2">{a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <aside className="h-fit border-l-2 border-brand pl-5">
          <p className="font-semibold">Didn't find your answer?</p>
          <p className="mt-1 text-ink-2">Send us a message and we'll reply within two working days.</p>
          <Link to="/contact" className="link mt-3 inline-block font-semibold">
            Contact us
          </Link>
        </aside>
      </section>
    </div>
  );
}
