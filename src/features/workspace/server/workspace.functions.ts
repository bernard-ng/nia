import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import {
  APPLICATION_TABS,
  APPLICATION_VIEWS,
} from "~/features/applications/model/application-view-model";
import { renderProfileResume } from "~/features/profile/server/resume.server";

import {
  appendApplicationFromOpportunity,
  appendDocument,
  appendOpportunity,
  closeExpiredOpportunities,
  completeOnboardingCareerRecord,
  createCareerExperienceRecord,
  createCareerItemRecord,
  createProfileExperience,
  createProfileItemRecord,
  createProfileRecord,
  createRequirementRecord,
  deleteAccountLinkRecord,
  deleteApplicationRecord,
  deleteCareerExperienceRecord,
  deleteCareerItemRecord,
  deleteDocumentRecord,
  deleteOpportunityRecord,
  deleteProfileExperience,
  deleteProfileItemRecord,
  deleteProfileRecord,
  deleteRequirementRecord,
  linkProfileExperience,
  linkProfileItemRecord,
  readAccountLinks,
  readAccountSettings,
  readActivity,
  readApplicationDetail,
  readApplications,
  readCareerLibrary,
  readDocumentFile,
  readDocuments,
  readOpenOpportunities,
  readOpportunities,
  readProfile,
  readProfiles,
  readWorkspaceUser,
  saveAccountLinkRecord,
  setApplicationStatusRecord,
  setRequirementCompletedRecord,
  updateAccountSettingsRecord,
  updateApplicationRecord,
  updateCareerExperienceRecord,
  updateCareerItemRecord,
  updateDocumentRecord,
  updateOpportunityRecord,
  updateOpportunityStatus,
  updateProfileRecord,
} from "./workspace.repository.server";

const applicationFilterSchema = z.discriminatedUnion("type", [
  z.object({
    columnId: z.enum(["status", "priority", "type", "organization", "locale"]),
    operator: z.enum(["is", "is not", "is any of", "is none of"]),
    type: z.literal("option"),
    values: z.array(z.string().trim().min(1).max(120)).max(32),
  }),
  z.object({
    columnId: z.literal("deadline"),
    operator: z.enum([
      "is",
      "is not",
      "is before",
      "is on or after",
      "is after",
      "is on or before",
      "is between",
      "is not between",
    ]),
    type: z.literal("date"),
    values: z.array(z.iso.date()).min(1).max(2),
  }),
  z.object({
    columnId: z.literal("completion"),
    operator: z.enum([
      "is",
      "is not",
      "is less than",
      "is greater than or equal to",
      "is greater than",
      "is less than or equal to",
      "is between",
      "is not between",
    ]),
    type: z.literal("number"),
    values: z.array(z.number().finite().min(0).max(100)).min(1).max(2),
  }),
  z.object({
    columnId: z.literal("nextAction"),
    operator: z.enum(["contains", "does not contain"]),
    type: z.literal("text"),
    values: z.array(z.string().trim().min(1).max(120)).length(1),
  }),
]);

export const applicationFiltersSchema = z.object({
  filters: z.array(applicationFilterSchema).max(12).catch([]).default([]),
  q: z.string().trim().max(80).catch("").default(""),
  tab: z.enum(APPLICATION_TABS).catch("all").default("all"),
  view: z.enum(APPLICATION_VIEWS).catch("list").default("list"),
});

export const getDashboard = createServerFn({ method: "GET" }).handler(async () => {
  const [applications, user] = await Promise.all([readApplications(), readWorkspaceUser()]);
  const active = applications.filter(
    (application) => !["accepted", "rejected", "withdrawn"].includes(application.status),
  );
  const today = new Date().toISOString().slice(0, 10);
  const twoWeeks = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const deadlines = active.filter(
    (application) =>
      application.deadline && application.deadline >= today && application.deadline <= twoWeeks,
  );
  return {
    applications: active.slice(0, 4),
    deadlines,
    metrics: {
      active: active.length,
      needsAction: active.filter(
        (application) => application.completedRequirements < application.requirementCount,
      ).length,
      upcoming: deadlines.length,
      waiting: active.filter((application) =>
        ["submitted", "under_review"].includes(application.status),
      ).length,
    },
    user: {
      initials: user.name
        .split(/\s+/)
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase(),
      name: user.name,
    },
  };
});

export const getRecentActivity = createServerFn({ method: "GET" }).handler(async () => {
  return await readActivity();
});

export const listApplications = createServerFn({ method: "GET" })
  .validator(applicationFiltersSchema)
  .handler(async () => await readApplications());

