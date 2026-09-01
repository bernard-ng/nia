import { useForm } from "@tanstack/react-form";
import { Link } from "@tanstack/react-router";
import { ArrowRight, LoaderCircle, LockKeyhole } from "lucide-react";
import { useState } from "react";

import { Button } from "~/core/components/ui/button";
import { Input } from "~/core/components/ui/input";
import { Label } from "~/core/components/ui/label";
import { authClient } from "~/features/auth/client/auth-client";

type AuthMode = "login" | "signup";

function safeRedirect(value: string | undefined) {
  return value?.startsWith("/") && !value.startsWith("//") ? value : "/";
}

export function AuthForm({ mode, redirectTo }: { mode: AuthMode; redirectTo?: string }) {
  const [error, setError] = useState("");
  const isSignup = mode === "signup";
  const form = useForm({
    defaultValues: { email: "", name: "", password: "" },
    onSubmit: async ({ value }) => {
      setError("");
      const result = isSignup
        ? await authClient.signUp.email({
            email: value.email.trim(),
            name: value.name.trim(),
            password: value.password,
          })
        : await authClient.signIn.email({ email: value.email.trim(), password: value.password });

      if (result.error) {
        setError(result.error.message ?? "Authentication failed. Please try again.");
        return;
      }
      window.location.assign(isSignup ? "/onboarding" : safeRedirect(redirectTo));
    },
  });

  return (
    <main className="flex min-h-svh items-center justify-center bg-background px-5 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-lg bg-orange-500 text-xs font-semibold text-white">
            NI
          </span>
          <div>
            <p className="text-sm font-semibold">Nia</p>
            <p className="text-xs text-muted-foreground">Career application organizer</p>
          </div>
        </div>
        <div className="mb-7">
          <div className="mb-3 flex size-9 items-center justify-center rounded-lg bg-muted/60">
            <LockKeyhole className="size-4" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {isSignup ? "Create your account" : "Welcome back"}
          </h1>
          <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
            {isSignup
              ? "Your profiles, applications, and documents stay linked to your account."
              : "Sign in to access your private career data."}
          </p>
        </div>

        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
        >
          {isSignup && (
            <form.Field name="name">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor="auth-name">Name</Label>
                  <Input
                    autoComplete="name"
                    autoFocus
                    id="auth-name"
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder="Your name"
                    required
                    value={field.state.value}
                  />
                </div>
              )}
            </form.Field>
          )}
          <form.Field name="email">
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor="auth-email">Email</Label>
                <Input
                  autoComplete="email"
                  autoFocus={!isSignup}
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
              <div className="space-y-2">
                <Label htmlFor="auth-password">Password</Label>
                <Input
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  id="auth-password"
                  minLength={8}
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder="At least 8 characters"
                  required
                  type="password"
                  value={field.state.value}
                />
              </div>
            )}
          </form.Field>
          {error && (
            <p
              className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
              role="alert"
            >
              {error}
            </p>
          )}
          <form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting] as const}>
            {([canSubmit, isSubmitting]) => (
              <Button className="w-full" disabled={!canSubmit || isSubmitting} type="submit">
                {isSubmitting ? (
                  <>
                    <LoaderCircle className="animate-spin" />
                    Please wait…
                  </>
                ) : (
                  <>
                    {isSignup ? "Create account" : "Sign in"}
                    <ArrowRight />
                  </>
                )}
              </Button>
            )}
          </form.Subscribe>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          {isSignup ? "Already have an account?" : "New to Nia?"}{" "}
          <Link
            className="font-medium text-foreground underline-offset-4 hover:underline"
            search={{ redirect: redirectTo }}
            to={isSignup ? "/login" : "/signup"}
          >
            {isSignup ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </div>
    </main>
  );
}
