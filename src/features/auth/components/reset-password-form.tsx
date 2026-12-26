import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import { FieldError } from "~/core/ui/components/field";
import { TextField } from "~/core/ui/components/form-fields";
import { SubmitButton } from "~/core/ui/components/submit-button";

import { authClient } from "../client/auth-client";
import { resetPasswordFormSchema } from "../model/auth-form.contracts";
import { AuthFieldGroup, AuthPanel, AuthStatus, AuthStatusAction } from "./auth-panel";

type ResetPasswordFormProps = { token?: string };

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  if (!token) {
    return (
      <AuthStatus
        description="This link is incomplete or no longer valid. Reset links expire after 30 minutes and work only once."
        status="invalid"
        title="Invalid reset link"
      >
        <AuthStatusAction render={<Link to="/forgot-password" />}>
          Request a new link
        </AuthStatusAction>
      </AuthStatus>
    );
  }

  return <NewPasswordForm token={token} />;
}

function NewPasswordForm({ token }: { token: string }) {
  const resetPassword = useMutation({
    mutationFn: async (newPassword: string) => {
      const result = await authClient.resetPassword({ newPassword, token });

      if (result.error) {
        throw new Error(
          result.error.message ?? "Unable to reset your password. Request a new link.",
        );
      }
    },
  });
  const form = useForm({
    defaultValues: { confirmPassword: "", password: "" },
    onSubmit: ({ value }) => resetPassword.mutate(value.password),
    validators: { onSubmit: resetPasswordFormSchema },
  });

  if (resetPassword.isSuccess) {
    return (
      <AuthStatus
        description="For your security, every open Nia session has been signed out."
        status="done"
        title="Your password is changed"
      >
        <AuthStatusAction render={<Link to="/login" />}>Log in</AuthStatusAction>
      </AuthStatus>
    );
  }

  return (
    <AuthPanel
      description="Use at least 8 characters. Your reset link can only be used once."
      title="Choose a new password"
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <AuthFieldGroup>
          <form.Field name="password">
            {(field) => (
              <TextField
                autoComplete="new-password"
                autoFocus
                disabled={resetPassword.isPending}
                errors={field.state.meta.errors}
                label="New password"
                onChange={field.handleChange}
                type="password"
                value={field.state.value}
              />
            )}
          </form.Field>
          <form.Field name="confirmPassword">
            {(field) => (
              <TextField
                autoComplete="new-password"
                disabled={resetPassword.isPending}
                errors={field.state.meta.errors}
                label="Confirm new password"
                onChange={field.handleChange}
                type="password"
                value={field.state.value}
              />
            )}
          </form.Field>
          {resetPassword.error ? <FieldError>{resetPassword.error.message}</FieldError> : null}
          <SubmitButton isSubmitting={resetPassword.isPending}>Reset password</SubmitButton>
        </AuthFieldGroup>
      </form>
    </AuthPanel>
  );
}
