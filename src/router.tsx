import { createRouter } from "@tanstack/react-router";

import { RootNotFound } from "~/app/routes/root-not-found";
import { RouteError } from "~/app/routes/route-error";

import { routeTree } from "./routeTree.gen";

export function getRouter() {
  return createRouter({
    defaultErrorComponent: RouteError,
    defaultNotFoundComponent: RootNotFound,
    defaultPreload: "intent",
    routeTree,
    scrollRestoration: true,
  });
}
