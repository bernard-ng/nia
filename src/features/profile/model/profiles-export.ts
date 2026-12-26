import type { ContentLocale } from "~/core/api/contracts";
import { createSheet } from "~/core/lib/files/workbook";
import { LOCALE_LABELS } from "~/core/lib/locales";
import { CAREER_SECTIONS } from "~/features/career/model/career-sections";

import type { ProfileArchive, ProfileArchiveProfile } from "../profile-archive.contracts";

/** The JSON file is the format of `data.json`, which the import takes. The Excel file is for a reader. */
export function profilesExport(archive: ProfileArchive) {
  const { links, ownerEmail, profiles, user } = archive;
  const experiences = profiles.flatMap((profile) =>
    profile.experiences.map((experience) => ({ experience, profile: profileName(profile) })),
  );
  const items = profiles.flatMap((profile) =>
    profile.items.map((item) => ({ item, profile: profileName(profile) })),
  );

  return {
    json: archive,
    name: profiles.length === 1 ? "nia-profile" : "nia-profiles",
    sheets: [
      createSheet("Profiles", profiles, [
        { title: "Name (English)", value: ({ contents }) => textIn(contents, "en", "name") },
        { title: "Name (French)", value: ({ contents }) => textIn(contents, "fr", "name") },
        {
          title: "Headline (English)",
          value: ({ contents }) => textIn(contents, "en", "headline"),
          width: 40,
        },
        {
          title: "Headline (French)",
          value: ({ contents }) => textIn(contents, "fr", "headline"),
          width: 40,
        },
        { title: "Main language", value: ({ primaryLocale }) => LOCALE_LABELS[primaryLocale] },
        { title: "Completeness (%)", value: ({ completeness }) => completeness },
        {
          title: "Summary (English)",
          value: ({ contents }) => textIn(contents, "en", "summary"),
          width: 80,
        },
        {
          title: "Summary (French)",
          value: ({ contents }) => textIn(contents, "fr", "summary"),
          width: 80,
        },
      ]),
      createSheet("Experience", experiences, [
        { title: "Profile", value: ({ profile }) => profile },
        {
          title: "Title (English)",
          value: ({ experience }) => textIn(experience.contents, "en", "title"),
          width: 32,
        },
        {
          title: "Title (French)",
          value: ({ experience }) => textIn(experience.contents, "fr", "title"),
          width: 32,
        },
        { title: "Organization", value: ({ experience }) => experience.organization, width: 28 },
        { title: "Start", value: ({ experience }) => experience.startDate ?? null, width: 12 },
        { title: "End", value: ({ experience }) => endOf(experience), width: 12 },
        { title: "Employment type", value: ({ experience }) => experience.employmentType },
        { title: "Location", value: ({ experience }) => experience.location },
        { title: "Location type", value: ({ experience }) => experience.locationType },
        { title: "Skills", value: ({ experience }) => experience.skills.join(", "), width: 40 },
        {
          title: "Summary (English)",
          value: ({ experience }) => textIn(experience.contents, "en", "summary"),
          width: 80,
        },
        {
          title: "Summary (French)",
          value: ({ experience }) => textIn(experience.contents, "fr", "summary"),
          width: 80,
        },
      ]),
      createSheet("Career entries", items, [
        { title: "Profile", value: ({ profile }) => profile },
        { title: "Section", value: ({ item }) => CAREER_SECTIONS[item.kind].label, width: 26 },
        {
          title: "Title (English)",
          value: ({ item }) => textIn(item.contents, "en", "title"),
          width: 32,
        },
        {
          title: "Title (French)",
          value: ({ item }) => textIn(item.contents, "fr", "title"),
          width: 32,
        },
        {
          title: "Subtitle (English)",
          value: ({ item }) => textIn(item.contents, "en", "subtitle"),
        },
        {
          title: "Subtitle (French)",
          value: ({ item }) => textIn(item.contents, "fr", "subtitle"),
        },
        { title: "Organization", value: ({ item }) => item.organization, width: 28 },
        { title: "Start", value: ({ item }) => item.startDate ?? null, width: 12 },
        { title: "End", value: ({ item }) => endOf(item), width: 12 },
        { title: "Level", value: ({ item }) => item.proficiency },
        { title: "Score", value: ({ item }) => item.score },
        { title: "Credential ID", value: ({ item }) => item.credentialId },
        { title: "Associated with", value: ({ item }) => item.associatedWith },
        { title: "Cause", value: ({ item }) => item.cause },
        { title: "Contributors", value: ({ item }) => item.contributors.join(", ") },
        { title: "Skills", value: ({ item }) => item.skills.join(", "), width: 40 },
        { title: "Link", value: ({ item }) => item.url, width: 40 },
        { title: "Media", value: ({ item }) => item.mediaUrls.join("\n"), width: 40 },
        {
          title: "Description (English)",
          value: ({ item }) => textIn(item.contents, "en", "description"),
          width: 80,
        },
        {
          title: "Description (French)",
          value: ({ item }) => textIn(item.contents, "fr", "description"),
          width: 80,
        },
        {
          title: "Details (English)",
          value: ({ item }) => textIn(item.contents, "en", "details"),
          width: 60,
        },
        {
          title: "Details (French)",
          value: ({ item }) => textIn(item.contents, "fr", "details"),
          width: 60,
        },
      ]),
      createSheet(
        "Contact",
        [
          { label: "Name", value: user.name },
          { label: "Email", value: ownerEmail },
          { label: "Phone", value: user.phoneNumber },
          { label: "Address", value: user.physicalAddress },
          ...links.map(({ label, url }) => ({ label, value: url })),
        ],
        [
          { title: "Contact", value: ({ label }) => label },
          { title: "Value", value: ({ value }) => value ?? null, width: 60 },
        ],
      ),
    ],
  };
}

function textIn<Key extends string>(
  contents: readonly ({ locale: ContentLocale } & Record<Key, string | null>)[],
  locale: ContentLocale,
  key: Key,
) {
  return contents.find((content) => content.locale === locale)?.[key] ?? null;
}

function profileName({ contents, primaryLocale }: ProfileArchiveProfile) {
  return textIn(contents, primaryLocale, "name") ?? contents[0]?.name ?? null;
}

function endOf({ current, endDate }: { current: boolean; endDate?: string | null }) {
  return current ? "Present" : (endDate ?? null);
}
