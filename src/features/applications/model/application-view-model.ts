import type { ContentLocale } from "~/core/api/contracts";
import type {
  ApplicationPriority,
  ApplicationStatus,
  ApplicationSummary,
} from "~/features/applications/application.contracts";
import type { OpportunityType } from "~/features/opportunities/opportunity.contracts";

export const APPLICATION_TABS = ["all", "preparing", "submitted"] as const;
export type ApplicationTab = (typeof APPLICATION_TABS)[number];

export const APPLICATION_VIEWS = ["list", "board"] as const;
export type ApplicationView = (typeof APPLICATION_VIEWS)[number];

export type ApplicationOptionFilterColumn =
  | "status"
  | "priority"
  | "type"
  | "organization"
  | "locale";
export type ApplicationDateFilterColumn = "deadline";
export type ApplicationNumberFilterColumn = "completion";
export type ApplicationTextFilterColumn = "nextAction";
export type ApplicationFilterColumn =
  | ApplicationOptionFilterColumn
  | ApplicationDateFilterColumn
  | ApplicationNumberFilterColumn
  | ApplicationTextFilterColumn;

export type ApplicationFilter =
  | {
      columnId: ApplicationOptionFilterColumn;
      type: "option";
      operator: "is" | "is not" | "is any of" | "is none of";
      values: string[];
    }
  | {
      columnId: ApplicationDateFilterColumn;
      type: "date";
      operator:
        | "is"
        | "is not"
        | "is before"
        | "is on or after"
        | "is after"
        | "is on or before"
        | "is between"
        | "is not between";
      values: string[];
    }
  | {
      columnId: ApplicationNumberFilterColumn;
      type: "number";
      operator:
        | "is"
        | "is not"
        | "is less than"
        | "is greater than or equal to"
        | "is greater than"
        | "is less than or equal to"
        | "is between"
        | "is not between";
      values: number[];
    }
  | {
      columnId: ApplicationTextFilterColumn;
      type: "text";
      operator: "contains" | "does not contain";
      values: string[];
    };

export type ApplicationViewSearch = {
  q: string;
  tab: ApplicationTab;
  view: ApplicationView;
  filters: ApplicationFilter[];
};

export type ApplicationGrouping =
  | "status"
  | "priority"
  | "organization"
  | "type"
  | "locale"
  | "none";
export type ApplicationOrdering = "priority" | "deadline" | "title" | "progress";
export type CompletedApplicationsFilter = "all" | "none";
export type ApplicationDisplayProperty =
  | "id"
  | "status"
  | "priority"
  | "organization"
  | "type"
  | "locale"
  | "deadline"
  | "progress"
  | "nextAction";
export type ApplicationPanel = "insights" | "breakdown";
export type ApplicationBreakdownTab =
  | "priorities"
  | "types"
  | "locales"
  | "organizations"
  | "progress";

export const APPLICATION_DISPLAY_PROPERTIES: ReadonlyArray<{
  key: ApplicationDisplayProperty;
  label: string;
}> = [
  { key: "id", label: "ID" },
  { key: "status", label: "Status" },
  { key: "priority", label: "Priority" },
  { key: "organization", label: "Organization" },
  { key: "type", label: "Type" },
  { key: "locale", label: "Language" },
  { key: "deadline", label: "Due date" },
  { key: "progress", label: "Progress" },
  { key: "nextAction", label: "Next action" },
];

export const DEFAULT_APPLICATION_DISPLAY_PROPERTIES: Record<ApplicationDisplayProperty, boolean> = {
  deadline: true,
  id: true,
  locale: true,
  nextAction: false,
  organization: true,
  priority: true,
  progress: true,
  status: true,
  type: true,
};

export interface ApplicationIssue extends ApplicationSummary {
  identifier: string;
  completion: number;
}

export type ApplicationGroup = {
  id: string;
  name: string;
  color: string;
  applications: ApplicationIssue[];
};

export const APPLICATION_STATUS_ORDER: ApplicationStatus[] = [
  "preparing",
  "submitted",
  "under_review",
  "interview",
  "offer",
  "accepted",
  "rejected",
  "withdrawn",
];

