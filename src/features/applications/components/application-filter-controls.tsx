import {
  ArrowRightIcon,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronRightIcon,
  FilterIcon,
  FilterXIcon,
  Gauge,
  Languages,
  ListTodo,
  type LucideIcon,
  Signal,
  Tag,
  X,
} from "lucide-react";
import {
  type Dispatch,
  type ReactNode,
  type SetStateAction,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import type { ContentLocale } from "~/core/api/contracts";
import { Button } from "~/core/components/ui/button";
import { Checkbox } from "~/core/components/ui/checkbox";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "~/core/components/ui/command";
import { Input } from "~/core/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "~/core/components/ui/popover";
import { Separator } from "~/core/components/ui/separator";
import { cn } from "~/core/lib/utils";
import type {
  ApplicationPriority,
  ApplicationStatus,
  ApplicationSummary,
} from "~/features/applications/application.contracts";
import { ApplicationPriorityIcon } from "~/features/applications/components/application-priority-icon";
import type {
  ApplicationFilter,
  ApplicationFilterColumn as ApplicationFilterColumnId,
} from "~/features/applications/model/application-view-model";
import {
  APPLICATION_PRIORITY_META,
  APPLICATION_PRIORITY_ORDER,
} from "~/features/applications/model/application-view-model";
import type { OpportunityType } from "~/features/opportunities/opportunity.contracts";

type ApplicationOptionFilterOperator = Extract<ApplicationFilter, { type: "option" }>["operator"];
type ApplicationTextFilterOperator = Extract<ApplicationFilter, { type: "text" }>["operator"];
type ApplicationDateFilterOperator = Extract<ApplicationFilter, { type: "date" }>["operator"];
type ApplicationNumberFilterOperator = Extract<ApplicationFilter, { type: "number" }>["operator"];

export type ApplicationFilterControlProps = {
  applications: ApplicationSummary[];
  filters: ApplicationFilter[];
  onFiltersChange: Dispatch<SetStateAction<ApplicationFilter[]>>;
};

type FilterOption = {
  value: string;
  label: string;
  icon?: ReactNode;
  count?: number;
};

type FilterColumn = {
  id: ApplicationFilterColumnId;
  type: ApplicationFilter["type"];
  displayName: string;
  icon: LucideIcon;
  options?: FilterOption[];
};

const STATUS_META: Record<ApplicationStatus, { label: string; color: string }> = {
  accepted: { color: "#4cb782", label: "Accepted" },
  interview: { color: "#26b5ce", label: "Interview" },
  offer: { color: "#f2994a", label: "Offer" },
  preparing: { color: "#facc15", label: "Preparing" },
  rejected: { color: "#eb5757", label: "Rejected" },
  submitted: { color: "#5e6ad2", label: "Submitted" },
  under_review: { color: "#8b5cf6", label: "Under review" },
  withdrawn: { color: "#95a2b3", label: "Withdrawn" },
};

const TYPE_LABELS: Record<OpportunityType, string> = {
  conference: "Conference",
  fellowship: "Fellowship",
  grant: "Grant",
  job: "Job",
  programme: "Programme",
  scholarship: "Scholarship",
  university: "University",
};

const LOCALE_LABELS: Record<ContentLocale, string> = { en: "English", fr: "French" };

const OPTION_OPERATORS: ApplicationOptionFilterOperator[] = [
  "is",
  "is not",
  "is any of",
  "is none of",
];
const TEXT_OPERATORS: ApplicationTextFilterOperator[] = ["contains", "does not contain"];
const DATE_OPERATORS: ApplicationDateFilterOperator[] = [
  "is",
  "is not",
  "is before",
  "is on or after",
  "is after",
  "is on or before",
  "is between",
  "is not between",
];
const NUMBER_OPERATORS: ApplicationNumberFilterOperator[] = [
  "is",
  "is not",
  "is less than",
  "is greater than or equal to",
  "is greater than",
  "is less than or equal to",
  "is between",
  "is not between",
];

function ColoredDot({ color }: { color: string }) {
  return <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />;
}

function countValues(values: string[]) {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return counts;
}

function createColumns(applications: ApplicationSummary[]): FilterColumn[] {
  const statusCounts = countValues(applications.map((application) => application.status));
  const typeCounts = countValues(applications.map((application) => application.type));
  const priorityCounts = countValues(applications.map((application) => application.priority));
  const organizationCounts = countValues(
    applications.map((application) => application.organization),
  );
  const localeCounts = countValues(applications.map((application) => application.locale));

  return [
    {
      displayName: "Status",
      icon: CheckCircle2,
      id: "status",
      options: (Object.keys(STATUS_META) as ApplicationStatus[]).map((value) => ({
        count: statusCounts.get(value) ?? 0,
        icon: <ColoredDot color={STATUS_META[value].color} />,
        label: STATUS_META[value].label,
        value,
      })),
      type: "option",
    },
    {
      displayName: "Priority",
      icon: Signal,
      id: "priority",
      options: APPLICATION_PRIORITY_ORDER.map((value: ApplicationPriority) => ({
        count: priorityCounts.get(value) ?? 0,
        icon: <ApplicationPriorityIcon className="size-4 text-muted-foreground" priority={value} />,
        label: APPLICATION_PRIORITY_META[value].name,
        value,
      })),
      type: "option",
    },
    {
      displayName: "Opportunity type",
      icon: BriefcaseBusiness,
      id: "type",
      options: (Object.keys(TYPE_LABELS) as OpportunityType[]).map((value) => ({
        count: typeCounts.get(value) ?? 0,
        icon: <Tag className="size-4 text-muted-foreground" />,
        label: TYPE_LABELS[value],
        value,
      })),
      type: "option",
    },
    {
      displayName: "Organization",
      icon: Building2,
      id: "organization",
      options: [...organizationCounts.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([value, count]) => ({
          count,
          icon: <Building2 className="size-4 text-muted-foreground" />,
          label: value,
          value,
        })),
      type: "option",
    },
    {
      displayName: "Language",
      icon: Languages,
      id: "locale",
      options: (Object.keys(LOCALE_LABELS) as ContentLocale[]).map((value) => ({
        count: localeCounts.get(value) ?? 0,
        icon: <Languages className="size-4 text-muted-foreground" />,
        label: LOCALE_LABELS[value],
        value,
      })),
      type: "option",
    },
    { displayName: "Deadline", icon: CalendarDays, id: "deadline", type: "date" },
    { displayName: "Completion", icon: Gauge, id: "completion", type: "number" },
    { displayName: "Next action", icon: ListTodo, id: "nextAction", type: "text" },
  ];
}

function initialOperator(column: FilterColumn, valueCount = 1): ApplicationFilter["operator"] {
  if (column.type === "option") return valueCount > 1 ? "is any of" : "is";
  if (column.type === "date" || column.type === "number")
    return valueCount > 1 ? "is between" : "is";
  return "contains";
}

function makeFilter(column: FilterColumn, values: string[] | number[]): ApplicationFilter {
  if (column.type === "option")
    return {
      columnId: column.id as "status" | "priority" | "type" | "organization" | "locale",
      operator: initialOperator(column, values.length) as ApplicationOptionFilterOperator,
      type: "option",
      values: values as string[],
    };
  if (column.type === "date")
    return {
      columnId: "deadline",
      operator: initialOperator(column, values.length) as ApplicationDateFilterOperator,
      type: "date",
      values: values as string[],
    };
  if (column.type === "number")
    return {
      columnId: "completion",
      operator: initialOperator(column, values.length) as ApplicationNumberFilterOperator,
      type: "number",
      values: values as number[],
    };
  return { columnId: "nextAction", operator: "contains", type: "text", values: values as string[] };
}

function useFilterActions({
  filters,
  onFiltersChange,
}: Pick<ApplicationFilterControlProps, "filters" | "onFiltersChange">) {
  const setValues = (column: FilterColumn, values: string[] | number[]) => {
    onFiltersChange((previous) => {
      if (
        values.length === 0 ||
        (column.type === "text" && String(values[0] ?? "").trim() === "")
      ) {
        return previous.filter((filter) => filter.columnId !== column.id);
      }
      const existing = previous.find((filter) => filter.columnId === column.id);
      const next = existing
        ? ({
            ...existing,
            operator:
              column.type === "option"
                ? values.length > 1
                  ? existing.operator === "is not" || existing.operator === "is none of"
                    ? "is none of"
                    : "is any of"
                  : existing.operator === "is none of" || existing.operator === "is not"
                    ? "is not"
                    : "is"
                : existing.operator,
            values,
          } as ApplicationFilter)
        : makeFilter(column, values);
      return existing
        ? previous.map((filter) => (filter.columnId === column.id ? next : filter))
        : [...previous, next];
    });
  };

  const toggleOption = (column: FilterColumn, value: string) => {
    const filter = filters.find((candidate) => candidate.columnId === column.id);
    const values = filter?.type === "option" ? filter.values : [];
    setValues(
      column,
      values.includes(value)
        ? values.filter((candidate) => candidate !== value)
        : [...values, value],
    );
  };

  const setOperator = (
    columnId: ApplicationFilterColumnId,
    operator: ApplicationFilter["operator"],
  ) => {
    onFiltersChange((previous) =>
      previous.map((filter) =>
        filter.columnId === columnId ? ({ ...filter, operator } as ApplicationFilter) : filter,
      ),
    );
  };

  const remove = (columnId: ApplicationFilterColumnId) =>
    onFiltersChange((previous) => previous.filter((filter) => filter.columnId !== columnId));
  const clear = () => onFiltersChange([]);
  return { clear, remove, setOperator, setValues, toggleOption };
}

function FilterableColumn({
  column,
  onSelect,
}: {
  column: FilterColumn;
  onSelect: (column: FilterColumn) => void;
}) {
  return (
    <CommandItem
      className="group"
      keywords={[column.displayName]}
      onSelect={() => onSelect(column)}
      value={column.id}
    >
      <div className="flex w-full items-center justify-between">
        <div className="inline-flex items-center gap-1.5">
          <column.icon className="size-4" strokeWidth={2.25} />
          <span>{column.displayName}</span>
        </div>
        <ArrowRightIcon className="size-4 opacity-0 group-aria-selected:opacity-100" />
      </div>
    </CommandItem>
  );
}

function OptionRow({
  option,
  selected,
  onToggle,
}: {
  option: FilterOption;
  selected: boolean;
  onToggle: () => void;
}) {
  return (
    <CommandItem
      className="group flex items-center justify-between gap-1.5"
      keywords={[option.label]}
      onSelect={onToggle}
      value={option.value}
    >
      <div className="flex items-center gap-1.5">
        <Checkbox
          checked={selected}
          className="mr-1 opacity-0 group-data-[selected=true]:opacity-100 data-[state=checked]:opacity-100"
        />
        <span className="flex size-4 items-center justify-center">{option.icon}</span>
        <span>
          {option.label}
          <sup className="ml-0.5 tabular-nums tracking-tight text-muted-foreground">
            {(option.count ?? 0) < 100 ? (option.count ?? 0) : "100+"}
          </sup>
        </span>
      </div>
    </CommandItem>
  );
}

function ValueEditor({
  column,
  filter,
  actions,
}: {
  column: FilterColumn;
  filter?: ApplicationFilter;
  actions: ReturnType<typeof useFilterActions>;
}) {
  if (column.type === "option") {
    const selected = filter?.type === "option" ? filter.values : [];
    const options = column.options ?? [];
    const selectedOptions = options.filter((option) => selected.includes(option.value));
    const unselectedOptions = options.filter((option) => !selected.includes(option.value));
    return (
      <Command loop>
        <CommandInput autoFocus placeholder="Search..." />
        <CommandEmpty>No results.</CommandEmpty>
        <CommandList>
          {selectedOptions.length > 0 && (
            <CommandGroup>
              {selectedOptions.map((option) => (
                <OptionRow
                  key={option.value}
                  onToggle={() => actions.toggleOption(column, option.value)}
                  option={option}
                  selected
                />
              ))}
            </CommandGroup>
          )}
          {selectedOptions.length > 0 && unselectedOptions.length > 0 && <CommandSeparator />}
          {unselectedOptions.length > 0 && (
            <CommandGroup>
              {unselectedOptions.map((option) => (
                <OptionRow
                  key={option.value}
                  onToggle={() => actions.toggleOption(column, option.value)}
                  option={option}
                  selected={false}
                />
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </Command>
    );
  }

  if (column.type === "text") {
    const value = filter?.type === "text" ? (filter.values[0] ?? "") : "";
    return (
      <div className="w-72 p-2">
        <Input
          autoFocus
          className="h-8 text-sm"
          onChange={(event) => actions.setValues(column, [event.target.value])}
          placeholder="Search next actions..."
          value={value}
        />
      </div>
    );
  }

  if (column.type === "date") {
    const values = filter?.type === "date" ? filter.values : [];
    const range = filter?.operator === "is between" || filter?.operator === "is not between";
    return (
      <div className="w-72 space-y-2 p-3">
        <label className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>{range ? "From" : "Date"}</span>
          <Input
            className="h-8 w-44 text-xs"
            onChange={(event) =>
              actions.setValues(column, [
                event.target.value,
                ...(range && values[1] ? [values[1]] : []),
              ])
            }
            type="date"
            value={values[0] ?? ""}
          />
        </label>
        {range && (
          <label className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
            <span>To</span>
            <Input
              className="h-8 w-44 text-xs"
              onChange={(event) =>
                actions.setValues(column, [values[0] ?? event.target.value, event.target.value])
              }
              type="date"
              value={values[1] ?? ""}
            />
          </label>
        )}
      </div>
    );
  }

  const values = filter?.type === "number" ? filter.values : [];
  const range = filter?.operator === "is between" || filter?.operator === "is not between";
  return (
    <div className="w-72 space-y-2 p-3">
      <label className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>{range ? "Minimum" : "Percentage"}</span>
        <Input
          className="h-8 w-28 text-xs"
          max={100}
          min={0}
          onChange={(event) =>
            actions.setValues(column, [
              Number(event.target.value),
              ...(range && values[1] != null ? [values[1]] : []),
            ])
          }
          type="number"
          value={values[0] ?? ""}
        />
      </label>
      {range && (
        <label className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>Maximum</span>
          <Input
            className="h-8 w-28 text-xs"
            max={100}
            min={0}
            onChange={(event) =>
              actions.setValues(column, [values[0] ?? 0, Number(event.target.value)])
            }
            type="number"
            value={values[1] ?? ""}
          />
        </label>
      )}
    </div>
  );
}

function QuickOptionResults({
  search,
  columns,
  filters,
  actions,
}: {
  search: string;
  columns: FilterColumn[];
  filters: ApplicationFilter[];
  actions: ReturnType<typeof useFilterActions>;
}) {
  if (search.trim().length < 2) return null;
  return (
    <>
      {columns
        .filter((column) => column.type === "option")
        .flatMap((column) =>
          (column.options ?? []).map((option) => {
            const filter = filters.find((candidate) => candidate.columnId === column.id);
            const selected = filter?.type === "option" && filter.values.includes(option.value);
            return (
              <CommandItem
                className="group"
                key={`${column.id}-${option.value}`}
                keywords={[option.label, option.value, column.displayName]}
                onSelect={() => actions.toggleOption(column, option.value)}
                value={`${column.id}-${option.value}`}
              >
                <div className="flex items-center gap-1.5">
                  <Checkbox
                    checked={selected}
                    className="mr-1 opacity-0 group-data-[selected=true]:opacity-100 data-[state=checked]:opacity-100"
                  />
                  <span className="flex size-4 items-center justify-center">{option.icon}</span>
                  <div className="flex items-center gap-0.5">
                    <span className="text-muted-foreground">{column.displayName}</span>
                    <ChevronRightIcon className="size-3.5 text-muted-foreground/75" />
                    <span>
                      {option.label}
                      <sup className="ml-0.5 tabular-nums tracking-tight text-muted-foreground">
                        {(option.count ?? 0) < 100 ? (option.count ?? 0) : "100+"}
                      </sup>
                    </span>
                  </div>
                </div>
              </CommandItem>
            );
          }),
        )}
    </>
  );
}

export function ApplicationsFilterTrigger(props: ApplicationFilterControlProps) {
  const columns = useMemo(() => createColumns(props.applications), [props.applications]);
  const actions = useFilterActions(props);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [property, setProperty] = useState<ApplicationFilterColumnId>();
  const inputRef = useRef<HTMLInputElement>(null);
  const column = columns.find((candidate) => candidate.id === property);
  const filter = props.filters.find((candidate) => candidate.columnId === property);

  useEffect(() => {
    if (property) {
      inputRef.current?.focus();
      setSearch("");
    }
  }, [property]);

  useEffect(() => {
    if (!open) {
      const timeout = window.setTimeout(() => setSearch(""), 150);
      return () => window.clearTimeout(timeout);
    }
  }, [open]);

  return (
    <Popover
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) window.setTimeout(() => setProperty(undefined), 100);
      }}
      open={open}
    >
      <PopoverTrigger
        render={<Button className={cn(props.filters.length > 0 && "w-fit")} variant="outline" />}
      >
        <FilterIcon className="size-4" />
        {props.filters.length === 0 && <span>Filter</span>}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-fit p-0 origin-(--radix-popover-content-transform-origin)"
        side="bottom"
      >
        {column ? (
          <ValueEditor actions={actions} column={column} filter={filter} />
        ) : (
          <Command
            filter={(value, query, keywords) =>
              `${value} ${keywords?.join(" ") ?? ""}`.toLowerCase().includes(query.toLowerCase())
                ? 1
                : 0
            }
            loop
          >
            <CommandInput
              onValueChange={setSearch}
              placeholder="Search..."
              ref={inputRef}
              value={search}
            />
            <CommandEmpty>No results.</CommandEmpty>
            <CommandList className="max-h-fit">
              <CommandGroup>
                {columns.map((item) => (
                  <FilterableColumn
                    column={item}
                    key={item.id}
                    onSelect={(selected) => setProperty(selected.id)}
                  />
                ))}
                <QuickOptionResults
                  actions={actions}
                  columns={columns}
                  filters={props.filters}
                  search={search}
                />
              </CommandGroup>
            </CommandList>
          </Command>
        )}
      </PopoverContent>
    </Popover>
  );
}

function operatorsFor(filter: ApplicationFilter): readonly string[] {
  if (filter.type === "option") return OPTION_OPERATORS;
  if (filter.type === "text") return TEXT_OPERATORS;
  if (filter.type === "date") return DATE_OPERATORS;
  return NUMBER_OPERATORS;
}

function FilterValueDisplay({
  filter,
  column,
}: {
  filter: ApplicationFilter;
  column: FilterColumn;
}) {
  if (filter.type === "option") {
    const selected = (column.options ?? []).filter((option) =>
      filter.values.includes(option.value),
    );
    if (selected.length === 1)
      return (
        <span className="inline-flex items-center gap-1.5">
          {selected[0].icon}
          <span>{selected[0].label}</span>
        </span>
      );
    return <span>{selected.length} values</span>;
  }
  if (filter.type === "number")
    return (
      <span className="tabular-nums">
        {filter.values.map((value) => `${value}%`).join(" and ")}
      </span>
    );
  if (filter.type === "date")
    return <span className="tabular-nums">{filter.values.join(" and ")}</span>;
  return <span className="max-w-40 truncate">{filter.values[0]}</span>;
}

function ActiveFilter({
  filter,
  column,
  actions,
}: {
  filter: ApplicationFilter;
  column: FilterColumn;
  actions: ReturnType<typeof useFilterActions>;
}) {
  return (
    <div className="flex h-7 items-center rounded-2xl border border-border bg-background shadow-xs text-xs">
      <span className="flex select-none items-center gap-1 whitespace-nowrap px-2 font-medium">
        <column.icon className="size-4 stroke-[2.25px]" />
        <span>{column.displayName}</span>
      </span>
      <Separator orientation="vertical" />
      <Popover>
        <PopoverTrigger
          render={
            <Button
              className="m-0 h-full w-fit whitespace-nowrap rounded-none p-0 px-2 text-xs text-muted-foreground"
              variant="ghost"
            />
          }
        >
          {filter.operator}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-fit p-0">
          <Command loop>
            <CommandInput placeholder="Search..." />
            <CommandEmpty>No results.</CommandEmpty>
            <CommandList className="max-h-fit">
              <CommandGroup heading="Operators">
                {operatorsFor(filter).map((operator) => (
                  <CommandItem
                    key={operator}
                    onSelect={() =>
                      actions.setOperator(
                        filter.columnId,
                        operator as ApplicationFilter["operator"],
                      )
                    }
                    value={operator}
                  >
                    {operator}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      <Separator orientation="vertical" />
      <Popover>
        <PopoverTrigger
          render={
            <Button
              className="m-0 h-full w-fit max-w-48 whitespace-nowrap rounded-none p-0 px-2 text-xs"
              variant="ghost"
            />
          }
        >
          <FilterValueDisplay column={column} filter={filter} />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-fit p-0" side="bottom">
          <ValueEditor actions={actions} column={column} filter={filter} />
        </PopoverContent>
      </Popover>
      <Separator orientation="vertical" />
      <Button
        aria-label={`Remove ${column.displayName} filter`}
        className="h-full w-7 rounded-none rounded-r-2xl text-xs"
        onClick={() => actions.remove(filter.columnId)}
        variant="ghost"
      >
        <X className="size-4 -translate-x-0.5" />
      </Button>
    </div>
  );
}

export function ApplicationsFilterBar(props: ApplicationFilterControlProps) {
  const columns = useMemo(() => createColumns(props.applications), [props.applications]);
  const actions = useFilterActions(props);
  if (props.filters.length === 0) return null;
  return (
    <div className="w-full border-b border-border/60 bg-container px-6 py-2">
      <div className="flex w-full items-start justify-between gap-2">
        <div className="flex w-full flex-1 flex-wrap gap-2">
          <ApplicationsFilterTrigger {...props} />
          {props.filters.map((filter) => {
            const column = columns.find((candidate) => candidate.id === filter.columnId);
            return column ? (
              <ActiveFilter
                actions={actions}
                column={column}
                filter={filter}
                key={filter.columnId}
              />
            ) : null;
          })}
        </div>
        <Button className="h-7 !px-2" onClick={actions.clear} variant="destructive">
          <FilterXIcon />
          <span className="hidden md:block">Clear</span>
        </Button>
      </div>
    </div>
  );
}
