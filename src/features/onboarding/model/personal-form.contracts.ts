import { z } from "zod";

import { accountSettingsSchema } from "~/features/account/account.contracts";

const optionalUrlSchema = z.union(
  [z.literal(""), z.url().max(500)],
  "Enter a full address, with https://.",
);

/** A resume needs a way to reach its owner, so the first step asks for more than the settings do. */
export const personalFormSchema = accountSettingsSchema.extend({
  email: z.email("Enter a valid email address.").max(320),
  github: optionalUrlSchema,
  linkedin: optionalUrlSchema,
  name: z.string().trim().min(2, "Enter your full name.").max(120),
  phoneNumber: z.string().trim().min(1, "Enter your phone number.").max(40),
  physicalAddress: z.string().trim().min(1, "Enter your address.").max(240),
});

export type PersonalFormValues = z.infer<typeof personalFormSchema>;

type SavedLink = { id: string; label: string; url: string };

export function findLink<Link extends Pick<SavedLink, "label">>(
  links: readonly Link[],
  label: string,
) {
  return links.find((link) => link.label.toLowerCase() === label.toLowerCase());
}
