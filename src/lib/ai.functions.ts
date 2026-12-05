import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const ChatInput = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        text: z.string().min(1).max(4000),
      }),
    )
    .min(1)
    .max(30),
  /** When signed in, store the last user message and the reply in chat history. */
  save: z.boolean().default(false),
});

const PredictInput = z.object({
  symptoms: z.string().trim().min(3, "Describe your symptoms in a few words.").max(1000),
  age: z.number().int().min(0).max(120).optional(),
  duration: z.string().max(40).optional(),
});

export type Source = { title: string; url: string };

export type ChatReply = {
  text: string;
  sources: Source[];
  demo: boolean;
  note?: string;
};

export type Urgency = "self_care" | "see_doctor" | "urgent" | "emergency";

export type Prediction = {
  urgency: Urgency;
  conditions: { name: string; risk: number; why: string }[];
  advice: string;
  redFlags: string[];
  sources: Source[];
  demo: boolean;
  note?: string;
};

export type ChatMessage = {
  id: number;
  role: "user" | "assistant";
  text: string;
  sources: Source[];
  createdAt: string;
};

async function limiter(scope: string) {
  const { getCurrentUser, rateLimit } = await import("@/server/auth.server");
  const { getRequestHeader } = await import("@tanstack/react-start/server");
  const user = getCurrentUser();
  const who = user ? `u${user.id}` : (getRequestHeader("x-forwarded-for") ?? "anon").split(",")[0]!.trim();
  rateLimit(`${scope}:${who}`, user ? 20 : 6, 60_000);
  return user;
}

export const askAssistant = createServerFn({ method: "POST" })
  .validator((data: unknown) => ChatInput.parse(data))
  .handler(async ({ data }): Promise<ChatReply> => {
    const user = await limiter("chat");
    const { runAssistant } = await import("@/server/ai.server");
    const reply = await runAssistant(data.messages);
    if (user && data.save) {
      const { getDb } = await import("@/server/db.server");
      const db = getDb();
      const last = data.messages[data.messages.length - 1]!;
      const insert = db.prepare("INSERT INTO chat_messages (user_id, role, text, sources) VALUES (?, ?, ?, ?)");
      insert.run(user.id, "user", last.text, null);
      insert.run(user.id, "assistant", reply.text, JSON.stringify(reply.sources));
    }
    return reply;
  });

export const getChatHistory = createServerFn({ method: "GET" }).handler(async (): Promise<ChatMessage[]> => {
  const { requireUser } = await import("@/server/auth.server");
  const { getDb } = await import("@/server/db.server");
  const user = requireUser();
  const rows = getDb()
    .prepare(
      "SELECT * FROM (SELECT * FROM chat_messages WHERE user_id = ? ORDER BY id DESC LIMIT 60) ORDER BY id",
    )
    .all(user.id) as { id: number; role: "user" | "assistant"; text: string; sources: string | null; created_at: string }[];
  return rows.map((r) => ({
    id: r.id,
    role: r.role,
    text: r.text,
    sources: r.sources ? JSON.parse(r.sources) : [],
    createdAt: r.created_at,
  }));
});

export const clearChatHistory = createServerFn({ method: "POST" }).handler(async () => {
  const { requireUser } = await import("@/server/auth.server");
  const { getDb } = await import("@/server/db.server");
  const user = requireUser();
  getDb().prepare("DELETE FROM chat_messages WHERE user_id = ?").run(user.id);
  return { ok: true as const };
});

export const predictDisease = createServerFn({ method: "POST" })
  .validator((data: unknown) => PredictInput.parse(data))
  .handler(async ({ data }): Promise<Prediction & { checkId?: number }> => {
    const user = await limiter("predict");
    const { runPrediction } = await import("@/server/ai.server");
    const result = await runPrediction(data.symptoms, { age: data.age, duration: data.duration });
    if (user) {
      const { getDb } = await import("@/server/db.server");
      const res = getDb()
        .prepare("INSERT INTO symptom_checks (user_id, symptoms, result) VALUES (?, ?, ?)")
        .run(user.id, data.symptoms, JSON.stringify(result));
      return { ...result, checkId: Number(res.lastInsertRowid) };
    }
    return result;
  });

export const getAiStatus = createServerFn({ method: "GET" }).handler(async () => {
  const { env } = await import("@/server/env.server");
  return { model: Boolean(env("GROQ_API_KEY")), search: Boolean(env("TAVILY_API_KEY")) };
});
