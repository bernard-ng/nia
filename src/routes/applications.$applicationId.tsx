import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

import { loadApplicationDetailPage } from "~/features/applications/loaders/application-pages.loader";
import { applicationDetailSearchSchema } from "~/features/applications/model/application-route.contracts";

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
  component: ApplicationDetailPage,
});
