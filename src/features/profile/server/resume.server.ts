import PDFDocument from "pdfkit";

import type { ContentLocale } from "~/core/api/contracts";
import type { ProfileItemKind } from "~/features/career/career.contracts";
import {
  PROFILE_SECTION_CONFIG,
  PROFILE_SECTION_ORDER,
} from "~/features/profile/model/profile-sections";
import type { ResumeSectionKey } from "~/features/profile/profile.contracts";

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

const CONTENT_LEFT = 36;
const CONTENT_WIDTH = 540;
const PAGE_BOTTOM = 34;

const PROFILE_SECTION_LABELS: Record<ContentLocale, Record<ProfileItemKind, string>> = {
  en: Object.fromEntries(
    PROFILE_SECTION_ORDER.map((kind) => [kind, PROFILE_SECTION_CONFIG[kind].label]),
  ) as Record<ProfileItemKind, string>,
  fr: {
    career_break: "Interruptions de carrière",
    cause: "Causes",
    certification: "Licences et certifications",
    course: "Cours",
    education: "Formation",
    honor_award: "Distinctions et prix",
    language: "Langues",
    organization: "Organisations",
    patent: "Brevets",
    project: "Projets",
    publication: "Publications",
    service: "Services",
    skill: "Compétences",
    test_score: "Résultats de tests",
    volunteer: "Bénévolat",
  },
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
    .text(pdfText(profile.identity.fullName).toUpperCase(), {
      align: "center",
      characterSpacing: 0.7,
    });
  if (content.headline)
    document
      .moveDown(0.15)
      .font("Helvetica")
      .fontSize(10.5)
      .text(pdfText(content.headline), { align: "center" });
  if (profile.identity.physicalAddress)
    document
      .moveDown(0.12)
      .font("Helvetica")
      .fontSize(9.3)
      .text(pdfText(profile.identity.physicalAddress), { align: "center" });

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
      .text(pdfText(content.summary), { align: "left" });
  }

  const selectedExperience = profile.experience.filter((experience) =>
    selection.includedExperienceIds.includes(experience.id),
  );
  if (selectedExperience.length && selection.includedSections.includes("experience")) {
    const firstHeight = measureExperience(document, selectedExperience[0], locale);
    sectionTitle(document, labels.experience, firstHeight);
    for (const experience of selectedExperience)
      writeExperience(document, experience, locale, labels.experience, labels.role);
  }

  const selectedItems = profile.items.filter(
    (item) =>
      selection.includedItemIds.includes(item.id) && selection.includedSections.includes(item.kind),
  );
  for (const kind of PROFILE_SECTION_ORDER) {
    const entries = selectedItems.filter((item) => item.kind === kind);
    if (!entries.length) continue;
    const title = PROFILE_SECTION_LABELS[locale][kind];
    if (kind === "skill" || kind === "language" || kind === "cause") {
      const value = entries
        .map((item) => {
          const localized = item[locale];
          const detail = item.proficiency || localized.subtitle;
          return detail ? `${localized.title} (${detail})` : localized.title;
        })
        .join("  |  ");
      const height = measureText(document, value, "Helvetica", 9.3, CONTENT_WIDTH, 2);
      sectionTitle(document, title, height);
      document
        .font("Helvetica")
        .fontSize(9.3)
        .lineGap(2)
        .text(pdfText(value), CONTENT_LEFT, document.y, { width: CONTENT_WIDTH });
      continue;
    }
    sectionTitle(document, title, measureProfileItem(document, entries[0], locale));
    for (const item of entries) writeProfileItem(document, item, locale, title);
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
  repeatedSectionTitle: string,
) {
  const requiredHeight = measureProfileItem(document, item, locale);
  ensureEntrySpace(document, requiredHeight, repeatedSectionTitle);
  const content = item[locale];
  const top = document.y;
  const period = item.startDate ? formatPeriod(item, locale) : "";
  const titleHeight = measureText(document, content.title, "Helvetica-Bold", 9.4, 355);
  const periodHeight = period ? measureText(document, period, "Helvetica-Bold", 9.4, 175) : 0;
  const headingHeight = Math.max(titleHeight, periodHeight);
  document
    .fillColor("#111111")
    .font("Helvetica-Bold")
    .fontSize(9.4)
    .lineGap(0)
    .text(pdfText(content.title), CONTENT_LEFT, top, { width: 355 });
  if (period)
    document
      .font("Helvetica-Bold")
      .lineGap(0)
      .text(pdfText(period), 401, top, { align: "right", width: 175 });
  document.y = top + headingHeight + 2;
  const details = profileItemDetails(item, locale);
  if (details.length)
    document
      .font("Helvetica-Oblique")
      .fontSize(9.1)
      .lineGap(0)
      .text(pdfText(details.join(" | ")), CONTENT_LEFT, document.y, { width: CONTENT_WIDTH });
  if (content.description) {
    document.y += 2;
    writeHighlights(document, content.description);
  }
  if (content.details)
    document
      .moveDown(0.08)
      .font("Helvetica")
      .fontSize(8.7)
      .lineGap(0)
      .text(pdfText(content.details), CONTENT_LEFT, document.y, { width: CONTENT_WIDTH });
  if (item.url)
    document
      .moveDown(0.08)
      .font("Helvetica")
      .fontSize(8.5)
      .lineGap(0)
      .fillColor("#333333")
      .text(pdfText(displayUrl(item.url)), CONTENT_LEFT, document.y, {
        link: item.url,
        width: CONTENT_WIDTH,
      });
  document.fillColor("#111111");
  document.y += 6;
}

