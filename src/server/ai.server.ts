import { createGroq } from "@ai-sdk/groq";
import { Output, generateText, stepCountIs, tool } from "ai";

type GenOpts = Parameters<typeof generateText>[0];
import { z } from "zod";
import { env } from "./env.server";
import { hasTavily, tavilySearch } from "./tavily.server";
import type { ChatReply, Prediction, Source, Urgency } from "@/lib/ai.functions";

const MODEL = env("GROQ_MODEL") ?? "openai/gpt-oss-120b";

const SYSTEM = `You are MediVerse, a careful health information assistant for patients and families.
- Answer in the user's language, clearly and briefly: short paragraphs or bullets.
- Use the web_search tool for medical facts you should verify or anything time-sensitive. Prefer sources like WHO, NHS, CDC, ICMR, Mayo Clinic, MedlinePlus.
- Never give a definitive diagnosis or prescribe. Suggest seeing a clinician when it matters.
- If the message describes a possible emergency (chest pain, stroke signs, severe bleeding, trouble breathing, fainting, suicidal thoughts), say so in the first line and tell them to call 112 (India) or their local emergency number now.`;

function buildModel() {
  const key = env("GROQ_API_KEY");
  if (!key) return null;
  return createGroq({ apiKey: key })(MODEL);
}

function searchTool(sources: Source[]) {
  return tool({
    description: "Search the live web (Tavily) for medical or health information and recent sources.",
    inputSchema: z.object({ query: z.string().describe("The search query") }),
    execute: async ({ query }: { query: string }) => {
      const res = await tavilySearch(query, { maxResults: 5 });
      if (!res) return { note: "Web search is not available. Answer from your own knowledge and do not search again." };
      for (const r of res.results) {
        if (r.url && !sources.some((s) => s.url === r.url)) sources.push({ title: r.title, url: r.url });
      }
      return {
        answer: res.answer ?? null,
        results: res.results.map((r) => ({ title: r.title, url: r.url, snippet: r.content.slice(0, 600) })),
      };
    },
  });
}

/**
 * Call the model, retrying once. Some models (e.g. gpt-oss) occasionally emit a
 * malformed or unexpected tool call, which the provider rejects; a retry fixes it.
 */
async function generate(opts: GenOpts) {
  try {
    return await generateText(opts);
  } catch (first) {
    console.warn("[ai] retrying after:", first instanceof Error ? first.message : first);
    return await generateText(opts);
  }
}

/* -------------------- Rule-based red-flag screening -------------------- */
/* Runs on every symptom check, with or without an AI key. */