export const getApplication = createServerFn({ method: "GET" })
  .validator(z.object({ id: z.string().min(1).max(80) }))
  .handler(async ({ data }) => await readApplicationDetail(data.id));

export const getOpportunities = createServerFn({ method: "GET" }).handler(
  async () => await readOpportunities(),
);
export const getOpportunity = createServerFn({ method: "GET" })
  .validator(z.object({ id: z.string().min(1).max(120) }))
  .handler(async ({ data }) => {
    const opportunity = (await readOpportunities()).find((item) => item.id === data.id);
    if (!opportunity) return null;
    const application =
      (await readApplications()).find((item) => item.opportunityId === opportunity.id) ?? null;
    return { application, opportunity };
  });
export const getOpenOpportunities = createServerFn({ method: "GET" }).handler(
  async () => await readOpenOpportunities(),
);
export const createOpportunity = createServerFn({ method: "POST" })
  .validator(
    z.object({
      deadline: z.iso.date(),
      description: z.string().trim().min(2).max(10_000),
      location: z.string().trim().min(2).max(120),
      organization: z.string().trim().min(2).max(120),
      sourceLocale: z.enum(["en", "fr"]),
      title: z.string().trim().min(2).max(120),
      type: z.enum([
        "job",
        "university",
        "scholarship",
        "fellowship",
        "grant",
        "conference",
        "programme",
      ]),
    }),
  )
  .handler(async ({ data }) => await appendOpportunity({ ...data, status: "open" }));
export const setOpportunityStatus = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().min(1).max(120), status: z.enum(["open", "closed"]) }))
  .handler(async ({ data }) => await updateOpportunityStatus(data));
export const updateOpportunity = createServerFn({ method: "POST" })
  .validator(
    z.object({
      deadline: z.iso.date(),
      description: z.string().trim().min(2).max(10_000),
      id: z.uuid(),
      location: z.string().trim().min(2).max(120),
      organization: z.string().trim().min(2).max(120),
      sourceLocale: z.enum(["en", "fr"]),
      status: z.enum(["open", "closed"]),
      title: z.string().trim().min(2).max(120),
      type: z.enum([
        "job",
        "university",
        "scholarship",
        "fellowship",
        "grant",
        "conference",
        "programme",
      ]),
    }),
  )
  .handler(async ({ data }) => await updateOpportunityRecord(data));
export const deleteOpportunity = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.uuid() }))
  .handler(async ({ data }) => await deleteOpportunityRecord(data.id));
export const createApplication = createServerFn({ method: "POST" })
  .validator(
    z.object({
      locale: z.enum(["en", "fr"]),
      opportunityId: z.string().min(1).max(120),
      priority: z.enum(["low", "medium", "high", "urgent"]),
      profileId: z.uuid(),
    }),
  )
  .handler(async ({ data }) => await appendApplicationFromOpportunity(data));
export const updateApplication = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.uuid(),
      locale: z.enum(["en", "fr"]),
      nextAction: z.string().trim().max(240),
      notes: z.string().trim().max(10_000),
      priority: z.enum(["low", "medium", "high", "urgent"]),
      profileId: z.uuid(),
      status: z.enum([
        "preparing",
        "submitted",
        "under_review",
        "interview",
        "offer",
        "rejected",
        "withdrawn",
        "accepted",
      ]),
    }),
  )
  .handler(async ({ data }) => await updateApplicationRecord(data));
export const setApplicationStatus = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.uuid(),
      status: z.enum([
        "preparing",
        "submitted",
        "under_review",
        "interview",
        "offer",
        "rejected",
        "withdrawn",
        "accepted",
      ]),
    }),
  )
  .handler(async ({ data }) => await setApplicationStatusRecord(data));
export const deleteApplication = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.uuid() }))
  .handler(async ({ data }) => await deleteApplicationRecord(data.id));
export const setRequirementCompleted = createServerFn({ method: "POST" })
  .validator(z.object({ applicationId: z.uuid(), completed: z.boolean(), requirementId: z.uuid() }))
  .handler(async ({ data }) => await setRequirementCompletedRecord(data));
export const createRequirement = createServerFn({ method: "POST" })
  .validator(
    z.object({
      applicationId: z.uuid(),
      description: z.string().trim().max(500),
      title: z.string().trim().min(1).max(160),
    }),
  )
  .handler(async ({ data }) => await createRequirementRecord(data));
export const deleteRequirement = createServerFn({ method: "POST" })
  .validator(z.object({ applicationId: z.uuid(), requirementId: z.uuid() }))
  .handler(async ({ data }) => await deleteRequirementRecord(data));
