import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

import { loadDocumentDetailPage } from "~/features/documents/loaders/document-pages.loader";

const DocumentDetailPage = lazyRouteComponent(
  () => import("~/features/documents/pages/document-detail.page"),
  "DocumentDetailPage",
);

export const Route = createFileRoute("/documents/$documentId")({
  ssr: "data-only",
  loader: loadDocumentDetailPage,
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.name ?? "Document"} · Nia` }] }),
  staticData: { breadcrumb: [{ label: "Documents", to: "/documents" }, { label: "Document" }] },
  component: DocumentDetailPage,
});
