import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

import { loadDashboardPage } from "~/features/dashboard/loaders/dashboard.loader";

const DashboardPage = lazyRouteComponent(
  () => import("~/features/dashboard/pages/dashboard.page"),
  "DashboardPage",
);

export const Route = createFileRoute("/")({
  ssr: true,
  loader: loadDashboardPage,
  head: () => ({ meta: [{ title: "Overview · Nia" }] }),
  staticData: { breadcrumb: [{ label: "Overview" }] },
  component: DashboardPage,
});
