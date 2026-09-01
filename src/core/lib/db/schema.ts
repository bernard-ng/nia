import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const contentLocale = pgEnum("content_locale", ["en", "fr"]);
export const applicationStatus = pgEnum("application_status", [
  "preparing",
  "submitted",
  "under_review",
  "interview",
  "offer",
  "rejected",
  "withdrawn",
  "accepted",
]);
export const applicationPriority = pgEnum("application_priority", [
  "low",
  "medium",
  "high",
  "urgent",
]);
export const opportunityStatus = pgEnum("opportunity_status", ["open", "closed"]);
export const opportunityType = pgEnum("opportunity_type", [
  "job",
  "university",
  "scholarship",
  "fellowship",
  "grant",
  "conference",
  "programme",
]);
export const renditionKind = pgEnum("rendition_kind", ["original", "translation"]);
export const artifactType = pgEnum("artifact_type", [
  "resume",
  "cover_letter",
  "motivation_letter",
  "research_statement",
  "portfolio",
  "other",
]);
export const profileItemKind = pgEnum("profile_item_kind", [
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
]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
};

export const users = pgTable(
  "users",
  {
    email: text("email").notNull(),
    emailVerified: boolean("email_verified").default(false).notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    image: text("image"),
    name: text("display_name").notNull(),
    onboardingCompletedAt: timestamp("onboarding_completed_at", { withTimezone: true }),
    phoneNumber: text("phone_number").default("").notNull(),
    physicalAddress: text("physical_address").default("").notNull(),
    ...timestamps,
  },
  (table) => [uniqueIndex("users_email_idx").on(table.email)],
);

export const sessions = pgTable(
  "sessions",
  {
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    ipAddress: text("ip_address"),
    token: text("token").notNull(),
    userAgent: text("user_agent"),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("sessions_token_idx").on(table.token),
    index("sessions_user_id_idx").on(table.userId),
  ],
);

export const mcpAccessTokens = pgTable(
  "mcp_access_tokens",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    name: text("name").notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    scopes: jsonb("scopes").$type<string[]>().default(["workspace:read"]).notNull(),
    tokenHash: text("token_hash").notNull(),
    tokenPrefix: text("token_prefix").notNull(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
  },
  (table) => [
    uniqueIndex("mcp_access_tokens_hash_idx").on(table.tokenHash),
    index("mcp_access_tokens_user_created_idx").on(table.userId, table.createdAt),
  ],
);

