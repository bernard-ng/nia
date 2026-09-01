import { createFileRoute } from "@tanstack/react-router";

import { downloadDocument } from "~/features/documents/document-download.server";

export const Route = createFileRoute("/api/documents/$documentId")({
  server: {
    handlers: {
      GET: ({ params, request }) => downloadDocument(request, params.documentId),
    },
  },
});
