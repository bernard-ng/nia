import { type Sheet, createSheet } from "~/core/lib/files/workbook";
import { LOCALE_LABELS } from "~/core/lib/locales";

import type { OpportunitySummary } from "../opportunity.contracts";
import { OPPORTUNITY_STATUS_LABELS, OPPORTUNITY_TYPE_LABELS } from "./opportunity-labels";

/** The columns of an opportunity in a file. An export has them all, so it can be imported. */
export const OPPORTUNITY_COLUMN_TITLES = {
  deadline: "Deadline",
  description: "Description",
  location: "Location",
  organization: "Organization",
  sourceLocale: "Language",
  status: "Status",
  title: "Title",
  type: "Type",
} as const;

export type OpportunityColumn = keyof typeof OPPORTUNITY_COLUMN_TITLES;

function opportunitySheet(opportunities: readonly OpportunitySummary[]): Sheet {
  const titles = OPPORTUNITY_COLUMN_TITLES;

  return createSheet("Opportunities", opportunities, [
    { title: titles.title, value: ({ title }) => title, width: 40 },
    { title: titles.organization, value: ({ organization }) => organization, width: 28 },
    { title: titles.type, value: ({ type }) => OPPORTUNITY_TYPE_LABELS[type], width: 14 },
    { title: titles.deadline, value: ({ deadline }) => deadline, width: 12 },
    { title: titles.location, value: ({ location }) => location, width: 28 },
    {
      title: titles.sourceLocale,
      value: ({ sourceLocale }) => LOCALE_LABELS[sourceLocale],
      width: 12,
    },
    { title: titles.status, value: ({ status }) => OPPORTUNITY_STATUS_LABELS[status], width: 10 },
    { title: titles.description, value: ({ description }) => description, width: 80 },
  ]);
}

export function opportunitiesExport(opportunities: readonly OpportunitySummary[]) {
  return {
    json: { opportunities, version: 1 },
    name: "nia-opportunities",
    sheets: [opportunitySheet(opportunities)],
  };
}
