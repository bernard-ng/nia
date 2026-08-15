import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { AuthForm } from "~/features/auth/components/auth-form";

const searchSchema = z.object({ redirect: z.string().optional() });

export const Route = createFileRoute("/login")({
  validateSearch: searchSchema,
  head: () => ({ meta: [{ title: "Sign in · Nia" }] }),
  component: () => <AuthForm mode="login" redirectTo={Route.useSearch().redirect} />,
});
