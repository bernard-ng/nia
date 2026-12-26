import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { z } from "zod";

import { FieldError } from "~/core/ui/components/field";
import { TextField } from "~/core/ui/components/form-fields";
import { SubmitButton } from "~/core/ui/components/submit-button";

import { authClient } from "../client/auth-client";
import { loginFormSchema } from "../model/auth-form.contracts";
import { safeRedirect } from "../model/safe-redirect";
import { AuthFieldGroup, AuthPanel } from "./auth-panel";

type LoginFormProps = { redirectTo?: string };

export function LoginForm({ redirectTo }: LoginFormProps) {
  const logIn = useMutation({
    mutationFn: async (credentials: z.infer<typeof loginFormSchema>) => {
      const result = await authClient.signIn.email(credentials);

      if (result.error) {
        throw new Error(result.error.message ?? "Unable to log in. Try again.");
      }
    },
    // A full load lets the server read the new session.
    onSuccess: () => window.location.assign(safeRedirect(redirectTo)),
  });
  const form = useForm({
    defaultValues: { email: "", password: "" },
    onSubmit: ({ value }) => logIn.mutate(value),
    validators: { onSubmit: loginFormSchema },
  });

  return (
    <AuthPanel description="Use the account you were given." title="Log in to Nia">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <AuthFieldGroup>
          <form.Field name="email">
            {(field) => (
              <TextField
                autoComplete="email"
                autoFocus
                disabled={logIn.isPending}
                errors={field.state.meta.errors}
                label="Email"
                onChange={field.handleChange}
                placeholder="you@example.com"
                type="email"
                value={field.state.value}
              />
            )}
          </form.Field>
          <form.Field name="password">
            {(field) => (
              <TextField
                autoComplete="current-password"
                disabled={logIn.isPending}
                errors={field.state.meta.errors}
                label="Password"
                labelAction={
                  <Link
                    className="text-muted-foreground text-xs underline-offset-4 transition-colors duration-150 hover:text-foreground hover:underline"
                    to="/forgot-password"
                  >
                    Forgot your password?
                  </Link>
                }
                onChange={field.handleChange}
                type="password"
                value={field.state.value}
              />
            )}
          </form.Field>
          {logIn.error ? <FieldError>{logIn.error.message}</FieldError> : null}
          <SubmitButton isSubmitting={logIn.isPending || logIn.isSuccess}>Log in</SubmitButton>
        </AuthFieldGroup>
      </form>
    </AuthPanel>
  );
}
