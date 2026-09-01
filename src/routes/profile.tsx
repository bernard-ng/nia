import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

import { PageSkeleton, RouteErrorState } from "~/core/components/ui/data-state";
import { loadProfilesPage } from "~/features/profile/loaders/profile-pages.loader";
import { profileSearchSchema } from "~/features/profile/model/profile-route.contracts";

const ProfilesPage = lazyRouteComponent(
  () => import("~/features/profile/pages/profiles.page"),
  "ProfilesPage",
);

export const Route = createFileRoute("/profile")({
  ssr: true,
  validateSearch: profileSearchSchema,
  loader: loadProfilesPage,
  pendingComponent: () => <PageSkeleton />,
  errorComponent: ({ error, reset }) => <RouteErrorState error={error} reset={reset} />,
  head: () => ({ meta: [{ title: "Profiles · Nia" }] }),
  component: ProfilesPage,
});
