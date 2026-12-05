import { createFileRoute, Link, redirect, useNavigate, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { signIn, signInDemo, signUp } from "@/lib/auth.functions";

type Search = { mode?: "signin" | "signup" | undefined; next?: string | undefined };

export const Route = createFileRoute("/login")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    mode: s["mode"] === "signup" ? "signup" : undefined,
    next: typeof s["next"] === "string" && s["next"].startsWith("/app") ? s["next"] : undefined,
  }),
  beforeLoad: ({ context }) => {
    if (context.user) throw redirect({ to: "/app" });
  },
  head: () => ({ meta: [{ title: "Sign in — MediVerse" }] }),
  component: Login,
});

function Login() {
  const { mode: initial, next } = Route.useSearch();
  const [mode, setMode] = useState<"signin" | "signup">(initial ?? "signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"form" | "demo" | null>(null);
  const navigate = useNavigate();
  const router = useRouter();
  const doSignIn = useServerFn(signIn);
  const doSignUp = useServerFn(signUp);
  const doDemo = useServerFn(signInDemo);

  const finish = async () => {
    await router.invalidate();
    navigate({ to: next ?? "/app" });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy("form");
    try {
      const res =
        mode === "signin"
          ? await doSignIn({ data: { email, password } })
          : await doSignUp({ data: { name, email, password } });
      if (res.ok) await finish();
      else setError(res.error);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't reach the server. Try again.");
    } finally {
      setBusy(null);
    }
  };

  const demo = async () => {
    setBusy("demo");
    const res = await doDemo().catch(() => ({ ok: false as const, error: "Couldn't open the demo." }));
    if (res.ok) await finish();
    else setError(res.error);
    setBusy(null);
  };

  const signup = mode === "signup";

  return (
    <div className="shell grid gap-16 py-16 lg:grid-cols-[1fr_26rem] lg:py-24">
      <div className="hidden max-w-md lg:block">
        <h1 className="text-4xl font-extrabold tracking-tight">
          {signup ? "Start your health record" : "Welcome back"}
        </h1>
        <p className="mt-4 text-lg text-ink-2">
          {signup
            ? "One place for your readings, medicines, appointments and past symptom checks."
            : "Pick up where you left off. Your readings and history are where you left them."}
        </p>
        <div className="mt-10 border-l-2 border-brand pl-5">
          <p className="font-semibold">Want to look around first?</p>
          <p className="mt-1 text-ink-2">
            The demo account has two weeks of sample readings, medicines and appointments.
          </p>
          <button onClick={demo} disabled={busy !== null} className="btn btn-secondary mt-4">
            {busy === "demo" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Open the demo account
          </button>
        </div>
      </div>

      <div className="panel p-6 sm:p-8">
        <div className="mb-6 grid grid-cols-2 rounded-md bg-muted p-1 text-sm font-semibold" role="tablist">
          {(["signin", "signup"] as const).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              onClick={() => {
                setMode(m);
                setError(null);
              }}
              className={`rounded-[5px] py-2 ${mode === m ? "bg-surface text-ink shadow-sm" : "text-ink-2"}`}
            >
              {m === "signin" ? "Sign in" : "Create account"}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-4" noValidate>
          {signup ? (
            <div>
              <label htmlFor="name" className="label">
                Full name
              </label>
              <input
                id="name"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="field"
              />
            </div>
          ) : null}
          <div>
            <label htmlFor="email" className="label">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field"
            />
          </div>
          <div>
            <label htmlFor="password" className="label">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete={signup ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field"
            />
            {signup ? <p className="help">At least 8 characters.</p> : null}
          </div>

          {error ? (
            <p role="alert" className="rounded-md bg-signal-soft px-3 py-2 text-sm text-signal">
              {error}
            </p>
          ) : null}

          <button className="btn btn-primary w-full" disabled={busy !== null}>
            {busy === "form" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {signup ? "Create account" : "Sign in"}
          </button>
        </form>

        <button onClick={demo} disabled={busy !== null} className="btn btn-ghost mt-3 w-full lg:hidden">
          Open the demo account
        </button>

        <p className="mt-6 text-[0.8125rem] text-ink-2">
          By continuing you agree to the{" "}
          <Link to="/terms" className="link">
            terms
          </Link>{" "}
          and{" "}
          <Link to="/privacy" className="link">
            privacy policy
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
