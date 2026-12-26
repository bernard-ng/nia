import type { ContentLocale } from "~/core/api/contracts";

export const LOCALE_LABELS = {
  en: "English",
  fr: "French",
} satisfies Record<ContentLocale, string>;

export const localeOptions = [
  { label: LOCALE_LABELS.en, value: "en" },
  { label: LOCALE_LABELS.fr, value: "fr" },
] as const;
