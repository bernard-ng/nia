import PDFDocument from "pdfkit";

import {
  PROFILE_SECTION_CONFIG,
  PROFILE_SECTION_ORDER,
} from "~/features/profile/model/profile-sections";
import type {
  ContentLocale,
  ProfileItemKind,
  ResumeSectionKey,
} from "~/features/workspace/domain/types";

type ResumeProfile = {
  content: Record<ContentLocale, { headline: string; name: string; summary: string }>;
  identity: {
    email: string;
    fullName: string;
    links: Array<{ id: string; label: string; url: string }>;
    phoneNumber: string;
    physicalAddress: string;
  };
  items: Array<{
    associatedWith: string;
    cause: string;
    contributors: string[];
    credentialId: string;
    current: boolean;
    endDate: string;
    en: { description: string; details: string; subtitle: string; title: string };
    fr: { description: string; details: string; subtitle: string; title: string };
    id: string;
    kind: ProfileItemKind;
    organization: string;
    mediaUrls: string[];
    skills: string[];
    proficiency: string;
    score: string;
    startDate: string;
    url: string;
  }>;
  experience: Array<{
    current: boolean;
    endDate: string;
    employmentType: string;
    id: string;
    location: string;
    locationType: string;
    organization: string;
    skills: string[];
    startDate: string;
    en: { title: string; summary: string };
    fr: { title: string; summary: string };
  }>;
};

type ResumeSelection = {
  includedExperienceIds: string[];
  includedItemIds: string[];
  includedSections: ResumeSectionKey[];
};

export async function renderProfileResume(
  profile: ResumeProfile,
  locale: ContentLocale,
  selection: ResumeSelection,
) {
  const content = profile.content[locale];
  const labels =
    locale === "en"
      ? { experience: "Experience", profile: "Summary", role: "Role" }
      : { experience: "Expérience", profile: "Résumé", role: "Rôle" };
  const document = new PDFDocument({
    info: { Title: `${profile.identity.fullName} - ${content.name}` },
    margins: { bottom: 34, left: 36, right: 36, top: 22 },
    size: "LETTER",
  });
  const chunks: Buffer[] = [];
  document.on("data", (chunk: Buffer) => chunks.push(chunk));
  const completed = new Promise<Buffer>((resolve, reject) => {
    document.on("end", () => resolve(Buffer.concat(chunks)));
    document.on("error", reject);
  });

  document
    .fillColor("#111111")
    .font("Helvetica")
    .fontSize(22)
    .text(profile.identity.fullName.toUpperCase(), { align: "center", characterSpacing: 0.7 });
  if (content.headline)
    document
      .moveDown(0.15)
      .font("Helvetica")
      .fontSize(10.5)
      .text(content.headline, { align: "center" });
  if (profile.identity.physicalAddress)
    document
      .moveDown(0.12)
      .font("Helvetica")
      .fontSize(9.3)
      .text(profile.identity.physicalAddress, { align: "center" });

  const contactLinks = [
    profile.identity.phoneNumber && { label: profile.identity.phoneNumber },
    profile.identity.email && {
      label: profile.identity.email,
      url: `mailto:${profile.identity.email}`,
    },
    ...profile.identity.links.map((link) => ({ label: displayUrl(link.url), url: link.url })),
  ].filter((item): item is { label: string; url?: string } => Boolean(item));
  if (contactLinks.length) {
    document.moveDown(0.15);
    centeredLinks(document, contactLinks);
  }

  if (content.summary && selection.includedSections.includes("summary")) {
    sectionTitle(document, labels.profile);
    document
      .fillColor("#111111")
      .font("Helvetica")
      .fontSize(9.4)
      .lineGap(1.5)
      .text(content.summary, { align: "left" });
  }

  const selectedExperience = profile.experience.filter((experience) =>
    selection.includedExperienceIds.includes(experience.id),
  );
  if (selectedExperience.length && selection.includedSections.includes("experience")) {
    sectionTitle(document, labels.experience);
    for (const experience of selectedExperience) {
      ensurePageSpace(document, 72);
      const localized = experience[locale];
      const top = document.y;
      document
        .fillColor("#111111")
        .font("Helvetica-Bold")
        .fontSize(9.4)
        .text(experience.organization, 36, top, { width: 365 });
      document
        .font("Helvetica-Bold")
        .text(formatPeriod(experience, locale), 401, top, { align: "right", width: 175 });
      document.y = Math.max(document.y, top + 13);
      document
        .font("Helvetica-Oblique")
        .fontSize(9.2)
        .text(localized.title || labels.role, 36, document.y, { width: 540 });
      const roleDetails = [
        experience.employmentType,
        experience.location,
        experience.locationType,
        experience.skills.length ? experience.skills.join(", ") : "",
      ].filter(Boolean);
      if (roleDetails.length)
        document.font("Helvetica").fontSize(8.8).text(roleDetails.join(" | "), 36, document.y, {
          width: 540,
        });
      if (localized.summary) {
        document.moveDown(0.18);
        writeHighlights(document, localized.summary);
      }
      document.moveDown(0.45);
    }
  }

  const selectedItems = profile.items.filter(
    (item) =>
      selection.includedItemIds.includes(item.id) && selection.includedSections.includes(item.kind),
  );
  for (const kind of PROFILE_SECTION_ORDER) {
    const entries = selectedItems.filter((item) => item.kind === kind);
    if (!entries.length) continue;
    sectionTitle(document, PROFILE_SECTION_CONFIG[kind].label);
    if (kind === "skill" || kind === "language" || kind === "cause") {
      document
        .font("Helvetica")
        .fontSize(9.3)
        .lineGap(2)
        .text(
          entries
            .map((item) => {
              const localized = item[locale];
              const detail = item.proficiency || localized.subtitle;
              return detail ? `${localized.title} (${detail})` : localized.title;
            })
            .join("  |  "),
          36,
          document.y,
          { width: 540 },
        );
      continue;
    }
    for (const item of entries) writeProfileItem(document, item, locale);
  }

  document.end();
  const buffer = await completed;
  return {
    base64: buffer.toString("base64"),
    contentType: "application/pdf" as const,
    fileName: `${slug(content.name || profile.identity.fullName)}-resume-${locale}.pdf`,
  };
}

