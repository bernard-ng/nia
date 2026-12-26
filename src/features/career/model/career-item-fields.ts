import type { ProfileItemKind } from "../career.contracts";
import { CAREER_SECTIONS } from "./career-sections";

type SharedFieldName =
  | "associatedWith"
  | "cause"
  | "contributors"
  | "credentialId"
  | "mediaUrls"
  | "organization"
  | "proficiency"
  | "score"
  | "skills"
  | "url";

type SharedField = {
  isMultiline?: boolean;
  label: string;
  name: SharedFieldName;
  placeholder?: string;
};

/** The fields of a kind that are the same in every language, in the order of the form. */
export function sharedItemFields(kind: ProfileItemKind): SharedField[] {
  const section = CAREER_SECTIONS[kind];
  const fields: (SharedField | false | undefined)[] = [
    section.organizationLabel !== undefined && {
      label: section.organizationLabel,
      name: "organization",
    },
    section.proficiency && {
      label: "Proficiency",
      name: "proficiency",
      placeholder: "Native, professional working proficiency…",
    },
    section.cause && {
      label: "Cause",
      name: "cause",
      placeholder: "Education, civil rights, health…",
    },
    section.contributors && {
      label: "Authors or contributors",
      name: "contributors",
      placeholder: "Separate names with commas",
    },
    section.skills && {
      label: "Skills",
      name: "skills",
      placeholder: "Separate skills with commas",
    },
    section.score && { label: section.scoreLabel ?? "Score", name: "score" },
    section.associatedWith && { label: "Associated with", name: "associatedWith" },
    section.credential && {
      label: kind === "course" ? "Course number" : "Credential ID or patent number",
      name: "credentialId",
    },
    section.url && { label: "URL", name: "url", placeholder: "https://…" },
    section.media && {
      isMultiline: true,
      label: "Media links",
      name: "mediaUrls",
      placeholder: "One address per line",
    },
  ];

  return fields.filter((field) => Boolean(field)) as SharedField[];
}
