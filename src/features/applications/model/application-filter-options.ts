import { LOCALE_LABELS } from "~/core/lib/locales";
import { OPPORTUNITY_TYPE_LABELS } from "~/features/opportunities/model/opportunity-labels";

import type { OptionFilterColumn } from "./application-filters";
import {
  APPLICATION_PRIORITY_LABELS,
  APPLICATION_PRIORITY_ORDER,
  APPLICATION_STATUS_LABELS,
  APPLICATION_STATUS_ORDER,
} from "./application-labels";
import type { ApplicationListItem } from "./application-list-item";

type FilterOption = { label: string; value: string };

const labels: Record<OptionFilterColumn, Record<string, string>> = {
  locale: LOCALE_LABELS,
  organization: {},
  priority: APPLICATION_PRIORITY_LABELS,
  status: APPLICATION_STATUS_LABELS,
  type: OPPORTUNITY_TYPE_LABELS,
};

export function filterOptionLabel(columnId: OptionFilterColumn, value: string) {
  return labels[columnId][value] ?? value;
}

/** Statuses and priorities are always the same. The other values are those in use. */
export function filterOptions(
  columnId: OptionFilterColumn,
  applications: readonly ApplicationListItem[],
): FilterOption[] {
  return optionValues(columnId, applications).map((value) => ({
    label: filterOptionLabel(columnId, value),
    value,
  }));
}

function optionValues(
  columnId: OptionFilterColumn,
  applications: readonly ApplicationListItem[],
): readonly string[] {
  if (columnId === "status") {
    return APPLICATION_STATUS_ORDER;
  }

  if (columnId === "priority") {
    return APPLICATION_PRIORITY_ORDER;
  }

  return [...new Set(applications.map((application) => application[columnId]))].sort();
}
