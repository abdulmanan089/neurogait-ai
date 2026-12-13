import { createFileRoute, redirect } from "@tanstack/react-router";

// Keep previously shared /index links working instead of showing a 404.
export const Route = createFileRoute("/index/")({
  beforeLoad: () => {
    throw redirect({ to: "/", replace: true });
  },
});
