import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, Empty, Skeleton, StatusText } from "@/components/app/bits";
import { LogVitalButton } from "@/components/app/LogVitalDialog";
import { deleteVital, type Vital } from "@/lib/health.functions";
import { formatDateTime, q } from "@/lib/queries";
import { VITAL_KINDS, VITALS, formatVital, vitalStatus, type VitalKind } from "@/lib/vitals";

export const Route = createFileRoute("/app/vitals")({
  component: Vitals,
});

const RANGES = [
  [7, "7 days"],
  [30, "30 days"],
  [90, "90 days"],
] as const;

function Chart({ kind, rows }: { kind: VitalKind; rows: Vital[] }) {
  const def = VITALS[kind];
  const data = rows.map((r) => ({
    t: new Date(r.recordedAt).getTime(),
    v: r.value,
    v2: r.value2 ?? undefined,
  }));
  const tick = (t: number) => new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
        <CartesianGrid stroke="var(--line)" vertical={false} />
        {kind !== "weight" ? (
          <ReferenceArea y1={def.range[0]} y2={def.range[1]} fill="var(--brand)" fillOpacity={0.07} stroke="none" />
        ) : null}
        {def.range2 ? (
          <ReferenceArea y1={def.range2[0]} y2={def.range2[1]} fill="var(--brand)" fillOpacity={0.05} stroke="none" />
        ) : null}
        <XAxis
          dataKey="t"
          type="number"
          domain={["dataMin", "dataMax"]}
          scale="time"
          tickFormatter={tick}
          stroke="var(--ink-3)"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          minTickGap={24}
        />
        <YAxis stroke="var(--ink-3)" fontSize={12} tickLine={false} axisLine={false} domain={["auto", "auto"]} width={48} />
        <Tooltip
          labelFormatter={(t) => formatDateTime(new Date(Number(t)).toISOString())}
          formatter={(val: number, name) => [
            `${kind === "weight" ? val.toFixed(1) : Math.round(val)} ${def.unit}`,
            name === "v2" ? "Diastolic" : kind === "blood_pressure" ? "Systolic" : def.label,
          ]}
          contentStyle={{
            background: "var(--surface)",
            border: "1px solid var(--line)",
            borderRadius: 6,
            fontSize: 13,
          }}
        />
        <Line dataKey="v" stroke="var(--brand)" strokeWidth={2} dot={{ r: 2.5 }} activeDot={{ r: 4 }} isAnimationActive={false} />
        {kind === "blood_pressure" ? (
          <Line dataKey="v2" stroke="var(--ink-3)" strokeWidth={2} dot={{ r: 2.5 }} isAnimationActive={false} />
        ) : null}
      </LineChart>
    </ResponsiveContainer>
  );
}

function Vitals() {
  const [kind, setKind] = useState<VitalKind>("blood_pressure");
  const [days, setDays] = useState<number>(30);
  const { data, isLoading } = useQuery(q.vitals(days, kind));
  const remove = useServerFn(deleteVital);
  const qc = useQueryClient();
  const def = VITALS[kind];
  const rows = data ?? [];

  const avg = rows.length ? rows.reduce((s, r) => s + r.value, 0) / rows.length : null;
  const avg2 = kind === "blood_pressure" && rows.length ? rows.reduce((s, r) => s + (r.value2 ?? 0), 0) / rows.length : null;
  const outOfRange = rows.filter((r) => ["high", "low"].includes(vitalStatus(kind, r.value, r.value2))).length;

  const del = async (id: number) => {
    await remove({ data: { id } });
    await qc.invalidateQueries({ queryKey: ["vitals"] });
    await qc.invalidateQueries({ queryKey: ["overview"] });
    toast.success("Reading deleted.");
  };

  return (
    <div>
      <PageHeader
        title="Vitals"
        description="The shaded band shows the usual adult range. Your doctor may set different targets for you."
        action={<LogVitalButton kind={kind} />}
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Measurement">
          {VITAL_KINDS.map((k) => (
            <button
              key={k}
              role="tab"
              aria-selected={k === kind}
              onClick={() => setKind(k)}
              className={`btn btn-sm ${k === kind ? "bg-ink text-surface" : "btn-ghost"}`}
            >
              {VITALS[k].label}
            </button>
          ))}
        </div>
        <select
          aria-label="Time range"
          className="field w-auto"
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
        >
          {RANGES.map(([d, l]) => (
            <option key={d} value={d}>
              Last {l}
            </option>
          ))}
        </select>
      </div>

      <Card>
        <div className="grid gap-px border-b border-line bg-line sm:grid-cols-3">
          <div className="bg-surface px-5 py-4">
            <p className="text-sm text-ink-2">Average</p>
            <p className="num mt-1 text-2xl font-bold">
              {avg == null ? "—" : kind === "blood_pressure" ? `${Math.round(avg)}/${Math.round(avg2!)}` : formatVital(kind, avg)}
              <span className="text-sm font-normal text-ink-2"> {def.unit}</span>
            </p>
          </div>
          <div className="bg-surface px-5 py-4">
            <p className="text-sm text-ink-2">Readings</p>
            <p className="num mt-1 text-2xl font-bold">{rows.length}</p>
          </div>
          <div className="bg-surface px-5 py-4">
            <p className="text-sm text-ink-2">Outside range</p>
            <p className={`num mt-1 text-2xl font-bold ${outOfRange ? "text-amber" : ""}`}>{kind === "weight" ? "—" : outOfRange}</p>
          </div>
        </div>
        <div className="h-72 p-4">
          {isLoading ? (
            <Skeleton className="h-full" />
          ) : rows.length ? (
            <Chart kind={kind} rows={rows} />
          ) : (
            <div className="grid h-full place-items-center">
              <Empty title={`No ${def.label.toLowerCase()} readings in this period`}>Log one to start your chart.</Empty>
            </div>
          )}
        </div>
      </Card>

      {rows.length ? (
        <Card title="History" className="mt-6">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem] text-left text-[0.9375rem]">
              <thead className="text-sm text-ink-2">
                <tr className="border-b border-line">
                  <th className="px-5 py-2.5 font-medium">Date</th>
                  <th className="px-5 py-2.5 text-right font-medium">Reading</th>
                  <th className="px-5 py-2.5 font-medium">Status</th>
                  <th className="px-5 py-2.5 font-medium">Note</th>
                  <th className="w-12" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {[...rows].reverse().map((r) => (
                  <tr key={r.id}>
                    <td className="px-5 py-2.5 whitespace-nowrap text-ink-2">{formatDateTime(r.recordedAt)}</td>
                    <td className="num px-5 py-2.5 text-right font-semibold">
                      {formatVital(kind, r.value, r.value2)} <span className="font-normal text-ink-2">{def.unit}</span>
                    </td>
                    <td className="px-5 py-2.5">
                      <StatusText status={vitalStatus(kind, r.value, r.value2)} />
                    </td>
                    <td className="px-5 py-2.5 text-ink-2">{r.note}</td>
                    <td className="pr-3">
                      <button className="btn btn-danger btn-sm px-2" aria-label="Delete reading" onClick={() => del(r.id)}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