function writeProfileItem(
  document: PDFKit.PDFDocument,
  item: ResumeProfile["items"][number],
  locale: ContentLocale,
) {
  ensurePageSpace(document, 58);
  const content = item[locale];
  const top = document.y;
  document.font("Helvetica-Bold").fontSize(9.4).text(content.title, 36, top, { width: 390 });
  if (item.startDate)
    document
      .font("Helvetica-Bold")
      .text(formatPeriod(item, locale), 426, top, { align: "right", width: 150 });
  document.y = Math.max(document.y, top + 13);
  const details = [
    item.organization,
    content.subtitle,
    item.proficiency,
    item.score && `${item.kind === "education" ? "Grade" : "Score"}: ${item.score}`,
    item.credentialId && `ID: ${item.credentialId}`,
    item.associatedWith && `Associated with ${item.associatedWith}`,
    item.cause && `Cause: ${item.cause}`,
    item.contributors.length && `Authors: ${item.contributors.join(", ")}`,
    item.skills.length && `Skills: ${item.skills.join(", ")}`,
  ].filter(Boolean);
  if (details.length)
    document
      .font("Helvetica-Oblique")
      .fontSize(9.1)
      .text(details.join(" | "), 36, document.y, { width: 540 });
  if (content.description) {
    document.moveDown(0.15);
    writeHighlights(document, content.description);
  }
  if (content.details)
    document
      .moveDown(0.1)
      .font("Helvetica")
      .fontSize(8.7)
      .text(content.details, 36, document.y, { width: 540 });
  if (item.url)
    document
      .moveDown(0.1)
      .font("Helvetica")
      .fontSize(8.5)
      .text(displayUrl(item.url), 36, document.y, { width: 540 });
  document.moveDown(0.45);
}

function centeredLinks(
  document: PDFKit.PDFDocument,
  items: Array<{ label: string; url?: string }>,
) {
  const separator = "  |  ";
  const available = document.page.width - 72;
  document
    .font("Helvetica")
    .fontSize(8.7)
    .text(items.map((item) => item.label).join(separator), 36, document.y, {
      align: "center",
      width: available,
    });
}

function sectionTitle(document: PDFKit.PDFDocument, title: string) {
  ensurePageSpace(document, 34);
  document
    .moveDown(0.65)
    .fillColor("#111111")
    .font("Helvetica-Bold")
    .fontSize(10.5)
    .text(title.toUpperCase(), 36, document.y, { characterSpacing: 0.45, width: 540 });
  const ruleY = document.y + 1;
  document.strokeColor("#111111").lineWidth(0.65).moveTo(36, ruleY).lineTo(576, ruleY).stroke();
  document.y = ruleY + 5;
}

function writeHighlights(document: PDFKit.PDFDocument, value: string) {
  const lines = value
    .split(/\n+/)
    .map((line) => line.trim().replace(/^[-*•]\s*/, ""))
    .filter(Boolean);
  if (lines.length <= 1) {
    document.font("Helvetica").fontSize(9.2).lineGap(1.2).text(value, { width: 540 });
    return;
  }
  for (const line of lines) {
    ensurePageSpace(document, 25);
    document.font("Helvetica").fontSize(9.2).text(`•  ${line}`, 51, document.y, {
      indent: -9,
      lineGap: 1.2,
      width: 525,
    });
  }
}

function ensurePageSpace(document: PDFKit.PDFDocument, minimum: number) {
  const remaining = document.page.height - document.page.margins.bottom - document.y;
  if (remaining < minimum) document.addPage();
}

function formatPeriod(
  experience: { current: boolean; endDate: string; startDate: string },
  locale: ContentLocale,
) {
  const monthYear = (value: string) => {
    if (!value) return "—";
    return new Intl.DateTimeFormat(locale, {
      month: "short",
      timeZone: "UTC",
      year: "numeric",
    }).format(new Date(`${value.slice(0, 7)}-01T00:00:00Z`));
  };
  const end = experience.current
    ? locale === "en"
      ? "Now"
      : "Aujourd'hui"
    : monthYear(experience.endDate);
  const start = monthYear(experience.startDate);
  return !experience.current && !experience.endDate ? start : `${start} - ${end}`;
}

function displayUrl(value: string) {
  return value
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/$/, "");
}

function slug(value: string) {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "profile"
  );
}