export const syncExpiredOpportunities = createServerFn({ method: "POST" }).handler(async () => ({
  closed: await closeExpiredOpportunities(),
  synchronizedAt: new Date().toISOString(),
}));
export const getDocuments = createServerFn({ method: "GET" }).handler(
  async () => await readDocuments(),
);
export const getDocumentFile = createServerFn({ method: "GET" })
  .validator(z.object({ category: z.enum(["Evidence", "Artifact"]), id: z.uuid() }))
  .handler(async ({ data }) => await readDocumentFile(data));
export const uploadDocument = createServerFn({ method: "POST" })
  .validator(
    z.object({
      base64: z.string().min(1).max(7_100_000),
      byteSize: z
        .number()
        .int()
        .positive()
        .max(5 * 1024 * 1024),
      category: z.enum(["Evidence", "Artifact"]),
      certified: z.boolean(),
      contentType: z.enum([
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "image/png",
        "image/jpeg",
      ]),
      fileName: z.string().trim().min(1).max(240),
      language: z.enum(["EN", "FR"]),
      name: z.string().trim().min(2).max(120),
      rendition: z.enum(["Original", "Certified translation", "Resume", "Motivation letter"]),
    }),
  )
  .handler(async ({ data }) => await appendDocument(data));
export const updateDocument = createServerFn({ method: "POST" })
  .validator(
    z.object({
      category: z.enum(["Evidence", "Artifact"]),
      certified: z.boolean(),
      id: z.uuid(),
      language: z.enum(["EN", "FR"]),
      name: z.string().trim().min(2).max(120),
      rendition: z.enum(["Original", "Certified translation", "Resume", "Motivation letter"]),
    }),
  )
  .handler(async ({ data }) => await updateDocumentRecord(data));
export const deleteDocument = createServerFn({ method: "POST" })
  .validator(z.object({ category: z.enum(["Evidence", "Artifact"]), id: z.uuid() }))
  .handler(async ({ data }) => await deleteDocumentRecord(data));

const profileInputSchema = z
  .object({
    enHeadline: z.string().trim().max(160),
    enName: z.string().trim().max(120),
    enSummary: z.string().trim().max(4_000),
    frHeadline: z.string().trim().max(160),
    frName: z.string().trim().max(120),
    frSummary: z.string().trim().max(4_000),
    primaryLocale: z.enum(["en", "fr"]),
    selectedLinkIds: z.array(z.uuid()).max(12),
  })
  .superRefine((value, context) => {
    const name = value.primaryLocale === "en" ? value.enName : value.frName;
    const headline = value.primaryLocale === "en" ? value.enHeadline : value.frHeadline;
    if (name.length < 2)
      context.addIssue({
        code: "custom",
        message: "The primary language needs a profile name.",
        path: [value.primaryLocale === "en" ? "enName" : "frName"],
      });
    if (headline.length < 2)
      context.addIssue({
        code: "custom",
        message: "The primary language needs a professional headline.",
        path: [value.primaryLocale === "en" ? "enHeadline" : "frHeadline"],
      });
  });
export const getProfiles = createServerFn({ method: "GET" }).handler(
  async () => await readProfiles(),
);
export const getProfile = createServerFn({ method: "GET" })
  .validator(z.object({ id: z.uuid() }))
  .handler(async ({ data }) => await readProfile(data.id));
export const createProfile = createServerFn({ method: "POST" })
  .validator(profileInputSchema)
  .handler(async ({ data }) => await createProfileRecord(data));
export const updateProfile = createServerFn({ method: "POST" })
  .validator(profileInputSchema.safeExtend({ id: z.uuid() }))
  .handler(async ({ data }) => await updateProfileRecord(data));
export const deleteProfile = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.uuid() }))
  .handler(async ({ data }) => await deleteProfileRecord(data.id));

const accountSettingsSchema = z.object({
  email: z.email().max(320),
  name: z.string().trim().min(2).max(120),
  phoneNumber: z.string().trim().max(40),
  physicalAddress: z.string().trim().max(240),
});

export const getAccountSettings = createServerFn({ method: "GET" }).handler(
  async () => await readAccountSettings(),
);

export const updateAccountSettings = createServerFn({ method: "POST" })
  .validator(accountSettingsSchema)
  .handler(async ({ data }) => await updateAccountSettingsRecord(data));

export const getAccountLinks = createServerFn({ method: "GET" }).handler(
  async () => await readAccountLinks(),
);

export const saveAccountLink = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.uuid().optional(),
      label: z.string().trim().min(2).max(40),
      url: z.url().max(500),
    }),
  )
  .handler(async ({ data }) => await saveAccountLinkRecord(data));

