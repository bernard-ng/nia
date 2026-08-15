import { createFileRoute } from "@tanstack/react-router";

import { readDocumentFile } from "~/features/workspace/server/workspace.repository.server";

export const Route = createFileRoute("/api/documents/$documentId")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const category = new URL(request.url).searchParams.get("category");
        if (category !== "Evidence" && category !== "Artifact")
          return new Response("Invalid document category", { status: 400 });

        const file = await readDocumentFile({ category, id: params.documentId });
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
