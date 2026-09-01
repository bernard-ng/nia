import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

import { loadApplicationsPage } from "~/features/applications/loaders/application-pages.loader";
import { applicationFiltersSchema } from "~/features/workspace/domain/contracts";

const ApplicationsPage = lazyRouteComponent(
  () => import("~/features/applications/pages/applications.page"),
  "ApplicationsPage",
);

export const Route = createFileRoute("/applications/")({
  ssr: true,
  validateSearch: applicationFiltersSchema,
  loader: loadApplicationsPage,
  head: () => ({ meta: [{ title: "Applications · Nia" }] }),
  component: ApplicationsPage,
});
