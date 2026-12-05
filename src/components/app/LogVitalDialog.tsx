import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { addVital } from "@/lib/health.functions";
import { VITAL_KINDS, VITALS, type VitalKind } from "@/lib/vitals";

function localNow() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export function LogVitalButton({ kind: initial, className = "btn btn-primary" }: { kind?: VitalKind; className?: string }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<VitalKind>(initial ?? "blood_pressure");
  const [value, setValue] = useState("");
  const [value2, setValue2] = useState("");
  const [at, setAt] = useState(localNow);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = useServerFn(addVital);
  const qc = useQueryClient();
  const def = VITALS[kind];

  const reset = () => {
    setValue("");
    setValue2("");
    setNote("");
    setAt(localNow());
    setError(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const v = Number(value);
    if (!value || Number.isNaN(v)) return setError(`Enter your ${def.label.toLowerCase()}.`);
    setBusy(true);
    try {
      await save({
        data: {
          kind,
          value: v,
          value2: kind === "blood_pressure" ? Number(value2) : null,
          note: note || undefined,
          recordedAt: new Date(at).toISOString(),
        },
      });
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["vitals"] }),
        qc.invalidateQueries({ queryKey: ["overview"] }),
      ]);
      toast.success(`${def.label} saved.`);
      reset();
      setOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Couldn't save the reading.";
      try {
        const issues = JSON.parse(msg) as { message: string }[];
        setError(issues[0]?.message ?? msg);
      } catch {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button className={className} onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" /> Log a reading
      </button>
      <Dialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) reset();
        }}
      >
        <DialogContent className="max-w-md rounded-lg border-line bg-surface">
          <DialogHeader>
            <DialogTitle>Log a reading</DialogTitle>
            <DialogDescription>{def.hint}.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="label" htmlFor="v-kind">
                Measurement
              </label>
              <select
                id="v-kind"
                className="field"
                value={kind}
                onChange={(e) => {
                  setKind(e.target.value as VitalKind);
                  setValue("");
                  setValue2("");
                }}
              >
                {VITAL_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {VITALS[k].label}
                  </option>
                ))}
              </select>
            </div>
            {kind === "blood_pressure" ? (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label" htmlFor="v-sys">
                    Systolic (top)
                  </label>
                  <input id="v-sys" inputMode="numeric" className="field num" value={value} onChange={(e) => setValue(e.target.value)} placeholder="120" />
                </div>
                <div>
                  <label className="label" htmlFor="v-dia">
                    Diastolic (bottom)
                  </label>
                  <input id="v-dia" inputMode="numeric" className="field num" value={value2} onChange={(e) => setValue2(e.target.value)} placeholder="80" />
                </div>
              </div>
            ) : (
              <div>
                <label className="label" htmlFor="v-val">
                  Value ({def.unit})
                </label>
                <input id="v-val" inputMode="decimal" className="field num" value={value} onChange={(e) => setValue(e.target.value)} />
              </div>
            )}
            <div>
              <label className="label" htmlFor="v-at">
                Taken at
              </label>
              <input id="v-at" type="datetime-local" className="field" value={at} max={localNow()} onChange={(e) => setAt(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="v-note">
                Note
              </label>
              <input id="v-note" className="field" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional, e.g. after a walk" maxLength={200} />
            </div>
            {error ? <p role="alert" className="rounded-md bg-signal-soft px-3 py-2 text-sm text-signal">{error}</p> : null}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Save reading
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
