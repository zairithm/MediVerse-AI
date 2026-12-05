import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/site/PageIntro";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ title: "Privacy policy — MediVerse" }] }),
  component: () => (
    <LegalPage
      title="Privacy policy"
      updated="5 December 2026"
      sections={[
        [
          "What we store",
          "Your name, email and a salted hash of your password; the readings, medicines, appointments, symptom checks and assistant conversations you add; and optional profile details such as year of birth and city.",
        ],
        [
          "How we use it",
          "Only to run the features you use: showing your charts and checklists, and giving the AI the context of a symptom check or question. We don't use your data for advertising.",
        ],
        [
          "AI processing",
          "When you run a symptom check or ask a question, the text you write is sent to our AI provider to generate the answer, and may be used to search the web for sources. Your name and email are not included.",
        ],
        [
          "Sharing",
          "We never sell personal data. We don't share it with anyone except the infrastructure and AI providers needed to run the service.",
        ],
        [
          "Your choices",
          "You can delete any reading, symptom check or conversation at any time from inside the app. To delete your whole account, contact us and we'll remove it within 30 days.",
        ],
        [
          "Security",
          "Sessions use secure, HTTP-only cookies, passwords are hashed with scrypt, and every request checks that the data belongs to the signed-in account.",
        ],
      ]}
    />
  ),
});
