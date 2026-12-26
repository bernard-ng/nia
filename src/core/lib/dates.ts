import type { ContentLocale } from "~/core/api/contracts";

const presentLabels = { en: "Present", fr: "Aujourd’hui" } satisfies Record<ContentLocale, string>;

/** Days are stored without a time: they are read in UTC, so no time zone moves them. */
function formatIsoDay(
  day: string,
  options: Intl.DateTimeFormatOptions,
  locale: ContentLocale = "en",
) {
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "fr-FR", {
    ...options,
    timeZone: "UTC",
  }).format(new Date(`${day.slice(0, 10)}T00:00:00Z`));
}

export function formatDay(day: string) {
  return formatIsoDay(day, { day: "numeric", month: "short", year: "numeric" });
}

export function formatShortDay(day: string) {
  return formatIsoDay(day, { day: "numeric", month: "short" });
}

export function formatMonth(day: string, locale: ContentLocale = "en") {
  return formatIsoDay(day, { month: "short", year: "numeric" }, locale);
}

type Period = { current: boolean; endDate: string; startDate: string };

/** "Jan 2024 – Present". A period without any date is an empty string. */
export function formatPeriod(
  { current, endDate, startDate }: Period,
  locale: ContentLocale = "en",
) {
  const end = current ? presentLabels[locale] : endDate && formatMonth(endDate, locale);

  return [startDate && formatMonth(startDate, locale), end].filter(Boolean).join(" – ");
}

export function toIsoDay(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function todayIsoDay() {
  return toIsoDay(new Date());
}

export function addDays(day: string, count: number) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);

  return toIsoDay(date);
}
