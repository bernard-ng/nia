/// <reference types="vite/client" />
import { createRootRoute, redirect } from "@tanstack/react-router";

import { RootComponent } from "~/app/routes/root-component";
import { RootDocument } from "~/app/routes/root-document";
import { RootNotFound } from "~/app/routes/root-not-found";
import { RouteError } from "~/app/routes/route-error";
import iconPrimaryUrl from "~/assets/icon-primary.svg";
import appCss from "~/core/ui/styles/globals.css?url";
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
  errorComponent: RouteError,
  notFoundComponent: RootNotFound,
  shellComponent: RootDocument,
});
