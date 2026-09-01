import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

import { loadOnboardingPage } from "~/features/onboarding/loaders/onboarding.loader";

const OnboardingPage = lazyRouteComponent(
  () => import("~/features/onboarding/pages/onboarding.page"),
  "OnboardingPage",
);

export const Route = createFileRoute("/onboarding")({
  ssr: true,
  loader: loadOnboardingPage,
  head: () => ({ meta: [{ title: "Get started · Nia" }] }),
  component: OnboardingPage,
});
