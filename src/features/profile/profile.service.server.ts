import type { z } from "zod";

import { type Actor, READ_PERMISSION, WRITE_PERMISSION, runAction } from "~/core/api/actor.server";
import { entityIdSchema } from "~/core/api/contracts";
import { renderProfileResume } from "~/features/profile/server/resume.server";

import {
  exportProfileResumeSchema,
  profileExperienceLinkSchema,
  profileInputSchema,
  profileItemLinkSchema,
  updateProfileSchema,
} from "./profile.contracts";
import {
  createProfileRecord,
  deleteProfileRecord,
  updateProfileRecord,
} from "./profile.repository.server";
import {
  type ProfileArchive,
  exportProfileArchiveSchema,
  profileArchiveSchema,
} from "./profile-archive.contracts";
import {
  importProfileArchiveForUser,
  readProfileArchiveForUser,
} from "./profile-archive.repository.server";
import {
  deleteProfileExperience,
  deleteProfileItemRecord,
  linkProfileExperience,
  linkProfileItemRecord,
} from "./profile-membership.repository.server";
import { readProfileForUser, readProfilesForUser } from "./profile-read.repository.server";

export function createProfileService(actor: Actor) {
  return {
    attachExperience: (input: z.input<typeof profileExperienceLinkSchema>) =>
      runAction(actor, WRITE_PERMISSION, () =>
        linkProfileExperience(profileExperienceLinkSchema.parse(input)),
      ),
    attachItem: (input: z.input<typeof profileItemLinkSchema>) =>
      runAction(actor, WRITE_PERMISSION, () =>
        linkProfileItemRecord(profileItemLinkSchema.parse(input)),
      ),
    create: (input: z.input<typeof profileInputSchema>) =>
      runAction(actor, WRITE_PERMISSION, () =>
        createProfileRecord(profileInputSchema.parse(input)),
      ),
    delete: (id: string) =>
      runAction(actor, WRITE_PERMISSION, () => deleteProfileRecord(entityIdSchema.parse(id))),
    detachExperience: (input: z.input<typeof profileExperienceLinkSchema>) =>
      runAction(actor, WRITE_PERMISSION, () =>
        deleteProfileExperience(profileExperienceLinkSchema.parse(input)),
      ),
    detachItem: (input: z.input<typeof profileItemLinkSchema>) =>
      runAction(actor, WRITE_PERMISSION, () =>
        deleteProfileItemRecord(profileItemLinkSchema.parse(input)),
      ),
    exportArchive: (input: z.input<typeof exportProfileArchiveSchema>) =>
      runAction(actor, READ_PERMISSION, () =>
        readProfileArchiveForUser(actor.userId, exportProfileArchiveSchema.parse(input).profileId),
      ),
    exportResume: (input: z.input<typeof exportProfileResumeSchema>) =>
      runAction(actor, WRITE_PERMISSION, async () => {
        const value = exportProfileResumeSchema.parse(input);
        const profile = await readProfileForUser(actor.userId, value.id);
        if (!profile) throw new Error("Profile not found");
        return renderProfileResume(profile, value.locale, value);
      }),
    get: (id: string) =>
      runAction(actor, READ_PERMISSION, () =>
        readProfileForUser(actor.userId, entityIdSchema.parse(id)),
      ),
    importArchive: (input: z.input<typeof profileArchiveSchema>) =>
      runAction(actor, WRITE_PERMISSION, async () => {
        const archive: ProfileArchive = profileArchiveSchema.parse(input);
        // Somebody who imports from the application is past the onboarding.
        const user = { ...archive.user, onboardingCompleted: undefined };
        await importProfileArchiveForUser(actor.userId, { ...archive, user });
      }),
    list: () => runAction(actor, READ_PERMISSION, () => readProfilesForUser(actor.userId)),
    update: (input: z.input<typeof updateProfileSchema>) =>
      runAction(actor, WRITE_PERMISSION, () =>
        updateProfileRecord(updateProfileSchema.parse(input)),
      ),
  };
}
