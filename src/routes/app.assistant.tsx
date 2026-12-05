import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, ExternalLink, Info, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { errorText } from "@/components/app/bits";
import { askAssistant, clearChatHistory, type ChatMessage } from "@/lib/ai.functions";
import { q } from "@/lib/queries";
import { renderMarkdown } from "@/lib/render-md";

export const Route = createFileRoute("/app/assistant")({
  component: Assistant,
});

const STARTERS = [
  "What do my blood pressure numbers mean?",
  "Early signs of dengue, and when to test?",
  "Can I take paracetamol with my BP medicine?",
  "How do I prepare for a fasting blood test?",
];

function Assistant() {
  const { data: history, isLoading } = useQuery(q.chat());
  const { data: status } = useQuery(q.aiStatus());
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const ask = useServerFn(askAssistant);
  const clear = useServerFn(clearChatHistory);
  const qc = useQueryClient();
  const endRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (history) setMsgs(history);
  }, [history]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, busy]);

  const send = async (text: string) => {
    const t = text.trim();
    if (!t || busy) return;
    setInput("");
    const next: ChatMessage[] = [...msgs, { id: Date.now(), role: "user", text: t, sources: [], createdAt: "" }];
    setMsgs(next);
    setBusy(true);
    try {
      const res = await ask({
        data: { messages: next.slice(-12).map((m) => ({ role: m.role, text: m.text })), save: true },
      });
      setMsgs((m) => [...m, { id: Date.now() + 1, role: "assistant", text: res.text, sources: res.sources, createdAt: "" }]);
    } catch (err) {
      toast.error(errorText(err, "The assistant didn't respond. Try again."));
      setMsgs(msgs);
      setInput(t);
    } finally {
      setBusy(false);
      qc.invalidateQueries({ queryKey: ["chat"], refetchType: "none" });
      boxRef.current?.focus();
    }
  };

  return (
    <div className="flex h-[calc(100vh-7.5rem)] flex-col lg:h-[calc(100vh-5rem)]">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold sm:text-[1.75rem]">Ask a question</h1>
          <p className="mt-1 text-ink-2">General health information with sources. For anything urgent, call 112.</p>
        </div>
        {msgs.length ? (
          <button
            className="btn btn-ghost btn-sm"
            onClick={async () => {
              await clear();
              setMsgs([]);
              qc.setQueryData(q.chat().queryKey, []);
            }}
          >
            Clear conversation
          </button>
        ) : null}
      </div>

      {status && !status.model ? (
        <p className="mb-4 flex gap-2 rounded-md bg-amber-soft px-3 py-2 text-sm text-amber">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          The AI model isn't configured on this server (GROQ_API_KEY), so answers are unavailable.
        </p>
      ) : null}

      <div className="panel flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-8">
          {isLoading ? null : msgs.length === 0 ? (
            <div className="mx-auto max-w-lg pt-6">
              <p className="font-semibold">Try asking</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {STARTERS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="rounded-md border border-line px-3 py-2.5 text-left text-[0.9375rem] text-ink-2 hover:border-ink-3 hover:text-ink"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-2xl space-y-6">
              {msgs.map((m) =>
                m.role === "user" ? (
                  <div key={m.id} className="flex justify-end">
                    <p className="max-w-[85%] rounded-lg bg-brand-soft px-4 py-2.5 whitespace-pre-wrap text-brand-ink">{m.text}</p>
                  </div>
                ) : (
                  <div key={m.id} className="text-[0.9875rem] leading-relaxed">
                    {renderMarkdown(m.text)}
                    {m.sources.length ? (
                      <ol className="mt-3 space-y-1 border-l-2 border-line pl-3 text-sm">
                        {m.sources.map((s) => (
                          <li key={s.url} className="flex items-center gap-1.5 truncate">
                            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-ink-3" />
                            <a href={s.url} target="_blank" rel="noreferrer" className="link truncate">
                              {s.title}
                            </a>
                          </li>
                        ))}
                      </ol>
                    ) : null}
                  </div>
                ),
              )}
              {busy ? (
                <p className="flex items-center gap-2 text-sm text-ink-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Looking that up…
                </p>
              ) : null}
              <div ref={endRef} />
            </div>
          )}
        </div>

        <form
          className="border-t border-line p-3 sm:p-4"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <div className="mx-auto flex max-w-2xl items-end gap-2">
            <label htmlFor="chat-input" className="sr-only">
              Your question
            </label>
            <textarea
              id="chat-input"
              ref={boxRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(input);
                }
              }}
              placeholder="Ask about a symptom, test, condition or medicine"
              className="field max-h-40 min-h-10 resize-none"
              maxLength={4000}
            />
            <button className="btn btn-primary h-10 w-10 shrink-0 px-0" disabled={busy || !input.trim()} aria-label="Send question">
              <ArrowUp className="h-5 w-5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
