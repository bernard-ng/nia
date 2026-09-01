import type { ProfileItemKind } from "~/features/career/career.contracts";

export const PROFILE_SECTION_CONFIG: Record<
  ProfileItemKind,
  {
    category: "Core" | "Recommended" | "Additional";
    label: string;
    titleLabel: string;
    organizationLabel?: string;
    subtitleLabel?: string;
    dates?: boolean;
    url?: boolean;
    credential?: boolean;
    score?: boolean;
    scoreLabel?: string;
    proficiency?: boolean;
    associatedWith?: boolean;
    cause?: boolean;
    contributors?: boolean;
    detailsLabel?: string;
    media?: boolean;
    skills?: boolean;
  }
> = {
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

export const PROFILE_SECTION_ORDER: ProfileItemKind[] = [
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
