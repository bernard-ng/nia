import type { ProfileItemKind } from "../career.contracts";

export type CareerSectionCategory = "Additional" | "Core" | "Recommended";

/** What an entry of a kind is called, and which fields it has besides its title and its description. */
export type CareerSection = {
  associatedWith?: boolean;
  category: CareerSectionCategory;
  cause?: boolean;
  contributors?: boolean;
  credential?: boolean;
  dates?: boolean;
  detailsLabel?: string;
  label: string;
  media?: boolean;
  organizationLabel?: string;
  proficiency?: boolean;
  score?: boolean;
  scoreLabel?: string;
  skills?: boolean;
  subtitleLabel?: string;
  titleLabel: string;
  url?: boolean;
};

export const CAREER_SECTIONS: Record<ProfileItemKind, CareerSection> = {
  career_break: {
    category: "Core",
    dates: true,
    label: "Career breaks",
    titleLabel: "Career break type",
  },
  cause: { category: "Additional", label: "Causes", titleLabel: "Cause" },
  certification: {
    category: "Recommended",
    credential: true,
    dates: true,
    label: "Licenses & certifications",
    organizationLabel: "Issuing organization",
    skills: true,
    titleLabel: "Name",
    url: true,
  },
  course: {
    associatedWith: true,
    category: "Recommended",
    credential: true,
    label: "Courses",
    titleLabel: "Course name",
  },
  education: {
    category: "Core",
    dates: true,
    detailsLabel: "Activities and societies",
    label: "Education",
    media: true,
    organizationLabel: "School",
    score: true,
    scoreLabel: "Grade",
    skills: true,
    subtitleLabel: "Field of study",
    titleLabel: "Degree",
  },
  honor_award: {
    associatedWith: true,
    category: "Additional",
    dates: true,
    label: "Honors & awards",
    media: true,
    organizationLabel: "Issuer",
    titleLabel: "Title",
  },
  language: {
    category: "Additional",
    label: "Languages",
    proficiency: true,
    score: true,
    titleLabel: "Language",
  },
  organization: {
    category: "Additional",
    dates: true,
    label: "Organizations",
    organizationLabel: "Organization",
    subtitleLabel: "Position",
    titleLabel: "Membership or role",
  },
  patent: {
    category: "Additional",
    credential: true,
    dates: true,
    label: "Patents",
    organizationLabel: "Patent office or country",
    subtitleLabel: "Status",
    titleLabel: "Patent title",
    url: true,
  },
  project: {
    associatedWith: true,
    category: "Recommended",
    dates: true,
    label: "Projects",
    media: true,
    skills: true,
    titleLabel: "Project name",
    url: true,
  },
  publication: {
    category: "Additional",
    contributors: true,
    dates: true,
    label: "Publications",
    organizationLabel: "Publisher",
    titleLabel: "Title",
    url: true,
  },
  service: { category: "Core", label: "Services", titleLabel: "Service" },
  skill: { category: "Core", label: "Skills", titleLabel: "Skill" },
  test_score: {
    associatedWith: true,
    category: "Additional",
    dates: true,
    label: "Test scores",
    score: true,
    scoreLabel: "Score",
    titleLabel: "Test name",
  },
  volunteer: {
    category: "Additional",
    cause: true,
    dates: true,
    label: "Volunteer experience",
    organizationLabel: "Organization",
    titleLabel: "Role",
  },
};

export const CAREER_SECTION_ORDER: readonly ProfileItemKind[] = [
  "education",
  "skill",
  "certification",
  "project",
  "publication",
  "course",
  "volunteer",
  "patent",
  "honor_award",
  "test_score",
  "language",
  "organization",
  "service",
  "career_break",
  "cause",
];

export const CAREER_SECTION_CATEGORIES: readonly CareerSectionCategory[] = [
  "Core",
  "Recommended",
  "Additional",
];

/** The kinds that the list holds, in the order of a resume, each with its entries. */
export function groupByCareerSection<Item extends { kind: ProfileItemKind }>(
  items: readonly Item[],
) {
  return CAREER_SECTION_ORDER.map((kind) => ({
    items: items.filter((item) => item.kind === kind),
    kind,
    label: CAREER_SECTIONS[kind].label,
  })).filter((section) => section.items.length > 0);
}
