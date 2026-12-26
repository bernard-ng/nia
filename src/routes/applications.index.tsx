import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

import { applicationSearchSchema } from "~/features/applications/application.contracts";
import { loadApplicationsPage } from "~/features/applications/loaders/application-pages.loader";

const ApplicationsPage = lazyRouteComponent(
  () => import("~/features/applications/pages/applications.page"),
  "ApplicationsPage",
);

export const Route = createFileRoute("/applications/")({
  ssr: true,
  validateSearch: applicationSearchSchema,
  loader: loadApplicationsPage,
  head: () => ({ meta: [{ title: "Applications · Nia" }] }),
  staticData: { breadcrumb: [{ label: "Applications" }] },
  component: ApplicationsPage,
});
