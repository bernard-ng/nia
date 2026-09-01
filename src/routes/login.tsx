import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

import { authSearchSchema } from "~/features/auth/model/auth-route.contracts";

const LoginPage = lazyRouteComponent(() => import("~/features/auth/pages/auth.page"), "LoginPage");

export const Route = createFileRoute("/login")({
  validateSearch: authSearchSchema,
  head: () => ({ meta: [{ title: "Sign in · Nia" }] }),
  component: LoginPage,
});
