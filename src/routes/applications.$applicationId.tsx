import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

import { applicationDetailSearchSchema } from "~/features/applications/application.contracts";
import { loadApplicationDetailPage } from "~/features/applications/loaders/application-pages.loader";

const ApplicationDetailPage = lazyRouteComponent(
  () => import("~/features/applications/pages/application-detail.page"),
  "ApplicationDetailPage",
);

export const Route = createFileRoute("/applications/$applicationId")({
  ssr: true,
  validateSearch: applicationDetailSearchSchema,
  loader: loadApplicationDetailPage,
  head: ({ loaderData }) => ({
    meta: [{ title: `${loaderData?.application.title ?? "Application"} · Nia` }],
  }),
  staticData: {
    breadcrumb: [{ label: "Applications", to: "/applications" }, { label: "Application" }],
  },
  component: ApplicationDetailPage,
});
