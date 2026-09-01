import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

import { PageSkeleton, RouteErrorState } from "~/core/components/ui/data-state";
import { loadDocumentDetailPage } from "~/features/documents/loaders/document-pages.loader";

const DocumentDetailPage = lazyRouteComponent(
  () => import("~/features/documents/pages/document-detail.page"),
  "DocumentDetailPage",
);

export const Route = createFileRoute("/documents/$documentId")({
  ssr: "data-only",
  loader: loadDocumentDetailPage,
  pendingComponent: () => <PageSkeleton rows={3} />,
  errorComponent: ({ error, reset }) => <RouteErrorState error={error} reset={reset} />,
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.name ?? "Document"} · Nia` }] }),
  component: DocumentDetailPage,
});