function writeExperience(
  document: PDFKit.PDFDocument,
  experience: ResumeProfile["experience"][number],
  locale: ContentLocale,
  repeatedSectionTitle: string,
  fallbackRole: string,
) {
  const requiredHeight = measureExperience(document, experience, locale);
  ensureEntrySpace(document, requiredHeight, repeatedSectionTitle);
  const localized = experience[locale];
  const organization = pdfText(experience.organization);
  const period = pdfText(formatPeriod(experience, locale));
  const top = document.y;
  const organizationHeight = measureText(document, organization, "Helvetica-Bold", 9.4, 355);
  const periodHeight = measureText(document, period, "Helvetica-Bold", 9.4, 175);
  document
    .fillColor("#111111")
    .font("Helvetica-Bold")
    .fontSize(9.4)
    .lineGap(0)
    .text(organization, CONTENT_LEFT, top, { width: 355 });
  document.font("Helvetica-Bold").lineGap(0).text(period, 401, top, { align: "right", width: 175 });
  document.y = top + Math.max(organizationHeight, periodHeight) + 2;
  document
    .font("Helvetica-Oblique")
    .fontSize(9.2)
    .lineGap(0)
    .text(pdfText(localized.title || fallbackRole), CONTENT_LEFT, document.y, {
      width: CONTENT_WIDTH,
    });
  const roleDetails = experienceDetails(experience);
  if (roleDetails)
    document
      .font("Helvetica")
      .fontSize(8.8)
      .lineGap(0)
      .text(pdfText(roleDetails), CONTENT_LEFT, document.y, { width: CONTENT_WIDTH });
  if (localized.summary) {
    document.y += 2;
    writeHighlights(document, localized.summary);
  }
  document.y += 6;
}

function measureExperience(
  document: PDFKit.PDFDocument,
  experience: ResumeProfile["experience"][number],
  locale: ContentLocale,
) {
  const localized = experience[locale];
  const heading = Math.max(
    measureText(document, experience.organization, "Helvetica-Bold", 9.4, 355),
    measureText(document, formatPeriod(experience, locale), "Helvetica-Bold", 9.4, 175),
  );
  const title = measureText(document, localized.title || "Role", "Helvetica-Oblique", 9.2);
  const details = experienceDetails(experience);
  const detailHeight = details ? measureText(document, details, "Helvetica", 8.8) : 0;
  const summaryHeight = localized.summary ? measureHighlights(document, localized.summary) + 2 : 0;
  return heading + 2 + title + detailHeight + summaryHeight + 6;
}

function measureProfileItem(
  document: PDFKit.PDFDocument,
  item: ResumeProfile["items"][number],
  locale: ContentLocale,
) {
  const content = item[locale];
  const period = item.startDate ? formatPeriod(item, locale) : "";
  const heading = Math.max(
    measureText(document, content.title, "Helvetica-Bold", 9.4, 355),
    period ? measureText(document, period, "Helvetica-Bold", 9.4, 175) : 0,
  );
  const details = profileItemDetails(item, locale).join(" | ");
  const detailHeight = details ? measureText(document, details, "Helvetica-Oblique", 9.1) : 0;
  const descriptionHeight = content.description
    ? measureHighlights(document, content.description) + 2
    : 0;
  const extraHeight = content.details
    ? measureText(document, content.details, "Helvetica", 8.7) + 1
    : 0;
  const urlHeight = item.url
    ? measureText(document, displayUrl(item.url), "Helvetica", 8.5) + 1
    : 0;
  return heading + 2 + detailHeight + descriptionHeight + extraHeight + urlHeight + 6;
}

function experienceDetails(experience: ResumeProfile["experience"][number]) {
  return [
    experience.employmentType,
    experience.location,
    experience.locationType,
    experience.skills.length ? experience.skills.join(", ") : "",
  ]
    .filter(Boolean)
    .join(" | ");
}

