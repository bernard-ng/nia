import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

import { PageSkeleton, RouteErrorState } from "~/core/components/ui/data-state";
import { loadProfileDetailPage } from "~/features/profile/loaders/profile-pages.loader";

const ProfileDetailPage = lazyRouteComponent(
  () => import("~/features/profile/pages/profile-detail.page"),
  "ProfileDetailPage",
);

export const Route = createFileRoute("/profile_/$profileId")({
  ssr: true,
  loader: loadProfileDetailPage,
  pendingComponent: () => <PageSkeleton />,
  errorComponent: ({ error, reset }) => <RouteErrorState error={error} reset={reset} />,
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.name ?? "Profile"} · Nia` }] }),
  component: ProfileDetailPage,
});
