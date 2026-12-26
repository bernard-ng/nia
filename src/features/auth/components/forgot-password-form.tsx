import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import { FieldError } from "~/core/ui/components/field";
import { TextField } from "~/core/ui/components/form-fields";
import { SubmitButton } from "~/core/ui/components/submit-button";

import { authClient } from "../client/auth-client";
import { forgotPasswordFormSchema } from "../model/auth-form.contracts";
import {
  AuthFieldGroup,
  AuthPanel,
  AuthStatus,
  AuthStatusAction,
  AuthTextButton,
} from "./auth-panel";

export function ForgotPasswordForm() {
  const requestReset = useMutation({
    mutationFn: async (email: string) => {
      const result = await authClient.requestPasswordReset({
        email,
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (result.error) {
        throw new Error(result.error.message ?? "Unable to send a reset link. Try again.");
      }
    },
  });
  const form = useForm({
    defaultValues: { email: "" },
    onSubmit: ({ value }) => requestReset.mutate(value.email),
    validators: { onSubmit: forgotPasswordFormSchema },
  });

  if (requestReset.isSuccess) {
    return (
      <AuthStatus
        description="If an account matches that address, we sent it a password reset link. It expires in 30 minutes. Check your spam folder if it does not arrive."
        status="sent"
        title="Check your email"
      >
        <AuthStatusAction render={<Link to="/login" />}>Back to login</AuthStatusAction>
        <AuthTextButton onClick={() => requestReset.reset()} type="button">
          Try another email
        </AuthTextButton>
      </AuthStatus>
    );
  }

  return (
    <AuthPanel
      description="Enter your email and we will send you a secure reset link."
      title="Forgot your password?"
    >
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
                disabled={requestReset.isPending}
                errors={field.state.meta.errors}
                label="Email"
                onChange={field.handleChange}
                placeholder="you@example.com"
                type="email"
                value={field.state.value}
              />
            )}
          </form.Field>
          {requestReset.error ? <FieldError>{requestReset.error.message}</FieldError> : null}
          <SubmitButton isSubmitting={requestReset.isPending}>Send reset link</SubmitButton>
          <AuthTextButton nativeButton={false} render={<Link to="/login" />}>
            Back to login
          </AuthTextButton>
        </AuthFieldGroup>
      </form>
    </AuthPanel>
  );
}
