import { useForm } from "@tanstack/react-form";
import { Link } from "@tanstack/react-router";
import {
  ArrowRightIcon,
  BriefcaseBusinessIcon,
  CheckCircle2Icon,
  LoaderCircleIcon,
  LockKeyholeIcon,
} from "lucide-react";
import { type ReactNode, useState } from "react";

import { Button } from "~/core/components/ui/button";
import { Input } from "~/core/components/ui/input";
import { Label } from "~/core/components/ui/label";
import { authClient } from "~/features/auth/client/auth-client";

function safeRedirect(value: string | undefined) {
  return value?.startsWith("/") && !value.startsWith("//") ? value : "/";
}

function AuthPageLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-6 py-10 text-foreground md:px-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Link
          aria-label="Nia home"
          className="self-center rounded-xl focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          to="/login"
        >
          <span className="flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <BriefcaseBusinessIcon aria-hidden="true" className="size-6" />
          </span>
        </Link>
        {children}
        <p className="px-4 text-center text-sm leading-5 text-balance text-muted-foreground">
          Access is restricted to authorized Nia accounts.
        </p>
      </div>
    </main>
  );
}

function AuthPanel({
  children,
  description,
  title,
}: {
  children: ReactNode;
  description: ReactNode;
  title: ReactNode;
}) {
  return (
    <section aria-labelledby="auth-page-title" className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-balance text-2xl font-semibold" id="auth-page-title">
          {title}
        </h1>
        <p className="max-w-sm text-pretty text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  );
}

function FormError({ message }: { message: string }) {
  if (!message) {
    return null;
  }

  return (
    <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
      {message}
    </p>
  );
}

export function LoginForm({ redirectTo }: { redirectTo?: string }) {
  const [error, setError] = useState("");
  const form = useForm({
    defaultValues: { email: "", password: "" },
    onSubmit: async ({ value }) => {
      setError("");
      const result = await authClient.signIn.email({
        email: value.email.trim(),
        password: value.password,
      });

      if (result.error) {
        setError(result.error.message ?? "Unable to sign in. Please try again.");
        return;
      }

      window.location.assign(safeRedirect(redirectTo));
    },
  });

  return (
    <AuthPageLayout>
      <AuthPanel description="Enter your email below to access your career workspace." title="Nia">
        <form
          className="flex flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
        >
          <div className="grid gap-5">
            <form.Field name="email">
              {(field) => (
                <div className="grid gap-2">
                  <Label htmlFor="auth-email">Email</Label>
                  <Input
                    autoComplete="email"
                    autoFocus
                    className="h-11 px-3"
                    id="auth-email"
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder="you@example.com"
                    required
                    type="email"
                    value={field.state.value}
                  />
                </div>
              )}
            </form.Field>
            <form.Field name="password">
              {(field) => (
                <div className="grid gap-2">
                  <div className="flex items-center">
                    <Label htmlFor="auth-password">Password</Label>
                    <Link
                      className="ml-auto text-sm underline-offset-4 hover:underline"
                      to="/forgot-password"
                    >
                      Forgot your password?
                    </Link>
                  </div>
                  <Input
                    autoComplete="current-password"
                    className="h-11 px-3"
                    id="auth-password"
                    minLength={8}
                    onChange={(event) => field.handleChange(event.target.value)}
                    required
                    type="password"
                    value={field.state.value}
                  />
                </div>
              )}
            </form.Field>
          </div>
          <FormError message={error} />
          <form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting] as const}>
            {([canSubmit, isSubmitting]) => (
              <Button
                className="min-h-11 w-full px-4"
                disabled={!canSubmit || isSubmitting}
                type="submit"
              >
                {isSubmitting ? (
                  <>
                    <LoaderCircleIcon className="animate-spin" />
                    Signing in…
                  </>
                ) : (
                  <>
                    Sign in
                    <ArrowRightIcon />
                  </>
                )}
              </Button>
            )}
          </form.Subscribe>
        </form>
      </AuthPanel>
    </AuthPageLayout>
  );
}

