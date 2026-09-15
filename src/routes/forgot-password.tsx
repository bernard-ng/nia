import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

const ForgotPasswordPage = lazyRouteComponent(
  () => import("~/features/auth/pages/auth.page"),
  "ForgotPasswordPage",
);

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [{ title: "Forgot password · Nia" }] }),
  component: ForgotPasswordPage,
});
