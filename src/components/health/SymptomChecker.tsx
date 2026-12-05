import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { predictDisease, type Prediction } from "@/lib/ai.functions";
import { SymptomResult } from "./SymptomResult";

const EXAMPLES = [
  "Fever and body ache for 2 days, mild sore throat",
  "Burning when I pee, needing to go often",
  "Headache behind the eyes every evening this week",
];

const DURATIONS = ["Less than a day", "1–3 days", "4–7 days", "1–4 weeks", "More than a month"];

export function SymptomChecker({
  compact = false,
  onResult,
}: {
  compact?: boolean;
  onResult?: (r: Prediction) => void;
}) {
  const [symptoms, setSymptoms] = useState("");
  const [age, setAge] = useState("");
  const [duration, setDuration] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Prediction | null>(null);
  const predict = useServerFn(predictDisease);

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    if (symptoms.trim().length < 3) {
      toast.error("Describe your symptoms in a few words.");
      return;
    }
    setBusy(true);
    try {
      const r = await predict({
        data: {
          symptoms: symptoms.trim(),
          age: age ? Number(age) : undefined,
          duration: duration || undefined,
        },
      });
      setResult(r);
      onResult?.(r);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "The check didn't run. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <form onSubmit={run} className="space-y-4">
        <div>
          <label htmlFor="symptoms" className="label">
            What's bothering you?
          </label>
          <textarea
            id="symptoms"
            rows={compact ? 3 : 4}
            value={symptoms}
            onChange={(e) => setSymptoms(e.target.value)}
            placeholder="Describe it the way you'd tell a doctor: what, where, since when."
            className="field"
            maxLength={1000}
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setSymptoms(ex)}
                className="rounded-sm border border-line px-2 py-1 text-[0.8125rem] text-ink-2 hover:border-ink-3 hover:text-ink"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="age" className="label">
              Age
            </label>
            <input
              id="age"
              type="number"
              inputMode="numeric"
              min={0}
              max={120}
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="field num"
              placeholder="Optional"
            />
          </div>
          <div>
            <label htmlFor="duration" className="label">
              How long?
            </label>
            <select id="duration" value={duration} onChange={(e) => setDuration(e.target.value)} className="field">
              <option value="">Optional</option>
              {DURATIONS.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </div>
        </div>
        <button className="btn btn-primary w-full" disabled={busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {busy ? "Checking symptoms…" : "Check symptoms"}
        </button>
      </form>

      {result ? (
        <div className="mt-6 border-t border-line pt-6" aria-live="polite">
          <SymptomResult result={result} />
        </div>
      ) : null}
    </div>
  );
}
