import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

import { authSearchSchema } from "~/features/auth/model/auth-route.contracts";

const SignupPage = lazyRouteComponent(
  () => import("~/features/auth/pages/auth.page"),
  "SignupPage",
);

export const Route = createFileRoute("/signup")({
  validateSearch: authSearchSchema,
  head: () => ({ meta: [{ title: "Create account · Nia" }] }),
  component: SignupPage,
});
