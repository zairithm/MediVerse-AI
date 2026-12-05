import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, MapPin, Video } from "lucide-react";
import { Card, Empty, Skeleton, StatusText } from "@/components/app/bits";
import { LogVitalButton } from "@/components/app/LogVitalDialog";
import { UrgencyBadge } from "@/components/health/SymptomResult";
import { formatDateTime, q, sqlDate } from "@/lib/queries";
import { VITAL_KINDS, VITALS, formatVital, vitalStatus } from "@/lib/vitals";

export const Route = createFileRoute("/app/")({
  component: Overview,
});

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function Overview() {
  const { user } = Route.useRouteContext();
  const { data, isLoading } = useQuery(q.overview());
  const first = user.name.split(" ")[0];

  const flagged = data
    ? VITAL_KINDS.flatMap((k) => {
        const v = data.latest[k];
        if (!v) return [];
        const s = vitalStatus(k, v.value, v.value2);
        return s === "high" || s === "low" ? [{ k, v, s }] : [];
      })
    : [];

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold sm:text-[1.75rem]">
            {greeting()}, {first}
          </h1>
          <p className="mt-1 text-ink-2">
            {data ? `${data.readingsThisWeek} readings logged in the last 7 days.` : " "}
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/app/check" className="btn btn-secondary">
            Check symptoms
          </Link>
          <LogVitalButton />
        </div>
      </div>

      {flagged.length ? (
        <div className="mb-6 flex gap-3 rounded-lg border border-amber/30 bg-amber-soft p-4 text-amber">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div className="text-[0.9375rem]">
            <p className="font-semibold">
              {flagged.length === 1 ? "One reading is" : `${flagged.length} readings are`} outside the usual range
            </p>
            <p className="opacity-90">
              {flagged
                .map(({ k, v, s }) => `${VITALS[k].label} ${formatVital(k, v.value, v.value2)} ${VITALS[k].unit} (${s})`)
                .join("; ")}
              . One reading isn't a diagnosis. If it stays out of range, mention it to your doctor.
            </p>
          </div>
        </div>
      ) : null}

      {/* Latest vitals strip */}
      <Card title="Latest readings" action={<Link to="/app/vitals" className="link text-sm">View trends</Link>}>
        {isLoading ? (
          <div className="p-5">
            <Skeleton />
          </div>
        ) : (
          <dl className="grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-5">
            {VITAL_KINDS.map((k) => {
              const v = data?.latest[k];
              const def = VITALS[k];
              return (
                <div key={k} className="bg-surface px-5 py-4">
                  <dt className="text-sm text-ink-2">{def.label}</dt>
                  {v ? (
                    <>
                      <dd className="num mt-1 text-2xl font-bold">
                        {formatVital(k, v.value, v.value2)}{" "}
                        <span className="text-sm font-normal text-ink-2">{def.unit}</span>
                      </dd>
                      <dd className="mt-0.5 flex items-center justify-between gap-2">
                        <StatusText status={vitalStatus(k, v.value, v.value2)} />
                        <span className="text-xs text-ink-3">{formatDateTime(v.recordedAt, { hour: undefined, minute: undefined })}</span>
                      </dd>
                    </>
                  ) : (
                    <dd className="mt-1 text-sm text-ink-3">No reading yet</dd>
                  )}
                </div>
              );
            })}
          </dl>
        )}
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="Medicines today" action={<Link to="/app/medications" className="link text-sm">Open checklist</Link>}>
          {data ? (
            data.dosesDueToday ? (
              <div className="p-5">
                <p className="num text-3xl font-bold">
                  {data.dosesTakenToday}
                  <span className="text-lg font-normal text-ink-2"> of {data.dosesDueToday} doses taken</span>
                </p>
                <div className="mt-4 flex gap-1">
                  {Array.from({ length: data.dosesDueToday }).map((_, i) => (
                    <span key={i} className={`h-2 flex-1 rounded-full ${i < data.dosesTakenToday ? "bg-brand" : "bg-muted"}`} />
                  ))}
                </div>
              </div>
            ) : (
              <Empty title="No medicines scheduled">
                <Link to="/app/medications" className="link">Add a medicine</Link> to get a daily checklist.
              </Empty>
            )
          ) : (
            <div className="p-5"><Skeleton className="h-16" /></div>
          )}
        </Card>

        <Card title="Next appointment" action={<Link to="/app/appointments" className="link text-sm">All visits</Link>}>
          {data ? (
            data.nextAppointment ? (
              <div className="p-5">
                <p className="text-sm font-semibold text-brand">
                  {formatDateTime(data.nextAppointment.startsAt, { weekday: "long" })}
                </p>
                <p className="mt-1 text-lg font-bold">{data.nextAppointment.doctor}</p>
                <p className="text-ink-2">{data.nextAppointment.specialty}</p>
                <p className="mt-3 flex items-center gap-1.5 text-sm text-ink-2">
                  {data.nextAppointment.mode === "video" ? <Video className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
                  {data.nextAppointment.mode === "video" ? "Video call" : (data.nextAppointment.location ?? "In person")}
                </p>
              </div>
            ) : (
              <Empty title="Nothing booked">
                <Link to="/app/appointments" className="link">Add an appointment</Link> so you don't miss it.
              </Empty>
            )
          ) : (
            <div className="p-5"><Skeleton className="h-16" /></div>
          )}
        </Card>

        <Card title="Recent symptom checks" action={<Link to="/app/check" className="link text-sm">New check</Link>}>
          {data ? (
            data.recentChecks.length ? (
              <ul className="divide-y divide-line">
                {data.recentChecks.map((c) => (
                  <li key={c.id} className="px-5 py-3">
                    <p className="line-clamp-1 text-[0.9375rem] font-medium">{c.symptoms}</p>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <UrgencyBadge urgency={c.result.urgency} />
                      <span className="text-xs text-ink-3">{formatDateTime(sqlDate(c.createdAt))}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty title="No checks yet">Your symptom checks are saved here so you can show them to a doctor.</Empty>
            )
          ) : (
            <div className="p-5"><Skeleton className="h-16" /></div>
          )}
        </Card>
      </div>
    </div>
  );
}
