import { z } from "zod";

import { entityIdSchema } from "~/core/api/contracts";

export const accountSettingsSchema = z.object({
  email: z.email("Enter a valid email address.").max(320),
  name: z.string().trim().min(2, "Enter your full name.").max(120),
  phoneNumber: z.string().trim().max(40),
  physicalAddress: z.string().trim().max(240),
});

export const accountContactSchema = accountSettingsSchema.omit({ email: true });

export const accountLinkSchema = z.object({
  id: entityIdSchema,
  label: z.string(),
  url: z.url(),
});

export const createAccountLinkSchema = z.object({
  label: z.string().trim().min(2, "Use at least 2 characters.").max(40),
  url: z.url("Enter a full address, with https://.").max(500),
});

export const updateAccountLinkSchema = createAccountLinkSchema.extend({ id: entityIdSchema });

export const saveAccountLinkSchema = createAccountLinkSchema.extend({
  id: entityIdSchema.optional(),
});
