import { LOCALE_LABELS } from "~/core/lib/locales";
import type { StatusTone } from "~/core/ui/components/status-dot";
import { OPPORTUNITY_TYPE_LABELS } from "~/features/opportunities/model/opportunity-labels";

import type { ApplicationSearch, ApplicationSummary } from "../application.contracts";
import { applyApplicationFilters } from "./application-filters";
import {
  APPLICATION_PRIORITY_LABELS,
  APPLICATION_PRIORITY_ORDER,
  APPLICATION_STATUS_LABELS,
  APPLICATION_STATUS_ORDER,
  APPLICATION_STATUS_TONES,
  isClosedStatus,
} from "./application-labels";
import { type ApplicationListItem, toApplicationListItem } from "./application-list-item";

export type ApplicationGrouping =
  | "locale"
  | "none"
  | "organization"
  | "priority"
  | "status"
  | "type";

export type ApplicationOrdering = "deadline" | "priority" | "progress" | "title";

export type ApplicationDisplay = {
  grouping: ApplicationGrouping;
  ordering: ApplicationOrdering;
  showClosed: boolean;
  showEmptyGroups: boolean;
};

export type ApplicationGroup = {
  applications: ApplicationListItem[];
  id: string;
  name: string;
  /** Set for the groups of a status. */
  tone?: StatusTone;
};

export type ApplicationsView = {
  groups: ApplicationGroup[];
  /** The applications of the tab that the search and the filters leave out. */
  hiddenCount: number;
  /** Every application of the tab. */
  scope: ApplicationListItem[];
  /** What the search and the filters leave. */
  visible: ApplicationListItem[];
};

/** What the applications page shows: the tab, then the search and the filters, then the order and the groups. */
export function createApplicationsView(
  applications: readonly ApplicationSummary[],
  search: ApplicationSearch,
  display: ApplicationDisplay,
): ApplicationsView {
  const scope = applications
    .map(toApplicationListItem)
    .filter(({ status }) => search.tab === "all" || status === search.tab)
    .filter(({ status }) => display.showClosed || !isClosedStatus(status));
  const found = applyApplicationFilters(searchApplications(scope, search.q), search.filters);
  const visible = sortApplications(found, display.ordering);
  const groups = groupValues(scope, display.grouping).map((value) => ({
    ...describeGroup(display.grouping, value),
    applications: visible.filter(
      (application) => groupValue(application, display.grouping) === value,
    ),
  }));

  return {
    groups: groups.filter((group) => display.showEmptyGroups || group.applications.length > 0),
    hiddenCount: scope.length - visible.length,
    scope,
    visible,
  };
}

function searchApplications(applications: readonly ApplicationListItem[], query: string) {
  const words = query.trim().toLocaleLowerCase();

  return applications.filter((application) =>
    [
      application.identifier,
      application.title,
      application.organization,
      application.type,
      application.priority,
      application.locale,
      application.nextAction,
    ]
      .join(" ")
      .toLocaleLowerCase()
      .includes(words),
  );
}

const comparators: Record<
  ApplicationOrdering,
  (left: ApplicationListItem, right: ApplicationListItem) => number
> = {
  // An application without a deadline comes last.
  deadline: (left, right) =>
    (left.deadline ?? "9999-12-31").localeCompare(right.deadline ?? "9999-12-31"),
  priority: (left, right) =>
    APPLICATION_PRIORITY_ORDER.indexOf(left.priority) -
    APPLICATION_PRIORITY_ORDER.indexOf(right.priority),
  progress: (left, right) => right.completion - left.completion,
  title: (left, right) => left.title.localeCompare(right.title),
};

function sortApplications(
  applications: readonly ApplicationListItem[],
  ordering: ApplicationOrdering,
) {
  return [...applications].sort(comparators[ordering]);
}

const singleGroup = "all";

function groupValue(application: ApplicationListItem, grouping: ApplicationGrouping): string {
  return grouping === "none" ? singleGroup : application[grouping];
}

function groupValues(
  applications: readonly ApplicationListItem[],
  grouping: ApplicationGrouping,
): readonly string[] {
  if (grouping === "status") {
    return APPLICATION_STATUS_ORDER;
  }

  if (grouping === "priority") {
    return APPLICATION_PRIORITY_ORDER;
  }

  return [...new Set(applications.map((application) => groupValue(application, grouping)))].sort();
}

function describeGroup(grouping: ApplicationGrouping, value: string) {
  const labels: Record<ApplicationGrouping, Record<string, string>> = {
    locale: LOCALE_LABELS,
    none: { [singleGroup]: "All applications" },
    organization: {},
    priority: APPLICATION_PRIORITY_LABELS,
    status: APPLICATION_STATUS_LABELS,
    type: OPPORTUNITY_TYPE_LABELS,
  };
  const tones: Record<string, StatusTone> = grouping === "status" ? APPLICATION_STATUS_TONES : {};

  return { id: value, name: labels[grouping][value] ?? value, tone: tones[value] };
}
