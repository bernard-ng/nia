import type { z } from "zod";

import type {
  ProfileItemKind,
  careerExperienceInputSchema,
  careerItemInputSchema,
} from "../career.contracts";
import type { CareerExperience, CareerItem } from "../career.queries";

export function experienceFormValues(
  experience?: CareerExperience,
): z.input<typeof careerExperienceInputSchema> {
  return {
    current: experience?.current ?? false,
    employmentType: experience?.employmentType ?? "",
    endDate: experience?.endDate || null,
    enSummary: experience?.en.summary ?? "",
    enTitle: experience?.en.title ?? "",
    frSummary: experience?.fr.summary ?? "",
    frTitle: experience?.fr.title ?? "",
    location: experience?.location ?? "",
    locationType: experience?.locationType ?? "",
    organization: experience?.organization ?? "",
    skills: experience?.skills.join(", ") ?? "",
    startDate: experience?.startDate ?? "",
  };
}

export function itemFormValues(
  kind: ProfileItemKind,
  item?: CareerItem,
): z.input<typeof careerItemInputSchema> {
  return {
    associatedWith: item?.associatedWith ?? "",
    cause: item?.cause ?? "",
    contributors: item?.contributors.join(", ") ?? "",
    credentialId: item?.credentialId ?? "",
    current: item?.current ?? false,
    enDescription: item?.en.description ?? "",
    enDetails: item?.en.details ?? "",
    endDate: item?.endDate || null,
    enSubtitle: item?.en.subtitle ?? "",
    enTitle: item?.en.title ?? "",
    frDescription: item?.fr.description ?? "",
    frDetails: item?.fr.details ?? "",
    frSubtitle: item?.fr.subtitle ?? "",
    frTitle: item?.fr.title ?? "",
    kind,
    mediaUrls: item?.mediaUrls.join("\n") ?? "",
    organization: item?.organization ?? "",
    proficiency: item?.proficiency ?? "",
    score: item?.score ?? "",
    skills: item?.skills.join(", ") ?? "",
    startDate: item?.startDate || null,
    url: item?.url ?? "",
  };
}
