import { createServerFn } from "@tanstack/react-start";

import { createAppApi } from "~/core/api/api.server";

export const getDashboard = createServerFn({ method: "GET" }).handler(async () => {
  const api = await createAppApi();
  return api.dashboard.get();
});

export const getRecentActivity = createServerFn({ method: "GET" }).handler(async () => {
  const api = await createAppApi();
  return api.dashboard.listRecentActivity();
});
