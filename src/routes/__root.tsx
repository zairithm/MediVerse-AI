import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportError } from "../lib/error-reporting";
import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { Toaster } from "@/components/ui/sonner";
import { getSession, type SessionUser } from "@/lib/auth.functions";

function NotFoundComponent() {
  return (
    <div className="shell py-28">
      <p className="num text-sm font-semibold text-brand">404</p>
      <h1 className="mt-2 text-3xl font-bold">This page doesn't exist</h1>
      <p className="mt-3 max-w-md text-ink-2">The link may be old, or the address has a typo.</p>
      <Link to="/" className="btn btn-primary mt-8">
        Go to the home page
      </Link>
    </div>
  );
}

function ErrorComponent({ error: raw, reset }: { error: unknown; reset: () => void }) {
  const error = raw instanceof Error ? raw : new Error(String(raw));
  const router = useRouter();
  useEffect(() => {
    console.error(error);
    reportError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="shell py-28">
      <h1 className="text-2xl font-bold">This page didn't load</h1>
      <p className="mt-3 max-w-md text-ink-2">{error.message || "An unexpected error occurred."}</p>
      <div className="mt-8 flex gap-3">
        <button
          className="btn btn-primary"
          onClick={() => {
            router.invalidate();
            reset();
          }}
        >
          Try again
        </button>
        <a href="/" className="btn btn-secondary">
          Go home
        </a>
      </div>
    </div>
  );
}

const THEME_SCRIPT = `try{if(localStorage.getItem("mv-theme")==="dark")document.documentElement.classList.add("dark")}catch(e){}`;

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  beforeLoad: async (): Promise<{ user: SessionUser | null }> => ({ user: await getSession() }),
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "MediVerse — Check symptoms and keep your health record in one place" },
      {
        name: "description",
        content:
          "MediVerse helps you check symptoms, log vitals, track medicines and appointments, and ask health questions with cited answers.",
      },
      { name: "theme-color", content: "#0b6e5f" },
      { property: "og:site_name", content: "MediVerse" },
      { property: "og:type", content: "website" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600;700;800&display=swap",
      },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const inApp = useRouterState({ select: (s) => s.location.pathname.startsWith("/app") });

  return (
    <QueryClientProvider client={queryClient}>
      {inApp ? (
        <Outlet />
      ) : (
        <div className="flex min-h-screen flex-col">
          <Navbar />
          <main className="flex-1">
            <Outlet />
          </main>
          <Footer />
        </div>
      )}
      <Toaster position="bottom-right" />
    </QueryClientProvider>
  );
}