export const APPLICATION_STATUS_META: Record<ApplicationStatus, { name: string; color: string }> = {
  accepted: { color: "#4cb782", name: "Accepted" },
  interview: { color: "#26b5ce", name: "Interview" },
  offer: { color: "#f2994a", name: "Offer" },
  preparing: { color: "#facc15", name: "Preparing" },
  rejected: { color: "#eb5757", name: "Rejected" },
  submitted: { color: "#5e6ad2", name: "Submitted" },
  under_review: { color: "#22c55e", name: "Under review" },
  withdrawn: { color: "#95a2b3", name: "Withdrawn" },
};

export const APPLICATION_PRIORITY_ORDER: ApplicationPriority[] = [
  "urgent",
  "high",
  "medium",
  "low",
];
export const APPLICATION_PRIORITY_META: Record<
  ApplicationPriority,
  { name: string; color: string }
> = {
  high: { color: "#f2994a", name: "High" },
  low: { color: "#4cb782", name: "Low" },
  medium: { color: "#facc15", name: "Medium" },
  urgent: { color: "#eb5757", name: "Urgent" },
};

export function getApplicationCompletion(application: ApplicationSummary): number {
  if (application.requirementCount <= 0) return 0;
  return Math.round((application.completedRequirements / application.requirementCount) * 100);
}

export function getApplicationIdentifier(id: string): string {
  let hash = 0;
  for (const character of id) hash = (hash * 31 + character.charCodeAt(0)) % 900;
  return `NIA-${String(hash + 100).padStart(3, "0")}`;
}

export function toApplicationIssue(application: ApplicationSummary): ApplicationIssue {
  return {
    ...application,
    completion: getApplicationCompletion(application),
    identifier: getApplicationIdentifier(application.id),
  };
}

export function toApplicationIssues(applications: ApplicationSummary[]): ApplicationIssue[] {
  return applications.map(toApplicationIssue);
}

/** Stable hydration key covering every field rendered by the applications view. */
export function getApplicationSourceKey(applications: ApplicationSummary[]): string {
  return JSON.stringify(
    applications.map((application) => [
      application.id,
      application.title,
      application.organization,
      application.type,
      application.status,
      application.priority,
      application.opportunityId,
      application.locale,
      application.deadline,
      application.completedRequirements,
      application.requirementCount,
      application.nextAction,
      application.accent,
    ]),
  );
}

export function applyApplicationTab(
  applications: ApplicationIssue[],
  tab: ApplicationTab,
): ApplicationIssue[] {
  if (tab === "all") return applications;
  return applications.filter((application) => application.status === tab);
}

function optionValue(application: ApplicationIssue, column: ApplicationOptionFilterColumn): string {
  return application[column];
}

function matchesApplicationFilter(
  application: ApplicationIssue,
  filter: ApplicationFilter,
): boolean {
  if (filter.type === "option") {
    if (filter.values.length === 0) return true;
    const matches = filter.values.includes(optionValue(application, filter.columnId));
    return filter.operator === "is" || filter.operator === "is any of" ? matches : !matches;
  }

  if (filter.type === "date") {
    const deadline = application.deadline;
    const expected = filter.values[0];
    if (!deadline || !expected) return false;
    const end = filter.values[1];
    if (filter.operator === "is") return deadline === expected;
    if (filter.operator === "is not") return deadline !== expected;
    if (filter.operator === "is before") return deadline < expected;
    if (filter.operator === "is on or after") return deadline >= expected;
    if (filter.operator === "is after") return deadline > expected;
    if (filter.operator === "is on or before") return deadline <= expected;
    if (!end) return true;
    const between = deadline >= expected && deadline <= end;
    return filter.operator === "is between" ? between : !between;
  }

  if (filter.type === "number") {
    const expected = filter.values[0];
    if (!Number.isFinite(expected)) return true;
    if (filter.operator === "is") return application.completion === expected;
    if (filter.operator === "is not") return application.completion !== expected;
    if (filter.operator === "is less than") return application.completion < expected;
    if (filter.operator === "is greater than or equal to")
      return application.completion >= expected;
    if (filter.operator === "is greater than") return application.completion > expected;
    if (filter.operator === "is less than or equal to") return application.completion <= expected;
    const end = filter.values[1];
    if (!Number.isFinite(end)) return true;
    const between = application.completion >= expected && application.completion <= end;
    return filter.operator === "is between" ? between : !between;
  }

  const value = application.nextAction.trim().toLocaleLowerCase();
  const expected = (filter.values[0] ?? "").trim().toLocaleLowerCase();
  if (!expected) return true;
  if (filter.operator === "contains") return value.includes(expected);
  return !value.includes(expected);
}

