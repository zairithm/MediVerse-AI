import { createFileRoute, redirect } from "@tanstack/react-router";

/** Old URL from the first version of the site. */
export const Route = createFileRoute("/dashboard")({
  beforeLoad: () => {
    throw redirect({ to: "/app", statusCode: 301 });
  },
});
