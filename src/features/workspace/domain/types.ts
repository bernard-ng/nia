export type ContentLocale = "en" | "fr";
export type ProfileItemKind =
  | "education"
  | "skill"
  | "certification"
  | "project"
  | "course"
  | "volunteer"
  | "publication"
  | "patent"
  | "honor_award"
  | "test_score"
  | "language"
  | "organization"
  | "service"
  | "career_break"
  | "cause";
export type ResumeSectionKey = "summary" | "experience" | ProfileItemKind;
export type ApplicationPriority = "low" | "medium" | "high" | "urgent";
export type OpportunityStatus = "open" | "closed";

export type ApplicationStatus =
  | "preparing"
  | "submitted"
  | "under_review"
  | "interview"
  | "offer"
  | "rejected"
  | "withdrawn"
  | "accepted";

export type OpportunityType =
  | "job"
  | "university"
  | "scholarship"
  | "fellowship"
  | "grant"
  | "conference"
  | "programme";

export type ApplicationSummary = {
  id: string;
  opportunityId: string;
  profileId: string | null;
  profileName: string | null;
  title: string;
  organization: string;
  type: OpportunityType;
  status: ApplicationStatus;
  priority: ApplicationPriority;
  locale: ContentLocale;
  deadline: string | null;
  completedRequirements: number;
  requirementCount: number;
  nextAction: string;
  accent: string;
};

export type ProfileSummary = {
  id: string;
  name: string;
  fullName: string;
  headline: string;
  physicalAddress: string;
  primaryLocale: ContentLocale;
  summary: string;
  completeness: number;
  experienceCount: number;
  updatedAt: string;
};

export type OpportunitySummary = {
  id: string;
  title: string;
  organization: string;
  type: OpportunityType;
  sourceLocale: ContentLocale;
  deadline: string;
  status: OpportunityStatus;
  location: string;
  description: string;
};

export type DocumentCategory = "Evidence" | "Artifact";
export type DocumentLanguage = "EN" | "FR";
export type DocumentRendition =
  | "Original"
  | "Certified translation"
  | "Resume"
  | "Motivation letter";

export type DocumentSummary = {
  id: string;
  name: string;
  category: DocumentCategory;
  language: DocumentLanguage;
  rendition: DocumentRendition;
  version: string;
  updatedAt: string;
  certified: boolean;
  fileName: string;
  byteSize: number;
  contentType: string;
};

export type ActivityItem = {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  tone: "blue" | "green" | "amber" | "violet";
};
