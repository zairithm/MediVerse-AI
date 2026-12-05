import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Loader2, MapPin, Plus, Video } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, Empty, Skeleton, errorText } from "@/components/app/bits";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { saveAppointment, setAppointmentStatus, type Appointment } from "@/lib/health.functions";
import { q } from "@/lib/queries";

export const Route = createFileRoute("/app/appointments")({
  component: Appointments,
});

const SPECIALTIES = [
  "General medicine",
  "Cardiology",
  "Dermatology",
  "Endocrinology",
  "ENT",
  "Gastroenterology",
  "Gynaecology",
  "Neurology",
  "Ophthalmology",
  "Orthopaedics",
  "Paediatrics",
  "Psychiatry",
  "Pulmonology",
];

function toLocalInput(iso?: string) {
  const d = iso ? new Date(iso) : new Date(Date.now() + 864e5);
  if (!iso) d.setHours(10, 0, 0, 0);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

function ApptForm({ appt, onDone }: { appt?: Appointment | undefined; onDone: () => void }) {
  const [doctor, setDoctor] = useState(appt?.doctor ?? "");
  const [specialty, setSpecialty] = useState(appt?.specialty ?? "General medicine");
  const [mode, setMode] = useState<Appointment["mode"]>(appt?.mode ?? "in_person");
  const [location, setLocation] = useState(appt?.location ?? "");
  const [at, setAt] = useState(toLocalInput(appt?.startsAt));
  const [notes, setNotes] = useState(appt?.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = useServerFn(saveAppointment);
  const qc = useQueryClient();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await save({
        data: {
          id: appt?.id,
          doctor,
          specialty,
          mode,
          location: mode === "in_person" ? location || undefined : undefined,
          startsAt: new Date(at).toISOString(),
          notes: notes || undefined,
        },
      });
      await qc.invalidateQueries({ queryKey: ["appointments"] });
      qc.invalidateQueries({ queryKey: ["overview"] });
      toast.success(appt ? "Appointment updated." : "Appointment added.");
      onDone();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className="label" htmlFor="a-doc">Doctor</label>
        <input id="a-doc" className="field" value={doctor} onChange={(e) => setDoctor(e.target.value)} placeholder="Dr. Name" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="a-spec">Specialty</label>
          <select id="a-spec" className="field" value={specialty} onChange={(e) => setSpecialty(e.target.value)}>
            {SPECIALTIES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="a-at">Date and time</label>
          <input id="a-at" type="datetime-local" className="field" value={at} onChange={(e) => setAt(e.target.value)} />
        </div>
      </div>
      <fieldset>
        <legend className="label">Visit type</legend>
        <div className="grid grid-cols-2 gap-2">
          {(["in_person", "video"] as const).map((m) => (
            <label key={m} className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-[0.9375rem] ${mode === m ? "border-brand bg-brand-soft font-semibold text-brand-ink" : "border-line"}`}>
              <input type="radio" name="mode" className="sr-only" checked={mode === m} onChange={() => setMode(m)} />
              {m === "video" ? <Video className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
              {m === "video" ? "Video call" : "In person"}
            </label>
          ))}
        </div>
      </fieldset>
      {mode === "in_person" ? (
        <div>
          <label className="label" htmlFor="a-loc">Clinic or hospital</label>
          <input id="a-loc" className="field" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Optional" />
        </div>
      ) : null}
      <div>
        <label className="label" htmlFor="a-notes">What to bring or ask</label>
        <textarea id="a-notes" rows={2} className="field" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" />
      </div>
      {error ? <p role="alert" className="rounded-md bg-signal-soft px-3 py-2 text-sm text-signal">{error}</p> : null}
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className="btn btn-ghost" onClick={onDone}>Cancel</button>
        <button className="btn btn-primary" disabled={busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {appt ? "Save changes" : "Add appointment"}
        </button>
      </div>
    </form>
  );
}

function DateBlock({ iso }: { iso: string }) {
  const d = new Date(iso);
  return (
    <div className="w-14 shrink-0 overflow-hidden rounded-md border border-line text-center">
      <div className="bg-brand py-0.5 text-[0.6875rem] font-semibold text-white dark:text-[#06231d]">
        {d.toLocaleDateString("en-IN", { month: "short" })}
      </div>
      <div className="num py-1 text-xl font-bold">{d.getDate()}</div>
    </div>
  );
}

function Appointments() {
  const { data, isLoading } = useQuery(q.appointments());
  const [editing, setEditing] = useState<Appointment | "new" | null>(null);
  const setStatus = useServerFn(setAppointmentStatus);
  const qc = useQueryClient();
  const now = Date.now();

  const upcoming = (data ?? []).filter((a) => a.status === "scheduled" && new Date(a.startsAt).getTime() >= now);
  const past = (data ?? [])
    .filter((a) => !(a.status === "scheduled" && new Date(a.startsAt).getTime() >= now))
    .reverse();

  const change = async (a: Appointment, status: Appointment["status"]) => {
    await setStatus({ data: { id: a.id, status } });
    await qc.invalidateQueries({ queryKey: ["appointments"] });
    qc.invalidateQueries({ queryKey: ["overview"] });
    toast.success(status === "cancelled" ? "Appointment cancelled." : status === "completed" ? "Marked as done." : "Appointment restored.");
  };

  const row = (a: Appointment, isPast: boolean) => (
    <li key={a.id} className="flex gap-4 px-5 py-4">
      <DateBlock iso={a.startsAt} />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">
          {a.doctor} <span className="font-normal text-ink-2">{a.specialty}</span>
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-ink-2">
          <span>{new Date(a.startsAt).toLocaleString("en-IN", { weekday: "short", hour: "numeric", minute: "2-digit" })}</span>
          <span className="inline-flex items-center gap-1">
            {a.mode === "video" ? <Video className="h-3.5 w-3.5" /> : <MapPin className="h-3.5 w-3.5" />}
            {a.mode === "video" ? "Video call" : (a.location ?? "In person")}
          </span>
          {a.status !== "scheduled" ? (
            <span className={`rounded-sm px-1.5 py-0.5 text-xs ${a.status === "cancelled" ? "bg-signal-soft text-signal" : "bg-muted"}`}>
              {a.status === "cancelled" ? "Cancelled" : "Done"}
            </span>
          ) : null}
        </p>
        {a.notes ? <p className="mt-2 text-sm">{a.notes}</p> : null}
        <div className="mt-2 -ml-2 flex flex-wrap gap-1">
          {!isPast ? (
            <>
              <button className="btn btn-ghost btn-sm" onClick={() => setEditing(a)}>Edit</button>
              <button className="btn btn-ghost btn-sm" onClick={() => change(a, "completed")}>Mark as done</button>
              <button className="btn btn-danger btn-sm" onClick={() => change(a, "cancelled")}>Cancel visit</button>
            </>
          ) : a.status === "cancelled" ? (
            <button className="btn btn-ghost btn-sm" onClick={() => change(a, "scheduled")}>Restore</button>
          ) : null}
        </div>
      </div>
    </li>
  );

  return (
    <div>
      <PageHeader
        title="Appointments"
        description="Keep track of visits and note what you want to ask."
        action={
          <button className="btn btn-primary" onClick={() => setEditing("new")}>
            <Plus className="h-4 w-4" /> Add appointment
          </button>
        }
      />
      {isLoading ? (
        <Skeleton className="h-48" />
      ) : (
        <div className="space-y-6">
          <Card title="Upcoming">
            {upcoming.length ? (
              <ul className="divide-y divide-line">{upcoming.map((a) => row(a, false))}</ul>
            ) : (
              <Empty title="No upcoming visits">Add your next appointment so it shows on your overview.</Empty>
            )}
          </Card>
          {past.length ? (
            <Card title="Past and cancelled">
              <ul className="divide-y divide-line">{past.map((a) => row(a, true))}</ul>
            </Card>
          ) : null}
        </div>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-md rounded-lg border-line bg-surface">
          <DialogHeader>
            <DialogTitle>{editing === "new" ? "Add an appointment" : "Edit appointment"}</DialogTitle>
            <DialogDescription>This is your own reminder. It doesn't book with the clinic.</DialogDescription>
          </DialogHeader>
          {editing ? <ApptForm appt={editing === "new" ? undefined : editing} onDone={() => setEditing(null)} /> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
