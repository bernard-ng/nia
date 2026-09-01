import type { z } from "zod";

import { renderProfileResume } from "~/features/profile/server/resume.server";
import {
  entityIdSchema,
  exportProfileResumeSchema,
  profileExperienceLinkSchema,
  profileInputSchema,
  profileItemLinkSchema,
  updateProfileSchema,
} from "~/features/workspace/domain/contracts";

import {
  createProfileRecord,
  deleteProfileRecord,
  updateProfileRecord,
} from "../../repositories/profile.repository.server";
import {
  deleteProfileExperience,
  deleteProfileItemRecord,
  linkProfileExperience,
  linkProfileItemRecord,
} from "../../repositories/profile-membership.repository.server";
import {
  readProfileForUser,
  readProfilesForUser,
} from "../../repositories/profile-read.repository.server";
import {
  WORKSPACE_READ_PERMISSION,
  WORKSPACE_WRITE_PERMISSION,
  type WorkspaceActor,
  runWorkspaceAction,
} from "../workspace-actor.server";

export function createProfileService(actor: WorkspaceActor) {
  return {
    attachExperience: (input: z.input<typeof profileExperienceLinkSchema>) =>
      runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () =>
        linkProfileExperience(profileExperienceLinkSchema.parse(input)),
      ),
    attachItem: (input: z.input<typeof profileItemLinkSchema>) =>
      runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () =>
        linkProfileItemRecord(profileItemLinkSchema.parse(input)),
      ),
    create: (input: z.input<typeof profileInputSchema>) =>
      runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () =>
        createProfileRecord(profileInputSchema.parse(input)),
      ),
    delete: (id: string) =>
      runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () =>
        deleteProfileRecord(entityIdSchema.parse(id)),
      ),
    detachExperience: (input: z.input<typeof profileExperienceLinkSchema>) =>
      runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () =>
        deleteProfileExperience(profileExperienceLinkSchema.parse(input)),
      ),
    detachItem: (input: z.input<typeof profileItemLinkSchema>) =>
      runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () =>
        deleteProfileItemRecord(profileItemLinkSchema.parse(input)),
      ),
    exportResume: (input: z.input<typeof exportProfileResumeSchema>) =>
      runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, async () => {
        const value = exportProfileResumeSchema.parse(input);
        const profile = await readProfileForUser(actor.userId, value.id);
        if (!profile) throw new Error("Profile not found");
        return renderProfileResume(profile, value.locale, value);
      }),
    get: (id: string) =>
      runWorkspaceAction(actor, WORKSPACE_READ_PERMISSION, () =>
        readProfileForUser(actor.userId, entityIdSchema.parse(id)),
      ),
    list: () =>
      runWorkspaceAction(actor, WORKSPACE_READ_PERMISSION, () => readProfilesForUser(actor.userId)),
    update: (input: z.input<typeof updateProfileSchema>) =>
      runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () =>
        updateProfileRecord(updateProfileSchema.parse(input)),
      ),
  };
}
