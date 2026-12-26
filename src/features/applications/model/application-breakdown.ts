import { LOCALE_LABELS } from "~/core/lib/locales";
import { OPPORTUNITY_TYPE_LABELS } from "~/features/opportunities/model/opportunity-labels";

import type { ApplicationFilter } from "../application.contracts";
import {
  APPLICATION_PRIORITY_LABELS,
  APPLICATION_PRIORITY_ORDER,
  APPLICATION_STATUS_LABELS,
  APPLICATION_STATUS_ORDER,
} from "./application-labels";
import type { ApplicationListItem } from "./application-list-item";

export type BreakdownDimension = "locale" | "organization" | "priority" | "progress" | "type";

export type BreakdownRow = { count: number; key: string; label: string };

export type StatusRow = BreakdownRow & {
  /** How the applications of the status split, in the order of `segments`. */
  segments: BreakdownRow[];
};

const progressLabels: Record<string, string> = {
  complete: "Complete",
  "in-progress": "In progress",
  "not-started": "Not started",
};

const dimensionLabels: Record<BreakdownDimension, Record<string, string>> = {
  locale: LOCALE_LABELS,
  organization: {},
  priority: APPLICATION_PRIORITY_LABELS,
  progress: progressLabels,
  type: OPPORTUNITY_TYPE_LABELS,
};

/** How many applications share each value of a dimension, largest first. */
export function countByDimension(
  applications: readonly ApplicationListItem[],
  dimension: BreakdownDimension,
): BreakdownRow[] {
  const counts = new Map<string, number>();

  for (const application of applications) {
    const value = dimensionValue(application, dimension);

    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  return [...counts]
    .map(([key, count]) => ({ count, key, label: dimensionLabels[dimension][key] ?? key }))
    .sort((left, right) => right.count - left.count || left.label.localeCompare(right.label));
}

/** The statuses that hold an application, each split by a dimension. */
export function countByStatus(
  applications: readonly ApplicationListItem[],
  dimension: BreakdownDimension,
): StatusRow[] {
  return APPLICATION_STATUS_ORDER.flatMap((status) => {
    const matching = applications.filter((application) => application.status === status);

    return matching.length > 0
      ? [
          {
            count: matching.length,
            key: status,
            label: APPLICATION_STATUS_LABELS[status],
            segments: countByDimension(matching, dimension),
          },
        ]
      : [];
  });
}

/** The values of a dimension in a fixed order, so that a value keeps its color from one status to the next. */
export function dimensionValues(
  applications: readonly ApplicationListItem[],
  dimension: BreakdownDimension,
): readonly string[] {
  return dimension === "priority"
    ? APPLICATION_PRIORITY_ORDER
    : countByDimension(applications, dimension).map(({ key }) => key);
}

/** The filter that keeps only the applications counted in one row. */
export function breakdownFilter(dimension: BreakdownDimension, key: string): ApplicationFilter {
  if (dimension !== "progress") {
    return { columnId: dimension, operator: "is any of", type: "option", values: [key] };
  }

  if (key === "in-progress") {
    return { columnId: "completion", operator: "is between", type: "number", values: [1, 99] };
  }

  return {
    columnId: "completion",
    operator: "is",
    type: "number",
    values: [key === "complete" ? 100 : 0],
  };
}

function dimensionValue(application: ApplicationListItem, dimension: BreakdownDimension): string {
  if (dimension !== "progress") {
    return application[dimension];
  }

  if (application.completion === 0) {
    return "not-started";
  }

  return application.completion === 100 ? "complete" : "in-progress";
}
