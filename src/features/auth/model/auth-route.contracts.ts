import { z } from "zod";

export const authSearchSchema = z.object({ redirect: z.string().optional() });

export const resetPasswordSearchSchema = z.object({
  error: z.string().optional(),
  token: z.string().optional(),
});