export const deleteAccountLink = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.uuid() }))
  .handler(async ({ data }) => await deleteAccountLinkRecord(data.id));

const optionalDateSchema = z.union([z.iso.date(), z.null()]);
const onboardingCareerSchema = z
  .object({
    education: z
      .object({
        enDegree: z.string().trim().max(160),
        enDescription: z.string().trim().max(2_000),
        endDate: optionalDateSchema,
        enField: z.string().trim().max(160),
        frDegree: z.string().trim().max(160),
        frDescription: z.string().trim().max(2_000),
        frField: z.string().trim().max(160),
        grade: z.string().trim().max(80),
        school: z.string().trim().min(2).max(200),
        startDate: optionalDateSchema,
      })
      .nullable(),
    experience: z
      .object({
        current: z.boolean(),
        employmentType: z.string().trim().max(80),
        endDate: optionalDateSchema,
        enSummary: z.string().trim().max(2_000),
        enTitle: z.string().trim().min(2).max(160),
        frSummary: z.string().trim().max(2_000),
        frTitle: z.string().trim().max(160),
        location: z.string().trim().max(200),
        locationType: z.string().trim().max(80),
        organization: z.string().trim().min(2).max(200),
        skills: z.string().trim().max(1_000),
        startDate: optionalDateSchema,
      })
      .nullable(),
    skills: z.string().trim().max(2_000),
  })
  .superRefine((value, context) => {
    if (!value.education && !value.experience && !value.skills) {
      context.addIssue({
        code: "custom",
        message: "Add an experience, education, or at least one skill to continue.",
        path: ["skills"],
      });
    }
  });

export const completeOnboardingCareer = createServerFn({ method: "POST" })
  .validator(onboardingCareerSchema)
  .handler(async ({ data }) => await completeOnboardingCareerRecord(data));

export const getCareerLibrary = createServerFn({ method: "GET" }).handler(
  async () => await readCareerLibrary(),
);

export const PROFILE_ITEM_KINDS = [
  "education",
  "skill",
  "certification",
  "project",
  "course",
  "volunteer",
  "publication",
  "patent",
  "honor_award",
  "test_score",
  "language",
  "organization",
  "service",
  "career_break",
  "cause",
] as const;

const careerItemInputSchema = z
  .object({
    associatedWith: z.string().trim().max(160),
    cause: z.string().trim().max(160),
    contributors: z.string().trim().max(2_000),
    credentialId: z.string().trim().max(120),
    current: z.boolean(),
    enDescription: z.string().trim().max(4_000),
    enDetails: z.string().trim().max(2_000),
    endDate: z.iso.date().nullable(),
    enSubtitle: z.string().trim().max(240),
    enTitle: z.string().trim().max(240),
    frDescription: z.string().trim().max(4_000),
    frDetails: z.string().trim().max(2_000),
    frSubtitle: z.string().trim().max(240),
    frTitle: z.string().trim().max(240),
    kind: z.enum(PROFILE_ITEM_KINDS),
    mediaUrls: z.string().trim().max(4_000),
    organization: z.string().trim().max(240),
    proficiency: z.string().trim().max(120),
    score: z.string().trim().max(120),
    skills: z.string().trim().max(2_000),
    startDate: z.iso.date().nullable(),
    url: z.union([z.literal(""), z.url().max(500)]),
  })
  .superRefine((value, context) => {
    if (value.enTitle.length < 1 && value.frTitle.length < 1)
      context.addIssue({
        code: "custom",
        message: "Add a title in at least one language.",
        path: ["enTitle"],
      });
  });

const careerExperienceInputSchema = z
  .object({
    current: z.boolean(),
    employmentType: z.string().trim().max(80),
    endDate: z.iso.date().nullable(),
    enSummary: z.string().trim().max(2_000),
    enTitle: z.string().trim().max(160),
    frSummary: z.string().trim().max(2_000),
    frTitle: z.string().trim().max(160),
    location: z.string().trim().max(160),
    locationType: z.string().trim().max(80),
    organization: z.string().trim().min(2).max(160),
    skills: z.string().trim().max(2_000),
    startDate: z.iso.date(),
  })
  .superRefine((value, context) => {
    if (!value.enTitle && !value.frTitle)
      context.addIssue({
        code: "custom",
        message: "Add a title in at least one language.",
        path: ["enTitle"],
      });
  });

export const createCareerItem = createServerFn({ method: "POST" })
  .validator(careerItemInputSchema)
  .handler(async ({ data }) => await createCareerItemRecord(data));

