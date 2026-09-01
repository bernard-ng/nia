import type { z } from "zod";

import { type Actor, WRITE_PERMISSION, runAction } from "~/core/api/actor.server";

import { onboardingCareerSchema } from "./onboarding.contracts";
import { completeOnboardingRecord } from "./onboarding.repository.server";

export function createOnboardingService(actor: Actor) {
  return {
    complete: (input: z.input<typeof onboardingCareerSchema>) =>
      runAction(actor, WRITE_PERMISSION, () =>
        completeOnboardingRecord(onboardingCareerSchema.parse(input)),
      ),
  };
}
