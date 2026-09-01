import type { z } from "zod";

import { type Actor, READ_PERMISSION, WRITE_PERMISSION, runAction } from "~/core/api/actor.server";
import { entityIdSchema } from "~/core/api/contracts";

import {
  careerExperienceInputSchema,
  careerItemInputSchema,
  updateCareerExperienceSchema,
  updateCareerItemSchema,
} from "./career.contracts";
import {
  createCareerExperienceRecord,
  createCareerItemRecord,
  deleteCareerExperienceRecord,
  deleteCareerItemRecord,
  readCareerLibrary,
  updateCareerExperienceRecord,
  updateCareerItemRecord,
} from "./career.repository.server";

export function createCareerService(actor: Actor) {
  return {
    experiences: {
      create: (input: z.input<typeof careerExperienceInputSchema>) =>
        runAction(actor, WRITE_PERMISSION, () =>
          createCareerExperienceRecord(careerExperienceInputSchema.parse(input)),
        ),
      delete: (id: string) =>
        runAction(actor, WRITE_PERMISSION, () =>
          deleteCareerExperienceRecord(entityIdSchema.parse(id)),
        ),
      update: (input: z.input<typeof updateCareerExperienceSchema>) =>
        runAction(actor, WRITE_PERMISSION, () => {
          const value = updateCareerExperienceSchema.parse(input);
          return updateCareerExperienceRecord({ id: value.id, ...value.value });
        }),
    },
    items: {
      create: (input: z.input<typeof careerItemInputSchema>) =>
        runAction(actor, WRITE_PERMISSION, () =>
          createCareerItemRecord(careerItemInputSchema.parse(input)),
        ),
      delete: (id: string) =>
        runAction(actor, WRITE_PERMISSION, () => deleteCareerItemRecord(entityIdSchema.parse(id))),
      update: (input: z.input<typeof updateCareerItemSchema>) =>
        runAction(actor, WRITE_PERMISSION, () => {
          const value = updateCareerItemSchema.parse(input);
          return updateCareerItemRecord({ id: value.id, ...value.value });
        }),
    },
    list: () => runAction(actor, READ_PERMISSION, () => readCareerLibrary()),
  };
}
