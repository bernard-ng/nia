import type { ApplicationFilter } from "../application.contracts";
import type { ApplicationListItem } from "./application-list-item";

export type OptionFilter = Extract<ApplicationFilter, { type: "option" }>;
export type OptionFilterColumn = OptionFilter["columnId"];
export type ApplicationFilterColumn = ApplicationFilter["columnId"];

const rangeOperators = [
  "is",
  "is not",
  "is between",
  "is not between",
] as const satisfies readonly Extract<ApplicationFilter, { type: "date" }>["operator"][];

const filterOperators = {
  date: ["is before", "is on or before", "is after", "is on or after", ...rangeOperators],
  number: [
    "is less than",
    "is less than or equal to",
    "is greater than",
    "is greater than or equal to",
    ...rangeOperators,
  ],
  option: ["is any of", "is none of"],
  text: ["contains", "does not contain"],
} as const;

export const APPLICATION_FILTER_TITLES = {
  completion: "Progress",
  deadline: "Deadline",
  locale: "Language",
  nextAction: "Next action",
  organization: "Organization",
  priority: "Priority",
  status: "Status",
  type: "Type",
} satisfies Record<ApplicationFilterColumn, string>;

/** The relations a filter can take, by the kind of its column. */
export function operatorsFor(filter: ApplicationFilter): readonly string[] {
  return filterOperators[filter.type];
}

/** One value reads "is"; "is any of" says the same with several. */
export function operatorLabel(filter: ApplicationFilter) {
  if (filter.type !== "option" || filter.values.length > 1) {
    return filter.operator;
  }

  return isExcluding(filter) ? "is not" : "is";
}

/** Changes the relation, and gives a range the second bound it needs. */
export function withOperator(filter: ApplicationFilter, operator: string): ApplicationFilter {
  const next = { ...filter, operator } as ApplicationFilter;

  if (next.type !== "date" && next.type !== "number") {
    return next;
  }

  const [first] = next.values;
  const values = operator.includes("between")
    ? [first, next.values[1] ?? first]
    : next.values.slice(0, 1);

  return { ...next, values } as ApplicationFilter;
}

/** Puts a filter in force. A column has one filter: the new one replaces it. */
export function replaceFilter(
  filters: readonly ApplicationFilter[],
  filter: ApplicationFilter,
): ApplicationFilter[] {
  const isKnown = filters.some(({ columnId }) => columnId === filter.columnId);

  return isKnown
    ? filters.map((current) => (current.columnId === filter.columnId ? filter : current))
    : [...filters, filter];
}

export function removeFilter(
  filters: readonly ApplicationFilter[],
  columnId: ApplicationFilterColumn,
): ApplicationFilter[] {
  return filters.filter((filter) => filter.columnId !== columnId);
}

/** Adds or removes one value of an option filter. A filter without a value goes away. */
export function toggleOption(
  filters: readonly ApplicationFilter[],
  columnId: OptionFilterColumn,
  value: string,
): ApplicationFilter[] {
  const current = optionFilter(filters, columnId);
  const values = current?.values.includes(value)
    ? current.values.filter((candidate) => candidate !== value)
    : [...(current?.values ?? []), value];

  if (values.length === 0) {
    return removeFilter(filters, columnId);
  }

  return replaceFilter(filters, {
    columnId,
    operator: current && isExcluding(current) ? "is none of" : "is any of",
    type: "option",
    values,
  });
}

export function optionFilter(
  filters: readonly ApplicationFilter[],
  columnId: OptionFilterColumn,
): OptionFilter | undefined {
  return filters.find(
    (filter): filter is OptionFilter => filter.type === "option" && filter.columnId === columnId,
  );
}

export function applyApplicationFilters(
  applications: readonly ApplicationListItem[],
  filters: readonly ApplicationFilter[],
) {
  return applications.filter((application) =>
    filters.every((filter) => matchesFilter(application, filter)),
  );
}

function matchesFilter(application: ApplicationListItem, filter: ApplicationFilter): boolean {
  switch (filter.type) {
    case "option": {
      if (filter.values.length === 0) {
        return true;
      }

      return filter.values.includes(application[filter.columnId]) !== isExcluding(filter);
    }
    case "date": {
      return application.deadline !== null && matchesRange(application.deadline, filter);
    }
    case "number": {
      return matchesRange(application.completion, filter);
    }
    case "text": {
      const isFound = application.nextAction
        .toLocaleLowerCase()
        .includes((filter.values[0] ?? "").trim().toLocaleLowerCase());

      return isFound === (filter.operator === "contains");
    }
  }
}

function isExcluding(filter: OptionFilter) {
  return filter.operator === "is not" || filter.operator === "is none of";
}

/** ISO days compare like numbers. */
function matchesRange<Value extends number | string>(
  value: Value,
  { operator, values: [expected, end] }: { operator: string; values: Value[] },
) {
  switch (operator) {
    case "is":
      return value === expected;
    case "is not":
      return value !== expected;
    case "is before":
    case "is less than":
      return value < expected;
    case "is on or before":
    case "is less than or equal to":
      return value <= expected;
    case "is after":
    case "is greater than":
      return value > expected;
    case "is on or after":
    case "is greater than or equal to":
      return value >= expected;
    default: {
      if (end === undefined) {
        return true;
      }

      return (value >= expected && value <= end) === (operator === "is between");
    }
  }
}