function profileItemDetails(item: ResumeProfile["items"][number], locale: ContentLocale) {
  const content = item[locale];
  const labels =
    locale === "en"
      ? {
          associated: "Associated with",
          authors: "Authors",
          cause: "Cause",
          grade: "Grade",
          score: "Score",
          skills: "Skills",
        }
      : {
          associated: "Associé à",
          authors: "Auteurs",
          cause: "Cause",
          grade: "Mention",
          score: "Score",
          skills: "Compétences",
        };
  return [
    item.organization,
    content.subtitle,
    item.proficiency,
    item.score && `${item.kind === "education" ? labels.grade : labels.score}: ${item.score}`,
    item.credentialId && `ID: ${item.credentialId}`,
    item.associatedWith && `${labels.associated} ${item.associatedWith}`,
    item.cause && `${labels.cause}: ${item.cause}`,
    item.contributors.length && `${labels.authors}: ${item.contributors.join(", ")}`,
    item.skills.length && `${labels.skills}: ${item.skills.join(", ")}`,
  ].filter((value): value is string => Boolean(value));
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
    .lineGap(0)
    .text(pdfText(items.map((item) => item.label).join(separator)), 36, document.y, {
      align: "center",
      width: available,
    });
}

function sectionTitle(document: PDFKit.PDFDocument, title: string, firstBlockHeight = 0) {
  const topGap = isPageTop(document) ? 0 : 9;
  const titleHeight = 22;
  ensurePageSpace(document, topGap + titleHeight + firstBlockHeight);
  if (!isPageTop(document)) document.y += topGap;
  document
    .fillColor("#111111")
    .font("Helvetica-Bold")
    .fontSize(10.5)
    .lineGap(0)
    .text(pdfText(title).toUpperCase(), CONTENT_LEFT, document.y, {
      characterSpacing: 0.45,
      width: CONTENT_WIDTH,
    });
  const ruleY = document.y + 1;
  document
    .strokeColor("#111111")
    .lineWidth(0.65)
    .moveTo(CONTENT_LEFT, ruleY)
    .lineTo(CONTENT_LEFT + CONTENT_WIDTH, ruleY)
    .stroke();
  document.y = ruleY + 5;
}

function writeHighlights(document: PDFKit.PDFDocument, value: string) {
  const lines = highlightLines(value);
  if (lines.length <= 1) {
    document
      .font("Helvetica")
      .fontSize(9.2)
      .lineGap(1.2)
      .text(pdfText(lines[0] ?? ""), { width: CONTENT_WIDTH });
    return;
  }
  for (const line of lines) {
    document
      .font("Helvetica")
      .fontSize(9.2)
      .text(`-  ${pdfText(line)}`, 45, document.y, {
        lineGap: 1.2,
        width: 531,
      });
  }
}

function ensurePageSpace(document: PDFKit.PDFDocument, minimum: number) {
  const remaining = remainingPageSpace(document);
  if (remaining < minimum) document.addPage();
}

function ensureEntrySpace(
  document: PDFKit.PDFDocument,
  requiredHeight: number,
  repeatedSectionTitle: string,
) {
  if (remainingPageSpace(document) >= requiredHeight) return;
  document.addPage();
  sectionTitle(document, repeatedSectionTitle, requiredHeight);
}

function remainingPageSpace(document: PDFKit.PDFDocument) {
  return document.page.height - PAGE_BOTTOM - document.y;
}

function isPageTop(document: PDFKit.PDFDocument) {
  return document.y <= document.page.margins.top + 1;
}

function measureText(
  document: PDFKit.PDFDocument,
  value: string,
  font: string,
  size: number,
  width = CONTENT_WIDTH,
  lineGap = 0,
) {
  document.font(font).fontSize(size).lineGap(lineGap);
  return document.heightOfString(pdfText(value), { lineGap, width });
}

function measureHighlights(document: PDFKit.PDFDocument, value: string) {
  const lines = highlightLines(value);
  if (lines.length <= 1)
    return measureText(document, lines[0] ?? "", "Helvetica", 9.2, CONTENT_WIDTH, 1.2);
  return lines.reduce(
    (height, line) => height + measureText(document, `-  ${line}`, "Helvetica", 9.2, 531, 1.2),
    0,
  );
}

function highlightLines(value: string) {
  return value
    .split(/\n+/)
    .map((line) => line.trim().replace(/^[-*•]\s*/, ""))
    .filter(Boolean);
}

function pdfText(value: string) {
  const normalized = value
    .normalize("NFC")
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/[\u00a0\u202f]/g, " ")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\u2026/g, "...");
  return Array.from(normalized)
    .filter((character) => {
      const codePoint = character.codePointAt(0) ?? 0;
      return codePoint === 9 || codePoint === 10 || codePoint === 13 || codePoint >= 32;
    })
    .filter((character) => character.codePointAt(0) !== 127)
    .join("");
}

function formatPeriod(
  experience: { current: boolean; endDate: string; startDate: string },
  locale: ContentLocale,
) {
  const monthYear = (value: string) => {
    if (!value) return "-";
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
