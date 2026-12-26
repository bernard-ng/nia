import { createFileRoute } from "@tanstack/react-router";

import { reportReadiness } from "~/core/api/health.server";

export const Route = createFileRoute("/health/ready")({
  server: { handlers: { GET: () => reportReadiness() } },
});
