import { createAccountService } from "~/features/account/account.service.server";
import { createApplicationService } from "~/features/applications/application.service.server";
import { createCareerService } from "~/features/career/career.service.server";
import { createDashboardService } from "~/features/dashboard/dashboard.service.server";
import { createDocumentService } from "~/features/documents/document.service.server";
import { createOnboardingService } from "~/features/onboarding/onboarding.service.server";
import { createOpportunityService } from "~/features/opportunities/opportunity.service.server";
import { createProfileService } from "~/features/profile/profile.service.server";

import { type Actor, createAppActor } from "./actor.server";

export function createApi(actor: Actor) {
  return {
    account: createAccountService(actor),
    applications: createApplicationService(actor),
    career: createCareerService(actor),
    dashboard: createDashboardService(actor),
    documents: createDocumentService(actor),
    onboarding: createOnboardingService(actor),
    opportunities: createOpportunityService(actor),
    profiles: createProfileService(actor),
  };
}

export async function createAppApi() {
  return createApi(await createAppActor());
}

export type Api = ReturnType<typeof createApi>;
