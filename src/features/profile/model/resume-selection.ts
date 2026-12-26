import type { ProfileItemKind } from "~/features/career/career.contracts";
import { groupByCareerSection } from "~/features/career/model/career-sections";

import type { ResumeSectionKey } from "../profile.contracts";
import type { ProfileDetail } from "../profile.queries";

export type ResumeSelection = {
  includedExperienceIds: string[];
  includedItemIds: string[];
  includedSections: ResumeSectionKey[];
};

type ResumeProfile = {
  experience: readonly Pick<ProfileDetail["experience"][number], "id">[];
  items: readonly { id: string; kind: ProfileItemKind }[];
};

/** A resume holds the whole profile until the reader leaves something out. */
export function fullResumeSelection({ experience, items }: ResumeProfile): ResumeSelection {
  return {
    includedExperienceIds: experience.map(({ id }) => id),
    includedItemIds: items.map(({ id }) => id),
    includedSections: [
      "summary",
      "experience",
      ...groupByCareerSection(items).map(({ kind }) => kind),
    ],
  };
}

export function toggleValue<Value>(values: readonly Value[], value: Value) {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}
