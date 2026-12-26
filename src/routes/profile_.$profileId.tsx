import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

import { loadProfileDetailPage } from "~/features/profile/loaders/profile-pages.loader";

const ProfileDetailPage = lazyRouteComponent(
  () => import("~/features/profile/pages/profile-detail.page"),
  "ProfileDetailPage",
);

export const Route = createFileRoute("/profile_/$profileId")({
  ssr: true,
  loader: loadProfileDetailPage,
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.name ?? "Profile"} · Nia` }] }),
  staticData: { breadcrumb: [{ label: "Profiles", to: "/profile" }, { label: "Profile" }] },
  component: ProfileDetailPage,
});
