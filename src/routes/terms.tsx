import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/site/PageIntro";

export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [{ title: "Terms of use — MediVerse" }] }),
  component: () => (
    <LegalPage
      title="Terms of use"
      updated="5 December 2026"
      sections={[
        [
          "Not medical advice",
          "MediVerse gives general health information. It does not diagnose, treat or prescribe, and it is not a substitute for a qualified doctor. Always seek professional advice about a medical condition.",
        ],
        [
          "Emergencies",
          "Do not use MediVerse in an emergency. If you think you may have a medical emergency, call 112 (India) or your local emergency number immediately.",
        ],
        [
          "Your account",
          "Keep your password private. You're responsible for activity on your account and for the accuracy of the information you enter.",
        ],
        [
          "AI answers",
          "AI-generated content can be incomplete or wrong. Check important information with a clinician and the cited sources before acting on it.",
        ],
        [
          "Acceptable use",
          "Don't misuse the service, try to access other people's data, or overload it with automated requests.",
        ],
        [
          "Changes",
          "We may update these terms. If a change is significant, we'll tell you by email or in the app before it takes effect.",
        ],
      ]}
    />
  ),
});
