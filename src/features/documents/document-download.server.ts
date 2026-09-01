import { createAppApi } from "~/core/api/api.server";

export async function downloadDocument(request: Request, documentId: string) {
  const category = new URL(request.url).searchParams.get("category");
  if (category !== "Evidence" && category !== "Artifact")
    return new Response("Invalid document category", { status: 400 });

  const api = await createAppApi();
  const file = await api.documents.getFile({ category, id: documentId });
  const bytes = Uint8Array.from(Buffer.from(file.base64, "base64"));

  return new Response(bytes.buffer, {
    headers: {
      "Cache-Control": "private, max-age=60",
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(file.fileName)}`,
      "Content-Length": String(bytes.byteLength),
      "Content-Type": file.contentType,
    },
  });
}
