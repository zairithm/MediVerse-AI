import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const ContactInput = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80),
  email: z.string().trim().email("Enter a valid email address.").max(160),
  topic: z.enum(["general", "support", "partnership", "press"]),
  message: z.string().trim().min(10, "Write at least a sentence so we can help.").max(3000),
});

export type FormResult = { ok: true } | { ok: false; error: string };

export const submitContact = createServerFn({ method: "POST" })
  .validator((d: unknown) => d as z.input<typeof ContactInput>)
  .handler(async ({ data }): Promise<FormResult> => {
    const parsed = ContactInput.safeParse(data);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
    const { getDb } = await import("@/server/db.server");
    const { rateLimit } = await import("@/server/auth.server");
    rateLimit(`contact:${parsed.data.email.toLowerCase()}`, 3, 60_000);
    const { name, email, topic, message } = parsed.data;
    getDb()
      .prepare("INSERT INTO contact_messages (name, email, topic, message) VALUES (?, ?, ?, ?)")
      .run(name, email, topic, message);
    return { ok: true };
  });

export const subscribe = createServerFn({ method: "POST" })
  .validator((d: unknown) => d as { email: string })
  .handler(async ({ data }): Promise<FormResult> => {
    const parsed = z.string().trim().email().safeParse(data?.email);
    if (!parsed.success) return { ok: false, error: "Enter a valid email address." };
    const { getDb } = await import("@/server/db.server");
    getDb().prepare("INSERT OR IGNORE INTO subscribers (email) VALUES (?)").run(parsed.data);
    return { ok: true };
  });