const RED_FLAGS: { re: RegExp; label: string; level: Urgency }[] = [
  { re: /chest (pain|tightness|pressure)|pain in (my )?chest/i, label: "Chest pain or pressure", level: "emergency" },
  { re: /(can'?t|cannot|trouble|difficulty|hard to) breath|shortness of breath|breathless|gasping/i, label: "Difficulty breathing", level: "emergency" },
  { re: /face (droop|drooping)|slurred speech|one side (of )?(my )?(body|face)|sudden (numbness|weakness)/i, label: "Possible stroke signs", level: "emergency" },
  { re: /faint(ed|ing)?|passed out|unconscious|seizure|fit\b/i, label: "Fainting or seizure", level: "emergency" },
  { re: /(heavy|severe|won'?t stop) bleeding|vomiting blood|blood in (vomit|stool)|black stool/i, label: "Serious bleeding", level: "emergency" },
  { re: /suicid|kill myself|end my life|self.?harm/i, label: "Thoughts of self-harm", level: "emergency" },
  { re: /stiff neck.*fever|fever.*stiff neck|rash that doesn'?t fade/i, label: "Fever with stiff neck or non-fading rash", level: "emergency" },
  { re: /worst headache|sudden severe headache|thunderclap/i, label: "Sudden severe headache", level: "urgent" },
  { re: /fever.{0,40}(\b[4-9]|\d{2})\s*days|high fever|10[4-9](\.\d)?\s*°?f|4[0-2](\.\d)?\s*°?c/i, label: "High or prolonged fever", level: "urgent" },
  { re: /pregnan.*(bleed|pain)|(bleed|pain).*pregnan/i, label: "Pain or bleeding in pregnancy", level: "urgent" },
];

const ORDER: Urgency[] = ["self_care", "see_doctor", "urgent", "emergency"];
const maxUrgency = (a: Urgency, b: Urgency) => (ORDER.indexOf(a) >= ORDER.indexOf(b) ? a : b);

export function screenRedFlags(text: string) {
  const hits = RED_FLAGS.filter((f) => f.re.test(text));
  return {
    labels: hits.map((h) => h.label),
    level: hits.reduce<Urgency>((u, h) => maxUrgency(u, h.level), "self_care"),
  };
}

/* ------------------------------ Assistant ------------------------------ */

const NO_KEY_REPLY =
  "The AI model isn't connected on this server yet, so I can't answer questions. Add GROQ_API_KEY to the server's environment to turn on live answers (and TAVILY_API_KEY for cited web sources).";

export async function runAssistant(messages: { role: "user" | "assistant"; text: string }[]): Promise<ChatReply> {
  const model = buildModel();
  const last = messages[messages.length - 1]?.text ?? "";
  const flags = screenRedFlags(last);
  const emergencyLine =
    flags.level === "emergency"
      ? `This could be an emergency (${flags.labels.join(", ").toLowerCase()}). Call 112 or go to the nearest emergency department now.\n\n`
      : "";

  if (!model) return { text: emergencyLine + NO_KEY_REPLY, sources: [], demo: true };

  const sources: Source[] = [];
  try {
    const result = await generate({
      model,
      system: SYSTEM,
      messages: messages.map((m) => ({ role: m.role, content: m.text })),
      // Always offered: without a Tavily key it just answers "search unavailable",
      // which stops the model from inventing a tool call the API would reject.
      tools: { web_search: searchTool(sources) },
      stopWhen: stepCountIs(6),
    });
    return {
      text: result.text.trim() || "I couldn't put together an answer. Try rephrasing the question.",
      sources: sources.slice(0, 5),
      demo: false,
      ...(hasTavily() ? {} : { note: "Web search is off on this server, so answers have no cited sources." }),
    };
  } catch (error) {
    console.error("[assistant]", error);
    return {
      text: emergencyLine + "The AI service didn't respond. Try again in a moment.",
      sources: [],
      demo: true,
      ...(error instanceof Error ? { note: error.message } : {}),
    };
  }
}

/* ---------------------------- Symptom check ---------------------------- */

function parseJson(raw: string): unknown {
  const cleaned = raw.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}


function fallback(flags: ReturnType<typeof screenRedFlags>, note: string): Prediction {
  const urgency = flags.level === "self_care" ? "see_doctor" : flags.level;
  return {
    urgency,
    conditions: [],
    advice:
      flags.level === "emergency"
        ? "Some of what you describe can be a medical emergency. Call 112 or go to the nearest emergency department now."
        : "We couldn't run the AI analysis. If symptoms are new, getting worse, or worrying you, book a visit with a doctor.",
    redFlags: flags.labels,
    sources: [],
    demo: true,
    note,
  };
}

/** Strict schema for the model's JSON output (no defaults/limits: some providers reject them). */
const PredictionOutput = z.object({
  urgency: z.enum(["self_care", "see_doctor", "urgent", "emergency"]),
  conditions: z.array(z.object({ name: z.string(), risk: z.number(), why: z.string() })),
  advice: z.string(),
  redFlags: z.array(z.string()),
});

export async function runPrediction(
  symptoms: string,
  extra: { age?: number | undefined; duration?: string | undefined },
): Promise<Prediction> {
  const flags = screenRedFlags(symptoms);
  const model = buildModel();
  if (!model) return fallback(flags, "AI analysis is off: GROQ_API_KEY isn't set on the server.");

  const sources: Source[] = [];
  const caseText = `Patient-reported symptoms: "${symptoms}".
${extra.age != null ? `Age: ${extra.age}.` : ""} ${extra.duration ? `Duration: ${extra.duration}.` : ""}
Rule-based screening found these warning signs: ${flags.labels.join(", ") || "none"}.`;

  try {
    // Step 1 (only with Tavily): look up current guidance, collecting sources.
    let research = "";
    if (hasTavily()) {
      try {
        const r = await generate({
          model,
          system: SYSTEM,
          prompt: `${caseText}
Search for current clinical guidance on the most likely causes, then summarise what you found in under 120 words.`,
          tools: { web_search: searchTool(sources) },
          stopWhen: stepCountIs(4),
        });
        research = r.text.trim();
      } catch (e) {
        console.warn("[symptom-check] research step failed:", e instanceof Error ? e.message : e);
      }
    }

    // Step 2: structured JSON answer (provider-enforced schema), retried once.
    const prompt = `${caseText}
${research ? `Research notes:
${research}
` : ""}
Return the assessment:
- urgency: one of self_care, see_doctor, urgent, emergency
- conditions: 3-4 plausible conditions ordered by likelihood; risk is relative likelihood 0-100; why is max 18 words
- advice: max 50 words of practical next steps
- redFlags: up to 4 symptoms that should make them seek care fast`;

    let data: z.infer<typeof PredictionOutput> | null = null;
    for (let attempt = 1; attempt <= 2 && !data; attempt++) {
      try {
        const result = await generateText({
          model,
          system: `${SYSTEM}
Respond only with the requested JSON object.`,
          prompt,
          output: Output.object({ schema: PredictionOutput, name: "assessment" }),
        });
        const candidate = PredictionOutput.safeParse(result.output ?? parseJson(result.text));
        if (candidate.success) data = candidate.data;
        else console.warn(`[symptom-check] attempt ${attempt}: unreadable output:`, result.text.slice(0, 300));
      } catch (e) {
        // Output parse errors throw; fall back to the raw text if it holds JSON.
        const raw = (e as { text?: string }).text;
        const candidate = raw ? PredictionOutput.safeParse(parseJson(raw)) : null;
        if (candidate?.success) data = candidate.data;
        else console.warn(`[symptom-check] attempt ${attempt} failed:`, e instanceof Error ? e.message : e);
      }
    }
    if (!data) return fallback(flags, "The AI response couldn't be read. Try again in a moment.");

    return {
      // Never let the model downgrade a rule-based red flag.
      urgency: maxUrgency(data.urgency, flags.level),
      conditions: data.conditions.slice(0, 6).map((c) => ({
        ...c,
        risk: Math.max(0, Math.min(100, Math.round(c.risk))),
      })),
      advice: data.advice,
      redFlags: [...new Set([...flags.labels, ...data.redFlags])].slice(0, 6),
      sources: sources.slice(0, 5),
      demo: false,
    };
  } catch (error) {
    console.error("[symptom-check]", error);
    return fallback(flags, "The AI service didn't respond.");
  }
}
