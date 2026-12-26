import { createFileRoute } from "@tanstack/react-router";

import { reportLiveness } from "~/core/api/health.server";

export const Route = createFileRoute("/health/live")({
  server: { handlers: { GET: () => reportLiveness() } },
});
