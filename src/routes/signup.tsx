import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { AuthForm } from "~/features/auth/components/auth-form";

const searchSchema = z.object({ redirect: z.string().optional() });

export const Route = createFileRoute("/signup")({
  validateSearch: searchSchema,
  head: () => ({ meta: [{ title: "Create account · Nia" }] }),
  component: () => <AuthForm mode="signup" redirectTo={Route.useSearch().redirect} />,
});