export function applyApplicationFilters(
  applications: ApplicationIssue[],
  filters: ApplicationFilter[],
): ApplicationIssue[] {
  if (filters.length === 0) return applications;
  return applications.filter((application) =>
    filters.every((filter) => matchesApplicationFilter(application, filter)),
  );
}

const completedApplicationStatuses = new Set<ApplicationStatus>([
  "accepted",
  "rejected",
  "withdrawn",
]);

export function applyCompletedApplications(
  applications: ApplicationIssue[],
  completed: CompletedApplicationsFilter,
): ApplicationIssue[] {
  if (completed === "all") return applications;
  return applications.filter(
    (application) => !completedApplicationStatuses.has(application.status),
  );
}

export function applyApplicationSearch(
  applications: ApplicationIssue[],
  query: string,
): ApplicationIssue[] {
  const normalized = query.trim().toLocaleLowerCase();
  if (!normalized) return applications;
  return applications.filter((application) =>
    `${application.identifier} ${application.title} ${application.organization} ${application.type} ${application.priority} ${application.locale} ${application.nextAction}`
      .toLocaleLowerCase()
      .includes(normalized),
  );
}

export function sortApplications(
  applications: ApplicationIssue[],
  ordering: ApplicationOrdering,
): ApplicationIssue[] {
  return [...applications].sort((left, right) => {
    if (ordering === "priority")
      return (
        APPLICATION_PRIORITY_ORDER.indexOf(left.priority) -
        APPLICATION_PRIORITY_ORDER.indexOf(right.priority)
      );
    if (ordering === "deadline")
      return (left.deadline ?? "9999-12-31").localeCompare(right.deadline ?? "9999-12-31");
    if (ordering === "progress") return right.completion - left.completion;
    return left.title.localeCompare(right.title);
  });
}

function groupingValue(
  application: ApplicationIssue,
  grouping: Exclude<ApplicationGrouping, "none">,
): string {
  return application[grouping];
}

function groupPresentation(
  grouping: ApplicationGrouping,
  value: string,
): { name: string; color: string } {
  if (grouping === "status") return APPLICATION_STATUS_META[value as ApplicationStatus];
  if (grouping === "priority") return APPLICATION_PRIORITY_META[value as ApplicationPriority];
  if (grouping === "locale")
    return { color: value === "fr" ? "#facc15" : "#5e6ad2", name: value.toUpperCase() };
  if (grouping === "type")
    return { color: "#9333ea", name: value.charAt(0).toUpperCase() + value.slice(1) };
  if (grouping === "organization") return { color: "#8f9299", name: value };
  return { color: "#8f9299", name: "All applications" };
}

export function groupApplications(
  applications: ApplicationIssue[],
  grouping: ApplicationGrouping,
): ApplicationGroup[] {
  if (grouping === "none")
    return [{ id: "all", ...groupPresentation(grouping, "all"), applications }];

  const values =
    grouping === "status"
      ? APPLICATION_STATUS_ORDER
      : grouping === "priority"
        ? APPLICATION_PRIORITY_ORDER
        : [
            ...new Set(applications.map((application) => groupingValue(application, grouping))),
          ].sort();

  return values.map((value) => ({
    id: value,
    ...groupPresentation(grouping, value),
    applications: applications.filter(
      (application) => groupingValue(application, grouping) === value,
    ),
  }));
}

export function getApplicationFilterOptions(
  applications: ApplicationIssue[],
  column: ApplicationOptionFilterColumn,
): string[] {
  if (column === "status") return APPLICATION_STATUS_ORDER;
  if (column === "priority") return APPLICATION_PRIORITY_ORDER;
  if (column === "type")
    return [
      ...new Set(applications.map((application) => application.type)),
    ].sort() as OpportunityType[];
  if (column === "locale")
    return [
      ...new Set(applications.map((application) => application.locale)),
    ].sort() as ContentLocale[];
  return [...new Set(applications.map((application) => application.organization))].sort();
}