export const accounts = pgTable(
  "accounts",
  {
    accessToken: text("access_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    accountId: text("account_id").notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    idToken: text("id_token"),
    password: text("password"),
    providerId: text("provider_id").notNull(),
    refreshToken: text("refresh_token"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    ...timestamps,
  },
  (table) => [
    index("accounts_user_id_idx").on(table.userId),
    uniqueIndex("accounts_provider_identity_idx").on(table.providerId, table.accountId),
  ],
);

export const verifications = pgTable(
  "verifications",
  {
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    ...timestamps,
  },
  (table) => [index("verifications_identifier_idx").on(table.identifier)],
);

export const userLinks = pgTable(
  "user_links",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    label: text("label").notNull(),
    position: integer("position").default(0).notNull(),
    url: text("url").notNull(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    ...timestamps,
  },
  (table) => [index("user_links_user_position_idx").on(table.userId, table.position)],
);

export const profiles = pgTable(
  "profiles",
  {
    completeness: integer("completeness").default(0).notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    primaryLocale: contentLocale("primary_locale").default("en").notNull(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    ...timestamps,
  },
  (table) => [index("profiles_user_id_idx").on(table.userId)],
);

export const profileLinks = pgTable(
  "profile_links",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    profileId: uuid("profile_id")
      .references(() => profiles.id, { onDelete: "cascade" })
      .notNull(),
    userLinkId: uuid("user_link_id")
      .references(() => userLinks.id, { onDelete: "cascade" })
      .notNull(),
  },
  (table) => [uniqueIndex("profile_link_identity_idx").on(table.profileId, table.userLinkId)],
);

export const profileContents = pgTable(
  "profile_contents",
  {
    headline: text("headline").default("").notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    locale: contentLocale("locale").notNull(),
    name: text("name").notNull(),
    profileId: uuid("profile_id")
      .references(() => profiles.id, { onDelete: "cascade" })
      .notNull(),
    summary: text("summary").default("").notNull(),
    ...timestamps,
  },
  (table) => [uniqueIndex("profile_content_locale_idx").on(table.profileId, table.locale)],
);

export const profileExperiences = pgTable(
  "experiences",
  {
    current: boolean("current").default(false).notNull(),
    employmentType: text("employment_type").default("").notNull(),
    endDate: date("end_date"),
    id: uuid("id").defaultRandom().primaryKey(),
    location: text("location").default("").notNull(),
    locationType: text("location_type").default("").notNull(),
    organization: text("organization").notNull(),
    skills: jsonb("skills").$type<string[]>().default([]).notNull(),
    startDate: date("start_date"),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    ...timestamps,
  },
  (table) => [index("experiences_user_idx").on(table.userId)],
);

export const profileExperienceContents = pgTable(
  "experience_contents",
  {
    experienceId: uuid("experience_id")
      .references(() => profileExperiences.id, { onDelete: "cascade" })
      .notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    locale: contentLocale("locale").notNull(),
    reviewed: boolean("reviewed").default(false).notNull(),
    summary: text("summary"),
    title: text("title").notNull(),
    ...timestamps,
  },
  (table) => [uniqueIndex("experience_content_locale_idx").on(table.experienceId, table.locale)],
);

export const profileExperienceLinks = pgTable(
  "profile_experience_links",
  {
    experienceId: uuid("experience_id")
      .references(() => profileExperiences.id, { onDelete: "cascade" })
      .notNull(),
    position: integer("position").default(0).notNull(),
    profileId: uuid("profile_id")
      .references(() => profiles.id, { onDelete: "cascade" })
      .notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("profile_experience_link_idx").on(table.profileId, table.experienceId),
    index("profile_experience_position_idx").on(table.profileId, table.position),
  ],
);

export const profileItems = pgTable(
  "career_entries",
  {
    associatedWith: text("associated_with").default("").notNull(),
    cause: text("cause").default("").notNull(),
    contributors: jsonb("contributors").$type<string[]>().default([]).notNull(),
    credentialId: text("credential_id").default("").notNull(),
    current: boolean("current").default(false).notNull(),
    endDate: date("end_date"),
    id: uuid("id").defaultRandom().primaryKey(),
    kind: profileItemKind("kind").notNull(),
    mediaUrls: jsonb("media_urls").$type<string[]>().default([]).notNull(),
    organization: text("organization").default("").notNull(),
    proficiency: text("proficiency").default("").notNull(),
    score: text("score").default("").notNull(),
    skills: jsonb("skills").$type<string[]>().default([]).notNull(),
    startDate: date("start_date"),
    url: text("url").default("").notNull(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    ...timestamps,
  },
  (table) => [index("career_entries_user_kind_idx").on(table.userId, table.kind)],
);

export const profileItemContents = pgTable(
  "career_entry_contents",
  {
    description: text("description").default("").notNull(),
    details: text("details").default("").notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    itemId: uuid("item_id")
      .references(() => profileItems.id, { onDelete: "cascade" })
      .notNull(),
    locale: contentLocale("locale").notNull(),
    subtitle: text("subtitle").default("").notNull(),
    title: text("title").notNull(),
    ...timestamps,
  },
  (table) => [uniqueIndex("profile_item_content_locale_idx").on(table.itemId, table.locale)],
);

export const profileItemLinks = pgTable(
  "profile_entry_links",
  {
    itemId: uuid("entry_id")
      .references(() => profileItems.id, { onDelete: "cascade" })
      .notNull(),
    position: integer("position").default(0).notNull(),
    profileId: uuid("profile_id")
      .references(() => profiles.id, { onDelete: "cascade" })
      .notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("profile_entry_link_idx").on(table.profileId, table.itemId),
    index("profile_entry_position_idx").on(table.profileId, table.position),
  ],
);

export const opportunities = pgTable(
  "opportunities",
  {
    deadline: timestamp("deadline", { withTimezone: true }),
    description: text("description").default("").notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    location: text("location").default("").notNull(),
    organization: text("organization").notNull(),
    sourceLocale: contentLocale("source_locale").notNull(),
    sourceUrl: text("source_url"),
    status: opportunityStatus("status").default("open").notNull(),
    title: text("title").notNull(),
    type: opportunityType("type").notNull(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    ...timestamps,
  },
  (table) => [index("opportunities_owner_deadline_idx").on(table.userId, table.deadline)],
);

export const applications = pgTable(
  "applications",
  {
    accent: text("accent").default("#5e6ad2").notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    locale: contentLocale("locale").notNull(),
    nextAction: text("next_action").default("Complete application details").notNull(),
    notes: text("notes").default("").notNull(),
    opportunityId: uuid("opportunity_id")
      .references(() => opportunities.id, { onDelete: "restrict" })
      .notNull(),
    priority: applicationPriority("priority").default("medium").notNull(),
    profileId: uuid("profile_id").references(() => profiles.id, { onDelete: "set null" }),
    status: applicationStatus("status").default("preparing").notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    ...timestamps,
  },
  (table) => [index("applications_owner_status_idx").on(table.userId, table.status)],
);

export const applicationRequirements = pgTable(
  "application_requirements",
  {
    applicationId: uuid("application_id")
      .references(() => applications.id, { onDelete: "cascade" })
      .notNull(),
    completed: boolean("completed").default(false).notNull(),
    description: text("description"),
    id: uuid("id").defaultRandom().primaryKey(),
    position: integer("position").default(0).notNull(),
    requiresCertifiedTranslation: boolean("requires_certified_translation")
      .default(false)
      .notNull(),
    title: text("title").notNull(),
    warning: text("warning"),
    ...timestamps,
  },
  (table) => [index("requirements_application_idx").on(table.applicationId)],
);

export const storedFiles = pgTable(
  "stored_files",
  {
    byteSize: integer("byte_size").notNull(),
    checksum: text("checksum").notNull(),
    contentBase64: text("content_base64"),
    contentType: text("content_type").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    originalName: text("original_name").notNull(),
    storageKey: text("storage_key").notNull(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
  },
  (table) => [uniqueIndex("stored_files_storage_key_idx").on(table.storageKey)],
);

export const evidenceDocuments = pgTable("evidence_documents", {
  id: uuid("id").defaultRandom().primaryKey(),
  issuedOn: date("issued_on"),
  issuer: text("issuer"),
  name: text("name").notNull(),
  userId: uuid("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  ...timestamps,
});

export const evidenceRenditions = pgTable(
  "evidence_renditions",
  {
    certified: boolean("certified").default(false).notNull(),
    certifiedBy: text("certified_by"),
    documentId: uuid("document_id")
      .references(() => evidenceDocuments.id, { onDelete: "cascade" })
      .notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    kind: renditionKind("kind").notNull(),
    locale: contentLocale("locale").notNull(),
    ...timestamps,
  },
  (table) => [uniqueIndex("rendition_identity_idx").on(table.documentId, table.locale, table.kind)],
);

export const evidenceFileVersions = pgTable(
  "evidence_file_versions",
  {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    fileId: uuid("file_id")
      .references(() => storedFiles.id, { onDelete: "restrict" })
      .notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    renditionId: uuid("rendition_id")
      .references(() => evidenceRenditions.id, { onDelete: "restrict" })
      .notNull(),
    version: integer("version").notNull(),
  },
  (table) => [uniqueIndex("evidence_file_version_idx").on(table.renditionId, table.version)],
);

export const artifacts = pgTable("artifacts", {
  id: uuid("id").defaultRandom().primaryKey(),
  locale: contentLocale("locale").notNull(),
  name: text("name").notNull(),
  type: artifactType("type").notNull(),
  userId: uuid("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  ...timestamps,
});

export const artifactVersions = pgTable(
  "artifact_versions",
  {
    artifactId: uuid("artifact_id")
      .references(() => artifacts.id, { onDelete: "restrict" })
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    fileId: uuid("file_id").references(() => storedFiles.id, { onDelete: "restrict" }),
    id: uuid("id").defaultRandom().primaryKey(),
    sourceSnapshot: jsonb("source_snapshot").notNull(),
    version: integer("version").notNull(),
  },
  (table) => [uniqueIndex("artifact_version_idx").on(table.artifactId, table.version)],
);

export const applicationDocuments = pgTable(
  "application_documents",
  {
    applicationId: uuid("application_id")
      .references(() => applications.id, { onDelete: "cascade" })
      .notNull(),
    artifactVersionId: uuid("artifact_version_id").references(() => artifactVersions.id, {
      onDelete: "restrict",
    }),
    attachedAt: timestamp("attached_at", { withTimezone: true }).defaultNow().notNull(),
    evidenceFileVersionId: uuid("evidence_file_version_id").references(
      () => evidenceFileVersions.id,
      { onDelete: "restrict" },
    ),
    id: uuid("id").defaultRandom().primaryKey(),
    requirementId: uuid("requirement_id").references(() => applicationRequirements.id, {
      onDelete: "set null",
    }),
  },
  (table) => [index("application_documents_application_idx").on(table.applicationId)],
);

export const applicationStatusHistory = pgTable(
  "application_status_history",
  {
    applicationId: uuid("application_id")
      .references(() => applications.id, { onDelete: "cascade" })
      .notNull(),
    changedAt: timestamp("changed_at", { withTimezone: true }).defaultNow().notNull(),
    fromStatus: applicationStatus("from_status"),
    id: uuid("id").defaultRandom().primaryKey(),
    toStatus: applicationStatus("to_status").notNull(),
  },
  (table) => [index("status_history_application_idx").on(table.applicationId, table.changedAt)],
);

export const workspaceActivities = pgTable(
  "workspace_activities",
  {
    detail: text("detail").notNull(),
    id: uuid("id").defaultRandom().primaryKey(),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).defaultNow().notNull(),
    title: text("title").notNull(),
    tone: text("tone").default("blue").notNull(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
  },
  (table) => [index("workspace_activity_owner_date_idx").on(table.userId, table.occurredAt)],
);
