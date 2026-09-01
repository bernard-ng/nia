import { createFileRoute } from "@tanstack/react-router";

import { createAppWorkspaceApi } from "~/features/workspace/server/application/workspace-api.server";

export const Route = createFileRoute("/api/documents/$documentId")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const category = new URL(request.url).searchParams.get("category");
        if (category !== "Evidence" && category !== "Artifact")
          return new Response("Invalid document category", { status: 400 });

        const api = await createAppWorkspaceApi();
        const file = await api.documents.getFile({ category, id: params.documentId });
        const bytes = Uint8Array.from(Buffer.from(file.base64, "base64"));
        return new Response(bytes.buffer, {
          headers: {
            "Cache-Control": "private, max-age=60",
            "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(file.fileName)}`,
            "Content-Length": String(bytes.byteLength),
            "Content-Type": file.contentType,
          },
        });
      },
    },
  },
});
