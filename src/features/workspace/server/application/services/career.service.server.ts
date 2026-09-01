import type { z } from "zod";

import {
  careerExperienceInputSchema,
  careerItemInputSchema,
  entityIdSchema,
  updateCareerExperienceSchema,
  updateCareerItemSchema,
} from "~/features/workspace/domain/contracts";

import {
  createCareerExperienceRecord,
  createCareerItemRecord,
  deleteCareerExperienceRecord,
  deleteCareerItemRecord,
  readCareerLibrary,
  updateCareerExperienceRecord,
  updateCareerItemRecord,
} from "../../repositories/career.repository.server";
import {
  WORKSPACE_READ_PERMISSION,
  WORKSPACE_WRITE_PERMISSION,
  type WorkspaceActor,
  runWorkspaceAction,
} from "../workspace-actor.server";

export function createCareerService(actor: WorkspaceActor) {
  return {
    experiences: {
      create: (input: z.input<typeof careerExperienceInputSchema>) =>
        runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () =>
          createCareerExperienceRecord(careerExperienceInputSchema.parse(input)),
        ),
      delete: (id: string) =>
        runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () =>
          deleteCareerExperienceRecord(entityIdSchema.parse(id)),
        ),
      update: (input: z.input<typeof updateCareerExperienceSchema>) =>
        runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () => {
          const value = updateCareerExperienceSchema.parse(input);
          return updateCareerExperienceRecord({ id: value.id, ...value.value });
        }),
    },
    items: {
      create: (input: z.input<typeof careerItemInputSchema>) =>
        runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () =>
          createCareerItemRecord(careerItemInputSchema.parse(input)),
        ),
      delete: (id: string) =>
        runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () =>
          deleteCareerItemRecord(entityIdSchema.parse(id)),
        ),
      update: (input: z.input<typeof updateCareerItemSchema>) =>
        runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () => {
          const value = updateCareerItemSchema.parse(input);
          return updateCareerItemRecord({ id: value.id, ...value.value });
        }),
    },
    list: () => runWorkspaceAction(actor, WORKSPACE_READ_PERMISSION, () => readCareerLibrary()),
  };
}
