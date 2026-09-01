import { getRouteApi } from "@tanstack/react-router";

import { AuthForm } from "~/features/auth/components/auth-form";

const loginRouteApi = getRouteApi("/login");
const signupRouteApi = getRouteApi("/signup");

export function LoginPage() {
  return <AuthForm mode="login" redirectTo={loginRouteApi.useSearch().redirect} />;
}

export function SignupPage() {
  return <AuthForm mode="signup" redirectTo={signupRouteApi.useSearch().redirect} />;
}
