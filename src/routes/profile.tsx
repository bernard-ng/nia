import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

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
  head: () => ({ meta: [{ title: "Profiles · Nia" }] }),
  staticData: { breadcrumb: [{ label: "Profiles" }] },
  component: ProfilesPage,
});
