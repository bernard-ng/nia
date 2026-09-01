import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

import { PageSkeleton, RouteErrorState } from "~/core/components/ui/data-state";
import { loadSettingsPage } from "~/features/settings/loaders/settings.loader";

const SettingsPage = lazyRouteComponent(
  () => import("~/features/settings/pages/settings.page"),
  "SettingsPage",
);

export const Route = createFileRoute("/settings")({
  ssr: true,
  loader: loadSettingsPage,
  pendingComponent: () => <PageSkeleton />,
  errorComponent: ({ error, reset }) => <RouteErrorState error={error} reset={reset} />,
  head: () => ({ meta: [{ title: "Profile settings · Nia" }] }),
  component: SettingsPage,
});
