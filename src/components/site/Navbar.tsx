import { Link, useRouteContext } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

const links = [
  { to: "/features", label: "How it works" },
  { to: "/pricing", label: "Pricing" },
  { to: "/about", label: "About" },
  { to: "/faq", label: "FAQ" },
  { to: "/contact", label: "Contact" },
] as const;

export function Navbar() {
  const [open, setOpen] = useState(false);
  const { user } = useRouteContext({ from: "__root__" });

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ground/90 backdrop-blur-md">
      <nav className="shell flex h-16 items-center gap-8">
        <Logo />

        <div className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              activeProps={{ className: "text-ink" }}
              inactiveProps={{ className: "text-ink-2" }}
              className="rounded-md px-3 py-2 text-[0.9375rem] font-medium hover:text-ink"
            >
              {l.label}
            </Link>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          {user ? (
            <Link to="/app" className="btn btn-primary hidden sm:inline-flex">
              Open my record
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost hidden sm:inline-flex">
                Sign in
              </Link>
              <Link to="/login" search={{ mode: "signup" }} className="btn btn-primary hidden sm:inline-flex">
                Create free account
              </Link>
            </>
          )}
          <button
            className="btn btn-ghost h-9 w-9 px-0 md:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {open ? (
        <div className="shell border-t border-line pt-2 pb-4 md:hidden">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setOpen(false)}
              className="block rounded-md px-2 py-2.5 font-medium text-ink-2 hover:text-ink"
            >
              {l.label}
            </Link>
          ))}
          <Link
            to={user ? "/app" : "/login"}
            onClick={() => setOpen(false)}
            className="btn btn-primary mt-3 w-full"
          >
            {user ? "Open my record" : "Sign in"}
          </Link>
        </div>
      ) : null}
    </header>
  );
}
