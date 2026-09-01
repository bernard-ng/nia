import { createServerFn } from "@tanstack/react-start";

import { createAppWorkspaceApi } from "../application/workspace-api.server";

export const getDashboard = createServerFn({ method: "GET" }).handler(async () => {
  const api = await createAppWorkspaceApi();
  return api.overview.get();
});

export const getRecentActivity = createServerFn({ method: "GET" }).handler(async () => {
  const api = await createAppWorkspaceApi();
  return api.overview.listRecentActivity();
});
