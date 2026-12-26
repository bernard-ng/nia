import { Outlet, useRouteContext } from "@tanstack/react-router";

import { AppLayout } from "../components/app-layout";

/** Sign-in and onboarding fill the window. Every other page is in the frame of the application. */
export function RootComponent() {
  const isFramed = useRouteContext({
    from: "__root__",
    select: (context) => Boolean(context.session) && !context.isOnboardingPage,
  });

  if (!isFramed) {
    return <Outlet />;
  }

  return (
    <AppLayout>
      <Outlet />
    </AppLayout>
  );
}
