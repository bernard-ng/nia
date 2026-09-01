import { createFileRoute } from "@tanstack/react-router";

import { handleMcpRequest } from "~/core/mcp/handler.server";

export const Route = createFileRoute("/mcp")({
  server: {
    handlers: {
      DELETE: ({ request }) => handleMcpRequest(request),
      GET: ({ request }) => handleMcpRequest(request),
      POST: ({ request }) => handleMcpRequest(request),
    },
  },
});
