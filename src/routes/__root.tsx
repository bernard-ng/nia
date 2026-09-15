/// <reference types="vite/client" />
import { HeadContent, Outlet, Scripts, createRootRoute, redirect } from "@tanstack/react-router";
import type { ReactNode } from "react";

import appCss from "~/app.css?url";
import iconPrimaryUrl from "~/assets/icon-primary.svg";
import { DefaultCatchBoundary } from "~/core/components/DefaultCatchBoundary";
import { AppShell } from "~/core/components/layout/app-shell";
import { NotFound } from "~/core/components/NotFound";
import { TanStackQueryProvider } from "~/core/integrations/tanstack-query-provider";
import { getOnboardingStatus, getSession } from "~/features/auth/server/auth.functions";
import { seo } from "~/seo";

export const Route = createRootRoute({
  beforeLoad: async ({ location }) => {
    const session = await getSession();
    const isAuthPage = ["/forgot-password", "/login", "/reset-password"].includes(
      location.pathname,
    );
    const isAuthApi = location.pathname.startsWith("/api/auth/");
    const isOnboardingPage = location.pathname === "/onboarding";

    if (!session && !isAuthPage && !isAuthApi) {
      throw redirect({ to: "/login", search: { redirect: location.href } });
    }

    if (session && !isAuthApi) {
      const onboarding = await getOnboardingStatus();
      if (!onboarding.completed && !isOnboardingPage) throw redirect({ to: "/onboarding" });
      if (onboarding.completed && isOnboardingPage) throw redirect({ to: "/" });
      if (isAuthPage) throw redirect({ to: onboarding.completed ? "/" : "/onboarding" });
    }

    return { isOnboardingPage, session };
  },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#ffffff" },
      ...seo({
        title: "Nia",
        description:
          "Organize your career profiles, documents, opportunities, and applications in one place.",
      }),
    ],
    links: [
      { rel: "icon", href: iconPrimaryUrl, type: "image/svg+xml" },
      { rel: "stylesheet", href: appCss },
    ],
  }),
  component: RootComponent,
  errorComponent: DefaultCatchBoundary,
  notFoundComponent: () => <NotFound />,
  shellComponent: RootDocument,
});

function RootComponent() {
  const { isOnboardingPage, session } = Route.useRouteContext();
  return (
    <TanStackQueryProvider>
      {session && !isOnboardingPage ? (
        <AppShell>
          <Outlet />
        </AppShell>
      ) : (
        <Outlet />
      )}
    </TanStackQueryProvider>
  );
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
