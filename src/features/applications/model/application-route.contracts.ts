import { z } from "zod";

import type { ApplicationFilter } from "./application-view-model";

export const EMPTY_APPLICATION_SEARCH = {
  filters: [] as ApplicationFilter[],
  q: "",
  tab: "all" as const,
  view: "list" as const,
};

export const applicationDetailSearchSchema = z.object({
  tab: z.enum(["overview", "activity", "requirements"]).catch("overview").default("overview"),
});
