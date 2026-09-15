import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

import { resetPasswordSearchSchema } from "~/features/auth/model/auth-route.contracts";

const ResetPasswordPage = lazyRouteComponent(
  () => import("~/features/auth/pages/auth.page"),
  "ResetPasswordPage",
);

export const Route = createFileRoute("/reset-password")({
  validateSearch: resetPasswordSearchSchema,
  head: () => ({ meta: [{ title: "Reset password · Nia" }] }),
  component: ResetPasswordPage,
});