export const createCareerExperience = createServerFn({ method: "POST" })
  .validator(careerExperienceInputSchema)
  .handler(async ({ data }) => await createCareerExperienceRecord(data));

export const updateCareerItem = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.uuid(), value: careerItemInputSchema }))
  .handler(async ({ data }) => await updateCareerItemRecord({ id: data.id, ...data.value }));

export const updateCareerExperience = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.uuid(), value: careerExperienceInputSchema }))
  .handler(async ({ data }) => updateCareerExperienceRecord({ id: data.id, ...data.value }));

export const deleteCareerItem = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.uuid() }))
  .handler(async ({ data }) => await deleteCareerItemRecord(data.id));

export const deleteCareerExperience = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.uuid() }))
  .handler(async ({ data }) => await deleteCareerExperienceRecord(data.id));

export const addProfileItem = createServerFn({ method: "POST" })
  .validator(
    z
      .object({
        associatedWith: z.string().trim().max(160),
        cause: z.string().trim().max(160),
        contributors: z.string().trim().max(2_000),
        credentialId: z.string().trim().max(120),
        current: z.boolean(),
        enDescription: z.string().trim().max(4_000),
        enDetails: z.string().trim().max(2_000),
        endDate: z.iso.date().nullable(),
        enSubtitle: z.string().trim().max(240),
        enTitle: z.string().trim().max(240),
        frDescription: z.string().trim().max(4_000),
        frDetails: z.string().trim().max(2_000),
        frSubtitle: z.string().trim().max(240),
        frTitle: z.string().trim().max(240),
        kind: z.enum(PROFILE_ITEM_KINDS),
        mediaUrls: z.string().trim().max(4_000),
        organization: z.string().trim().max(240),
        proficiency: z.string().trim().max(120),
        profileId: z.uuid(),
        score: z.string().trim().max(120),
        skills: z.string().trim().max(2_000),
        startDate: z.iso.date().nullable(),
        url: z.union([z.literal(""), z.url().max(500)]),
      })
      .superRefine((value, context) => {
        if (value.enTitle.length < 1 && value.frTitle.length < 1)
          context.addIssue({
            code: "custom",
            message: "Add a title in at least one language.",
            path: ["enTitle"],
          });
      }),
  )
  .handler(async ({ data }) => await createProfileItemRecord(data));

export const removeProfileItem = createServerFn({ method: "POST" })
  .validator(z.object({ itemId: z.uuid(), profileId: z.uuid() }))
  .handler(async ({ data }) => await deleteProfileItemRecord(data));

export const reuseProfileItem = createServerFn({ method: "POST" })
  .validator(z.object({ itemId: z.uuid(), profileId: z.uuid() }))
  .handler(async ({ data }) => await linkProfileItemRecord(data));

export const addProfileExperience = createServerFn({ method: "POST" })
  .validator(
    z.object({
      current: z.boolean(),
      employmentType: z.string().trim().max(80),
      endDate: z.iso.date().nullable(),
      enSummary: z.string().trim().max(2_000),
      enTitle: z.string().trim().max(160),
      frSummary: z.string().trim().max(2_000),
      frTitle: z.string().trim().max(160),
      location: z.string().trim().max(160),
      locationType: z.string().trim().max(80),
      organization: z.string().trim().min(2).max(160),
      profileId: z.uuid(),
      skills: z.string().trim().max(2_000),
      startDate: z.iso.date(),
    }),
  )
  .handler(async ({ data }) => {
    if (!data.enTitle && !data.frTitle) throw new Error("Add a title in at least one language");
    return await createProfileExperience(data);
  });
export const removeProfileExperience = createServerFn({ method: "POST" })
  .validator(z.object({ experienceId: z.uuid(), profileId: z.uuid() }))
  .handler(async ({ data }) => await deleteProfileExperience(data));

export const reuseProfileExperience = createServerFn({ method: "POST" })
  .validator(z.object({ experienceId: z.uuid(), profileId: z.uuid() }))
  .handler(async ({ data }) => await linkProfileExperience(data));
export const exportProfileResume = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.uuid(),
      includedExperienceIds: z.array(z.uuid()).max(100),
      includedItemIds: z.array(z.uuid()).max(250),
      includedSections: z.array(z.enum(["summary", "experience", ...PROFILE_ITEM_KINDS])).max(20),
      locale: z.enum(["en", "fr"]),
    }),
  )
  .handler(async ({ data }) => {
    const profile = await readProfile(data.id);
    if (!profile) throw new Error("Profile not found");
    return await renderProfileResume(profile, data.locale, data);
  });
