import type { ContentLocale } from "~/core/api/contracts";
import { formatPeriod } from "~/core/lib/dates";

import type { ProfileItemKind } from "../career.contracts";

type Period = { current: boolean; endDate: string; startDate: string };

type LocalizedTitle = Record<ContentLocale, { title: string }>;

type ExperienceText = LocalizedTitle &
  Period & {
    employmentType: string;
    location: string;
    locationType: string;
    organization: string;
  };

type ItemText = Record<ContentLocale, { subtitle: string; title: string }> &
  Period & {
    kind: ProfileItemKind;
    organization: string;
    proficiency: string;
    score: string;
  };

/** The title in the language asked for, or in the other one when it is not translated yet. */
export function entryTitle(entry: LocalizedTitle, locale: ContentLocale = "en") {
  return entry[locale].title || entry.en.title || entry.fr.title || "Untitled";
}

export function experienceCaption(experience: ExperienceText, locale: ContentLocale = "en") {
  return [
    experience.organization,
    formatPeriod(experience, locale),
    experience.employmentType,
    experience.locationType,
    experience.location,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function itemCaption(item: ItemText, locale: ContentLocale = "en") {
  return [
    item.organization,
    item[locale].subtitle || item.en.subtitle || item.fr.subtitle,
    item.proficiency,
    item.score && `${item.kind === "education" ? "Grade" : "Score"} ${item.score}`,
    formatPeriod(item, locale),
  ]
    .filter(Boolean)
    .join(" · ");
}

export function countProfiles(count: number) {
  return `${count} ${count === 1 ? "profile" : "profiles"}`;
}