export function ForgotPasswordForm() {
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const form = useForm({
    defaultValues: { email: "" },
    onSubmit: async ({ value }) => {
      setError("");
      const result = await authClient.requestPasswordReset({
        email: value.email.trim(),
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (result.error) {
        setError(result.error.message ?? "Unable to send a reset link. Please try again.");
        return;
      }

      setSubmitted(true);
    },
  });

  if (submitted) {
    return (
      <AuthPageLayout>
        <AuthPanel
          description="If an account matches that address, we sent a password reset link."
          title="Check your email"
        >
          <div className="rounded-lg border bg-card p-4 text-sm">
            <div className="flex items-start gap-3">
              <CheckCircle2Icon className="mt-0.5 size-4 shrink-0" />
              <div>
                <p className="font-medium">Request received</p>
                <p className="mt-1 text-muted-foreground">
                  The link expires in 30 minutes. Check your spam folder if it does not arrive.
                </p>
              </div>
            </div>
          </div>
          <Button className="min-h-11 w-full" render={<Link to="/login" />}>
            Back to sign in
          </Button>
          <Button onClick={() => setSubmitted(false)} type="button" variant="ghost">
            Try another email
          </Button>
        </AuthPanel>
      </AuthPageLayout>
    );
  }

  return (
    <AuthPageLayout>
      <AuthPanel
        description="Enter your email and we will send you a secure reset link."
        title="Forgot your password?"
      >
        <form
          className="flex flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
        >
          <form.Field name="email">
            {(field) => (
              <div className="grid gap-2">
                <Label htmlFor="reset-email">Email</Label>
                <Input
                  autoComplete="email"
                  autoFocus
                  className="h-11 px-3"
                  id="reset-email"
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder="you@example.com"
                  required
                  type="email"
                  value={field.state.value}
                />
              </div>
            )}
          </form.Field>
          <FormError message={error} />
          <form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting] as const}>
            {([canSubmit, isSubmitting]) => (
              <Button
                className="min-h-11 w-full"
                disabled={!canSubmit || isSubmitting}
                type="submit"
              >
                {isSubmitting ? (
                  <>
                    <LoaderCircleIcon className="animate-spin" />
                    Sending…
                  </>
                ) : (
                  "Send reset link"
                )}
              </Button>
            )}
          </form.Subscribe>
          <Button className="min-h-11 w-full" render={<Link to="/login" />} variant="ghost">
            Back to sign in
          </Button>
        </form>
      </AuthPanel>
    </AuthPageLayout>
  );
}

export function ResetPasswordForm({ token }: { token?: string }) {
  const [error, setError] = useState("");
  const [completed, setCompleted] = useState(false);
  const form = useForm({
    defaultValues: { confirmPassword: "", password: "" },
    onSubmit: async ({ value }) => {
      setError("");

      if (value.password !== value.confirmPassword) {
        setError("Passwords do not match.");
        return;
      }

      if (!token) {
        setError("This password reset link is incomplete or no longer valid.");
        return;
      }

      const result = await authClient.resetPassword({ newPassword: value.password, token });

      if (result.error) {
        setError(
          result.error.message ?? "Unable to reset your password. Please request a new link.",
        );
        return;
      }

      setCompleted(true);
    },
  });

  if (!token) {
    return (
      <AuthPageLayout>
        <AuthPanel
          description="This link is incomplete, expired, or has already been used."
          title="Invalid reset link"
        >
          <Button className="min-h-11 w-full" render={<Link to="/forgot-password" />}>
            Request a new reset link
          </Button>
        </AuthPanel>
      </AuthPageLayout>
    );
  }

  if (completed) {
    return (
      <AuthPageLayout>
        <AuthPanel description="Your new password is ready to use." title="Password reset">
          <div className="rounded-lg border bg-card p-4 text-sm">
            <div className="flex items-start gap-3">
              <CheckCircle2Icon className="mt-0.5 size-4 shrink-0" />
              <div>
                <p className="font-medium">All done</p>
                <p className="mt-1 text-muted-foreground">
                  Existing sessions have been signed out for your security.
                </p>
              </div>
            </div>
          </div>
          <Button className="min-h-11 w-full" render={<Link to="/login" />}>
            Sign in with your new password
          </Button>
        </AuthPanel>
      </AuthPageLayout>
    );
  }

  return (
    <AuthPageLayout>
      <AuthPanel
        description="Use at least 8 characters. Your reset link can only be used once."
        title="Choose a new password"
      >
        <form
          className="flex flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
        >
          <div className="grid gap-5">
            <form.Field name="password">
              {(field) => (
                <div className="grid gap-2">
                  <Label htmlFor="new-password">New password</Label>
                  <Input
                    autoComplete="new-password"
                    autoFocus
                    className="h-11 px-3"
                    id="new-password"
                    minLength={8}
                    onChange={(event) => field.handleChange(event.target.value)}
                    required
                    type="password"
                    value={field.state.value}
                  />
                </div>
              )}
            </form.Field>
            <form.Field name="confirmPassword">
              {(field) => (
                <div className="grid gap-2">
                  <Label htmlFor="confirm-password">Confirm new password</Label>
                  <Input
                    autoComplete="new-password"
                    className="h-11 px-3"
                    id="confirm-password"
                    minLength={8}
                    onChange={(event) => field.handleChange(event.target.value)}
                    required
                    type="password"
                    value={field.state.value}
                  />
                </div>
              )}
            </form.Field>
          </div>
          <FormError message={error} />
          <form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting] as const}>
            {([canSubmit, isSubmitting]) => (
              <Button
                className="min-h-11 w-full"
                disabled={!canSubmit || isSubmitting}
                type="submit"
              >
                {isSubmitting ? (
                  <>
                    <LoaderCircleIcon className="animate-spin" />
                    Resetting…
                  </>
                ) : (
                  <>
                    <LockKeyholeIcon />
                    Reset password
                  </>
                )}
              </Button>
            )}
          </form.Subscribe>
        </form>
      </AuthPanel>
    </AuthPageLayout>
  );
}
