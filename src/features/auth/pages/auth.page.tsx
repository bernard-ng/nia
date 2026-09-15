import { getRouteApi } from "@tanstack/react-router";

import {
  ForgotPasswordForm,
  LoginForm,
  ResetPasswordForm,
} from "~/features/auth/components/auth-form";

const loginRouteApi = getRouteApi("/login");
const resetPasswordRouteApi = getRouteApi("/reset-password");

export function LoginPage() {
  return <LoginForm redirectTo={loginRouteApi.useSearch().redirect} />;
}

export function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}

export function ResetPasswordPage() {
  return <ResetPasswordForm token={resetPasswordRouteApi.useSearch().token} />;
}
