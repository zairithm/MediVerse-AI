import { createFileRoute, Link, Outlet, redirect, useNavigate, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import {
  Activity,
  CalendarDays,
  LayoutGrid,
  LogOut,
  Menu,
  MessageSquareText,
  Pill,
  Stethoscope,
  UserRound,
  X,
} from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { signOut } from "@/lib/auth.functions";

export const Route = createFileRoute("/app")({
  beforeLoad: ({ context, location }) => {
    if (!context.user) throw redirect({ to: "/login", search: { next: location.pathname } });
    return { user: context.user };
  },
  head: () => ({ meta: [{ title: "My record — MediVerse" }, { name: "robots", content: "noindex" }] }),
  component: AppLayout,
});

const NAV = [
  { to: "/app", label: "Overview", icon: LayoutGrid, exact: true },
  { to: "/app/check", label: "Symptom check", icon: Stethoscope },
  { to: "/app/assistant", label: "Ask a question", icon: MessageSquareText },
  { to: "/app/vitals", label: "Vitals", icon: Activity },
  { to: "/app/medications", label: "Medicines", icon: Pill },
  { to: "/app/appointments", label: "Appointments", icon: CalendarDays },
  { to: "/app/profile", label: "Profile", icon: UserRound },
] as const;

function AppLayout() {
  const { user } = Route.useRouteContext();
  const [open, setOpen] = useState(false);
  const doSignOut = useServerFn(signOut);
  const router = useRouter();
  const navigate = useNavigate();

  const logout = async () => {
    await doSignOut();
    await router.invalidate();
    navigate({ to: "/" });
  };

  const initials = user.name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-5">
        <Logo to="/app" />
        <button className="btn btn-ghost h-9 w-9 px-0 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
          <X className="h-5 w-5" />
        </button>
      </div>
      <nav className="flex-1 space-y-0.5 px-3 py-2">
        {NAV.map((n) => (
          <Link
            key={n.to}
            to={n.to}
            onClick={() => setOpen(false)}
            activeOptions={{ exact: "exact" in n }}
            activeProps={{ className: "bg-brand-soft text-brand-ink font-semibold" }}
            inactiveProps={{ className: "text-ink-2 hover:bg-muted hover:text-ink" }}
            className="flex items-center gap-3 rounded-md px-3 py-2 text-[0.9375rem]"
          >
            <n.icon className="h-[1.125rem] w-[1.125rem]" />
            {n.label}
          </Link>
        ))}
      </nav>
      <div className="border-t border-line p-3">
        <div className="flex items-center gap-3 px-2 py-2">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-bold text-brand-ink">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-ink-2">{user.email}</p>
          </div>
        </div>
        <div className="mt-1 flex items-center gap-1">
          <button onClick={logout} className="btn btn-ghost btn-sm flex-1 justify-start">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
          <ThemeToggle />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="sticky top-0 hidden h-screen border-r border-line bg-surface lg:block">{sidebar}</aside>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/30" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-surface shadow-xl">{sidebar}</aside>
        </div>
      ) : null}

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-surface px-4 lg:hidden">
          <button className="btn btn-ghost h-9 w-9 px-0" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <Logo to="/app" />
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
