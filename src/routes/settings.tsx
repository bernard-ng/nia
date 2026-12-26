import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

import { loadSettingsPage } from "~/features/settings/loaders/settings.loader";

const SettingsPage = lazyRouteComponent(
  () => import("~/features/settings/pages/settings.page"),
  "SettingsPage",
);

export const Route = createFileRoute("/settings")({
  ssr: true,
  loader: loadSettingsPage,
  head: () => ({ meta: [{ title: "Settings · Nia" }] }),
  staticData: { breadcrumb: [{ label: "Settings" }] },
  component: SettingsPage,
});
