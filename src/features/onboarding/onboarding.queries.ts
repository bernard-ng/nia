import { mutationOptions } from "@tanstack/react-query";

import {
  getAccountLinks,
  saveAccountLink,
  updateAccountSettings,
} from "~/features/account/account.functions";

import { type PersonalFormValues, findLink } from "./model/personal-form.contracts";
import { completeOnboardingCareer } from "./onboarding.functions";

/** The forms of the two steps show their error themselves. */
export function savePersonalInformationMutation() {
  return mutationOptions({
    mutationFn: async ({ github, linkedin, ...account }: PersonalFormValues) => {
      await updateAccountSettings({ data: account });
      // Read again on each try, so that a second one changes the links of the first.
      const savedLinks = await getAccountLinks();

      for (const { label, url } of [
        { label: "LinkedIn", url: linkedin },
        { label: "GitHub", url: github },
      ]) {
        if (url) {
          await saveAccountLink({ data: { id: findLink(savedLinks, label)?.id, label, url } });
        }
      }
    },
  });
}

export function completeOnboardingMutation() {
  return mutationOptions({
    mutationFn: (data: Parameters<typeof completeOnboardingCareer>[0]["data"]) =>
      completeOnboardingCareer({ data }),
  });
}
