import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { LogoMark } from "./Logo";
import { subscribe } from "@/lib/site.functions";

const cols = [
  {
    title: "Product",
    items: [
      ["How it works", "/features"],
      ["Pricing", "/pricing"],
      ["Sign in", "/login"],
    ],
  },
  {
    title: "Company",
    items: [
      ["About", "/about"],
      ["FAQ", "/faq"],
      ["Contact", "/contact"],
    ],
  },
  {
    title: "Legal",
    items: [
      ["Privacy", "/privacy"],
      ["Terms", "/terms"],
    ],
  },
] as const;

export function Footer() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const sub = useServerFn(subscribe);

  return (
    <footer className="mt-24 border-t border-line bg-surface">
      <div className="shell grid gap-12 py-14 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="max-w-sm">
          <div className="flex items-center gap-2.5">
            <LogoMark />
            <span className="font-bold">MediVerse</span>
          </div>
          <p className="mt-4 text-sm text-ink-2">
            Product updates, roughly once a month. No health tips spam.
          </p>
          <form
            className="mt-3 flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              const res = await sub({ data: { email } }).catch(() => ({ ok: false as const, error: "Couldn't subscribe. Try again." }));
              setBusy(false);
              if (res.ok) {
                toast.success("Subscribed. Check your inbox for updates.");
                setEmail("");
              } else toast.error(res.error);
            }}
          >
            <label htmlFor="footer-email" className="sr-only">
              Email address
            </label>
            <input
              id="footer-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="field"
            />
            <button className="btn btn-secondary" disabled={busy}>
              Subscribe
            </button>
          </form>
        </div>

        {cols.map((c) => (
          <div key={c.title}>
            <h3 className="text-sm font-semibold">{c.title}</h3>
            <ul className="mt-4 space-y-2.5">
              {c.items.map(([label, to]) => (
                <li key={to}>
                  <Link to={to} className="text-sm text-ink-2 hover:text-ink">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="shell flex flex-col gap-2 py-6 text-[0.8125rem] text-ink-2 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} MediVerse. Health information, not a diagnosis.</p>
          <p>In an emergency in India, call 112.</p>
        </div>
      </div>
    </footer>
  );
}
