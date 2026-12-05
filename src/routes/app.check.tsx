import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { ChevronDown, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, Empty, Skeleton } from "@/components/app/bits";
import { SymptomChecker } from "@/components/health/SymptomChecker";
import { SymptomResult, UrgencyBadge } from "@/components/health/SymptomResult";
import { deleteSymptomCheck } from "@/lib/health.functions";
import { formatDateTime, q, sqlDate } from "@/lib/queries";

export const Route = createFileRoute("/app/check")({
  component: Check,
});

function Check() {
  const { data, isLoading } = useQuery(q.checks());
  const [open, setOpen] = useState<number | null>(null);
  const qc = useQueryClient();
  const remove = useServerFn(deleteSymptomCheck);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["checks"] });
    qc.invalidateQueries({ queryKey: ["overview"] });
  };

  return (
    <div>
      <PageHeader
        title="Symptom check"
        description="Describe what you're feeling. Each check is saved to your history so you can show it to your doctor."
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <Card>
          <div className="p-5 sm:p-6">
            <SymptomChecker onResult={refresh} />
          </div>
        </Card>

        <Card title="History">
          {isLoading ? (
            <div className="p-5"><Skeleton /></div>
          ) : data?.length ? (
            <ul className="divide-y divide-line">
              {data.map((c) => (
                <li key={c.id}>
                  <button
                    className="flex w-full items-start gap-2 px-5 py-3 text-left hover:bg-ground"
                    aria-expanded={open === c.id}
                    onClick={() => setOpen(open === c.id ? null : c.id)}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-[0.9375rem] font-medium">{c.symptoms}</span>
                      <span className="mt-1.5 flex items-center justify-between gap-2">
                        <UrgencyBadge urgency={c.result.urgency} />
                        <span className="text-xs text-ink-3">{formatDateTime(sqlDate(c.createdAt))}</span>
                      </span>
                    </span>
                    <ChevronDown className={`mt-1 h-4 w-4 shrink-0 text-ink-3 transition-transform ${open === c.id ? "rotate-180" : ""}`} />
                  </button>
                  {open === c.id ? (
                    <div className="border-t border-line bg-ground px-5 py-4">
                      <SymptomResult result={c.result} />
                      <button
                        className="btn btn-danger btn-sm mt-4 -ml-2"
                        onClick={async () => {
                          await remove({ data: { id: c.id } });
                          setOpen(null);
                          refresh();
                        }}
                      >
                        <Trash2 className="h-4 w-4" /> Delete this check
                      </button>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="No checks yet">Your first check will appear here.</Empty>
          )}
        </Card>
      </div>
    </div>
  );
}
