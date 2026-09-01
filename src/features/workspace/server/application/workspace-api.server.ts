import { createAccountService } from "./services/account.service.server";
import { createApplicationService } from "./services/application.service.server";
import { createCareerService } from "./services/career.service.server";
import { createDocumentService } from "./services/document.service.server";
import { createOpportunityService } from "./services/opportunity.service.server";
import { createOverviewService } from "./services/overview.service.server";
import { createProfileService } from "./services/profile.service.server";
import {
  type WorkspaceActor,
  createAppWorkspaceActor,
  createMcpWorkspaceActor,
} from "./workspace-actor.server";

export { createMcpWorkspaceActor };

export function createWorkspaceApi(actor: WorkspaceActor) {
  return {
    account: createAccountService(actor),
    applications: createApplicationService(actor),
    career: createCareerService(actor),
    documents: createDocumentService(actor),
    opportunities: createOpportunityService(actor),
    overview: createOverviewService(actor),
    profiles: createProfileService(actor),
  };
}

export async function createAppWorkspaceApi() {
  return createWorkspaceApi(await createAppWorkspaceActor());
}

export type WorkspaceApi = ReturnType<typeof createWorkspaceApi>;
