import { createRouter } from "@tanstack/react-router";

import { DefaultCatchBoundary } from "~/core/components/DefaultCatchBoundary";
import { NotFound } from "~/core/components/NotFound";

import { routeTree } from "./routeTree.gen";

export function getRouter() {
  const router = createRouter({
    defaultErrorComponent: DefaultCatchBoundary,
    defaultNotFoundComponent: () => <NotFound />,
    defaultPreload: "intent",
    routeTree,
    scrollRestoration: true,
  });

  return router;
}
