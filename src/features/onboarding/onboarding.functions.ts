import { createServerFn } from "@tanstack/react-start";

import { createAppApi } from "~/core/api/api.server";

import { onboardingCareerSchema } from "./onboarding.contracts";

export const completeOnboardingCareer = createServerFn({ method: "POST" })
  .validator(onboardingCareerSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.onboarding.complete(data);
  });
