import type { ReactNode } from "react";
import type { VitalStatus } from "@/lib/vitals";

export function StatusText({ status }: { status: VitalStatus }) {
  if (status === "none") return null;
  const map = {
    normal: ["In range", "text-brand"],
    high: ["Above range", "text-amber"],
    low: ["Below range", "text-amber"],
  } as const;
  const [label, cls] = map[status];
  return <span className={`text-sm font-semibold ${cls}`}>{label}</span>;
}

export function Card({
  title,
  action,
  children,
  className = "",
}: {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`panel overflow-hidden ${className}`}>
      {title ? (
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 className="font-semibold">{title}</h2>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="px-5 py-10 text-center">
      <p className="font-semibold">{title}</p>
      {children ? <div className="mx-auto mt-1 max-w-sm text-sm text-ink-2">{children}</div> : null}
    </div>
  );
}

export function Skeleton({ className = "h-24" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-muted ${className}`} />;
}

/** Parse a server-function validation error (zod issues JSON) into a sentence. */
export function errorText(err: unknown, fallback = "Something went wrong. Try again.") {
  const msg = err instanceof Error ? err.message : "";
  if (!msg) return fallback;
  try {
    const issues = JSON.parse(msg) as { message: string }[];
    return issues[0]?.message ?? fallback;
  } catch {
    return msg;
  }
}
