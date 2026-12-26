import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

import { loadDocumentsPage } from "~/features/documents/loaders/document-pages.loader";
import { documentsSearchSchema } from "~/features/documents/model/document-route.contracts";

const DocumentsPage = lazyRouteComponent(
  () => import("~/features/documents/pages/documents.page"),
  "DocumentsPage",
);

export const Route = createFileRoute("/documents/")({
  ssr: true,
  validateSearch: documentsSearchSchema,
  loader: loadDocumentsPage,
  head: () => ({ meta: [{ title: "Documents · Nia" }] }),
  staticData: { breadcrumb: [{ label: "Documents" }] },
  component: DocumentsPage,
});
