import { notFound } from "@tanstack/react-router";

import { getDocuments } from "~/features/workspace/server/controllers/document.functions";

export const loadDocumentsPage = () => getDocuments();

export async function loadDocumentDetailPage({ params }: { params: { documentId: string } }) {
  const document = (await getDocuments()).find((item) => item.id === params.documentId);
  if (!document) throw notFound();
  return document;
}
