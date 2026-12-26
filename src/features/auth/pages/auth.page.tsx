import { getRouteApi } from "@tanstack/react-router";

import { AuthLayout } from "../components/auth-layout";
import { ForgotPasswordForm } from "../components/forgot-password-form";
import { LoginForm } from "../components/login-form";
import { ResetPasswordForm } from "../components/reset-password-form";

const loginRouteApi = getRouteApi("/login");
const resetPasswordRouteApi = getRouteApi("/reset-password");

export function LoginPage() {
  return (
    <AuthLayout>
      <LoginForm redirectTo={loginRouteApi.useSearch().redirect} />
    </AuthLayout>
  );
}

export function ForgotPasswordPage() {
  return (
    <AuthLayout>
      <ForgotPasswordForm />
    </AuthLayout>
  );
}

export function ResetPasswordPage() {
  return (
    <AuthLayout>
      <ResetPasswordForm token={resetPasswordRouteApi.useSearch().token} />
    </AuthLayout>
  );
}
