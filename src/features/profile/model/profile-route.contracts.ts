import { z } from "zod";

export const profileSearchSchema = z.object({
  q: z.string().catch("").default(""),
  tab: z.enum(["all", "ready", "needs_work"]).catch("all").default("all"),
});
