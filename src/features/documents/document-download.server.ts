import { createAppApi } from "~/core/api/api.server";

export async function downloadDocument(request: Request, documentId: string) {
  const category = new URL(request.url).searchParams.get("category");
  if (category !== "Evidence" && category !== "Artifact")
    return new Response("Invalid document category", { status: 400 });

  const api = await createAppApi();
  const file = await api.documents.getFile({ category, id: documentId });
  const disposition = new URL(request.url).searchParams.has("download") ? "attachment" : "inline";
  const body = Uint8Array.from(file.body);

  return new Response(body.buffer, {
    headers: {
      "Cache-Control": "private, max-age=60",
      "Content-Disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(file.fileName)}`,
      "Content-Length": String(body.byteLength),
      "Content-Type": file.contentType,
    },
  });
}
