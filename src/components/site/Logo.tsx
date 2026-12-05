import { Link } from "@tanstack/react-router";

/** Mark: a pulse trace inside a rounded square, drawn as one stroke. */
export function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="var(--brand)" />
      <path
        d="M5 17h6l2.5-6 4 11 3-8 1.5 3H27"
        fill="none"
        stroke="#fff"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ to = "/" }: { to?: "/" | "/app" }) {
  return (
    <Link to={to} className="flex items-center gap-2.5" aria-label="MediVerse home">
      <LogoMark />
      <span className="text-[1.0625rem] font-bold tracking-tight">MediVerse</span>
    </Link>
  );
}
