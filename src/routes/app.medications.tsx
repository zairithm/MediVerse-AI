import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Check, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, Empty, Skeleton, errorText } from "@/components/app/bits";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { deleteMedication, saveMedication, toggleDose, type Medication } from "@/lib/health.functions";
import { q, tz } from "@/lib/queries";

export const Route = createFileRoute("/app/medications")({
  component: Medications,
});

function fmtTime(t: string) {
  const [h, m] = t.split(":").map(Number);
  const d = new Date();
  d.setHours(h!, m!);
  return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

function MedForm({ med, onDone }: { med?: Medication | undefined; onDone: () => void }) {
  const [name, setName] = useState(med?.name ?? "");
  const [dose, setDose] = useState(med?.dose ?? "");
  const [times, setTimes] = useState<string[]>(med?.times ?? ["08:00"]);
  const [notes, setNotes] = useState(med?.notes ?? "");
  const [active, setActive] = useState(med?.active ?? true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = useServerFn(saveMedication);
  const qc = useQueryClient();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await save({ data: { id: med?.id, name, dose, times, notes: notes || undefined, active } });
      await qc.invalidateQueries({ queryKey: ["medications"] });
      await qc.invalidateQueries({ queryKey: ["overview"] });
      toast.success(med ? "Medicine updated." : "Medicine added.");
      onDone();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-[1.4fr_1fr] gap-3">
        <div>
          <label className="label" htmlFor="m-name">Medicine</label>
          <input id="m-name" className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Metformin" />
        </div>
        <div>
          <label className="label" htmlFor="m-dose">Dose</label>
          <input id="m-dose" className="field" value={dose} onChange={(e) => setDose(e.target.value)} placeholder="500 mg" />
        </div>
      </div>
      <fieldset>
        <legend className="label">Times each day</legend>
        <div className="space-y-2">
          {times.map((t, i) => (
            <div key={i} className="flex gap-2">
              <input
                type="time"
                aria-label={`Dose time ${i + 1}`}
                className="field num"
                value={t}
                onChange={(e) => setTimes(times.map((x, j) => (j === i ? e.target.value : x)))}
              />
              {times.length > 1 ? (
                <button type="button" className="btn btn-ghost px-2.5" aria-label="Remove time" onClick={() => setTimes(times.filter((_, j) => j !== i))}>
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          ))}
        </div>
        {times.length < 6 ? (
          <button type="button" className="btn btn-ghost btn-sm mt-2 -ml-2" onClick={() => setTimes([...times, "20:00"])}>
            <Plus className="h-4 w-4" /> Add a time
          </button>
        ) : null}
      </fieldset>
      <div>
        <label className="label" htmlFor="m-notes">Instructions</label>
        <input id="m-notes" className="field" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional, e.g. after food" />
      </div>
      {med ? (
        <label className="flex items-center gap-2 text-[0.9375rem]">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="h-4 w-4 accent-[var(--brand)]" />
          Currently taking this
        </label>
      ) : null}
      {error ? <p role="alert" className="rounded-md bg-signal-soft px-3 py-2 text-sm text-signal">{error}</p> : null}
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className="btn btn-ghost" onClick={onDone}>Cancel</button>
        <button className="btn btn-primary" disabled={busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {med ? "Save changes" : "Add medicine"}
        </button>
      </div>
    </form>
  );
}

function Medications() {
  const { data, isLoading } = useQuery(q.medications());
  const [editing, setEditing] = useState<Medication | "new" | null>(null);
  const toggle = useServerFn(toggleDose);
  const remove = useServerFn(deleteMedication);
  const qc = useQueryClient();

  const active = (data ?? []).filter((m) => m.active);
  const stopped = (data ?? []).filter((m) => !m.active);
  const schedule = active
    .flatMap((m) => m.times.map((t) => ({ med: m, slot: t, taken: m.takenToday.includes(t) })))
    .sort((a, b) => a.slot.localeCompare(b.slot));
  const taken = schedule.filter((s) => s.taken).length;

  const flip = async (medicationId: number, slot: string, next: boolean) => {
    qc.setQueryData(q.medications().queryKey, (old) =>
      old?.map((m) =>
        m.id === medicationId
          ? { ...m, takenToday: next ? [...m.takenToday, slot] : m.takenToday.filter((s) => s !== slot) }
          : m,
      ),
    );
    await toggle({ data: { medicationId, slot, taken: next, tz: tz() } });
    qc.invalidateQueries({ queryKey: ["overview"] });
  };

  const del = async (m: Medication) => {
    if (!window.confirm(`Delete ${m.name} and its dose history?`)) return;
    await remove({ data: { id: m.id } });
    await qc.invalidateQueries({ queryKey: ["medications"] });
    qc.invalidateQueries({ queryKey: ["overview"] });
    toast.success(`${m.name} deleted.`);
  };

  return (
    <div>
      <PageHeader
        title="Medicines"
        description="Tick off each dose as you take it. The checklist resets every day."
        action={
          <button className="btn btn-primary" onClick={() => setEditing("new")}>
            <Plus className="h-4 w-4" /> Add medicine
          </button>
        }
      />

      {isLoading ? (
        <Skeleton className="h-64" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
          <Card
            title="Today"
            action={schedule.length ? <span className="num text-sm text-ink-2">{taken} of {schedule.length} taken</span> : null}
          >
            {schedule.length ? (
              <ul className="divide-y divide-line">
                {schedule.map(({ med, slot, taken }) => (
                  <li key={`${med.id}-${slot}`}>
                    <label className="flex cursor-pointer items-center gap-4 px-5 py-3.5 hover:bg-ground">
                      <span className="num w-20 shrink-0 text-sm font-semibold text-ink-2">{fmtTime(slot)}</span>
                      <span className="min-w-0 flex-1">
                        <span className={`block font-medium ${taken ? "text-ink-3 line-through" : ""}`}>{med.name}</span>
                        <span className="block text-sm text-ink-2">{med.dose}{med.notes ? `, ${med.notes}` : ""}</span>
                      </span>
                      <input
                        type="checkbox"
                        className="peer sr-only"
                        checked={taken}
                        onChange={(e) => flip(med.id, slot, e.target.checked)}
                      />
                      <span
                        aria-hidden="true"
                        className={`grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 peer-focus-visible:outline-2 peer-focus-visible:outline-brand ${taken ? "border-brand bg-brand text-white" : "border-line"}`}
                      >
                        {taken ? <Check className="h-4 w-4" strokeWidth={3} /> : null}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty title="No doses scheduled">Add a medicine with the times you take it.</Empty>
            )}
          </Card>

          <Card title="All medicines">
            {data?.length ? (
              <ul className="divide-y divide-line">
                {[...active, ...stopped].map((m) => (
                  <li key={m.id} className="flex items-start gap-3 px-5 py-3.5">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">
                        {m.name} <span className="font-normal text-ink-2">{m.dose}</span>
                        {!m.active ? <span className="ml-2 rounded-sm bg-muted px-1.5 py-0.5 text-xs text-ink-2">Stopped</span> : null}
                      </p>
                      <p className="text-sm text-ink-2">{m.times.map(fmtTime).join(", ")}</p>
                    </div>
                    <button className="btn btn-ghost btn-sm px-2" aria-label={`Edit ${m.name}`} onClick={() => setEditing(m)}>
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button className="btn btn-danger btn-sm px-2" aria-label={`Delete ${m.name}`} onClick={() => del(m)}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty title="No medicines yet" />
            )}
          </Card>
        </div>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-md rounded-lg border-line bg-surface">
          <DialogHeader>
            <DialogTitle>{editing === "new" ? "Add a medicine" : "Edit medicine"}</DialogTitle>
            <DialogDescription>Only as your doctor prescribed. MediVerse doesn't suggest doses.</DialogDescription>
          </DialogHeader>
          {editing ? <MedForm med={editing === "new" ? undefined : editing} onDone={() => setEditing(null)} /> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
