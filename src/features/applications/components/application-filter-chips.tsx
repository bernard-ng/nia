import { PlusIcon } from "lucide-react";

import { formatShortDay } from "~/core/lib/dates";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuTrigger,
} from "~/core/ui/components/dropdown-menu";
import { FilterChip, FilterChipBar } from "~/core/ui/components/filter-chip";
import { Input } from "~/core/ui/components/input";
import { ToolbarIconButton } from "~/core/ui/components/page-toolbar";
import { Popover, PopoverContent, PopoverTrigger } from "~/core/ui/components/popover";

import type { ApplicationFilter } from "../application.contracts";
import { filterOptionLabel, filterOptions } from "../model/application-filter-options";
import {
  APPLICATION_FILTER_TITLES,
  type OptionFilter,
  operatorLabel,
  operatorsFor,
  removeFilter,
  replaceFilter,
  toggleOption,
  withOperator,
} from "../model/application-filters";
import type { ApplicationListItem } from "../model/application-list-item";
import { ApplicationFilterMenu, type ApplicationFiltersProps } from "./application-filter-menu";

const chipButtonClassName =
  "cursor-pointer truncate outline-none transition-colors duration-150 hover:text-foreground focus-visible:text-foreground focus-visible:underline";

/** The filters in force, one chip each. A click on the relation or on the value changes it. */
export function ApplicationFilterChips({
  applications,
  filters,
  onChange,
}: ApplicationFiltersProps) {
  if (filters.length === 0) {
    return null;
  }

  return (
    <FilterChipBar onClear={() => onChange([])}>
      {filters.map((filter) => (
        <FilterChip
          key={filter.columnId}
          onRemove={() => onChange(removeFilter(filters, filter.columnId))}
          relation={
            <OperatorMenu
              filter={filter}
              onChange={(nextFilter) => onChange(replaceFilter(filters, nextFilter))}
            />
          }
          title={APPLICATION_FILTER_TITLES[filter.columnId]}
          value={
            filter.type === "option" ? (
              <OptionValues
                applications={applications}
                filter={filter}
                onToggle={(value) => onChange(toggleOption(filters, filter.columnId, value))}
              />
            ) : (
              <TypedValues
                filter={filter}
                onChange={(nextFilter) => onChange(replaceFilter(filters, nextFilter))}
              />
            )
          }
        />
      ))}
      <ApplicationFilterMenu
        align="start"
        applications={applications}
        filters={filters}
        onChange={onChange}
        trigger={
          <ToolbarIconButton label="Add a filter" type="button" variant="ghost">
            <PlusIcon />
          </ToolbarIconButton>
        }
      />
    </FilterChipBar>
  );
}

type FilterEditorProps = {
  filter: ApplicationFilter;
  onChange: (filter: ApplicationFilter) => void;
};

function OperatorMenu({ filter, onChange }: FilterEditorProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={chipButtonClassName}>
        {operatorLabel(filter)}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-48">
        <DropdownMenuGroup>
          {operatorsFor(filter).map((operator) => (
            <DropdownMenuCheckboxItem
              checked={operator === filter.operator}
              closeOnClick
              key={operator}
              onCheckedChange={() => onChange(withOperator(filter, operator))}
            >
              {operator}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

type OptionValuesProps = {
  applications: readonly ApplicationListItem[];
  filter: OptionFilter;
  onToggle: (value: string) => void;
};

function OptionValues({ applications, filter, onToggle }: OptionValuesProps) {
  const { columnId, values } = filter;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={chipButtonClassName}>
        {values.length > 2
          ? `${values.length} values`
          : values.map((value) => filterOptionLabel(columnId, value)).join(", ")}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-48">
        <DropdownMenuGroup>
          {filterOptions(columnId, applications).map(({ label, value }) => (
            <DropdownMenuCheckboxItem
              checked={values.includes(value)}
              key={value}
              onCheckedChange={() => onToggle(value)}
            >
              {label}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const inputTypes = { date: "date", number: "number", option: "text", text: "text" } as const;

/** A day, a percentage or words. A range has two of them. */
function TypedValues({ filter, onChange }: FilterEditorProps) {
  const title = APPLICATION_FILTER_TITLES[filter.columnId];

  function changeValue(index: number, text: string) {
    const value = filter.type === "number" ? Math.min(100, Math.max(0, Number(text))) : text;

    // An empty filter is not valid: the last value stays in force.
    if (text.trim() === "") {
      return;
    }

    const values = filter.values.map((current, position) => (position === index ? value : current));

    onChange({ ...filter, values } as ApplicationFilter);
  }

  return (
    <Popover>
      <PopoverTrigger className={chipButtonClassName}>{describeValues(filter)}</PopoverTrigger>
      <PopoverContent align="start" className="w-56 gap-2 p-2">
        {filter.values.map((value, index) => (
          <Input
            aria-label={index === 0 ? title : `${title}, end`}
            defaultValue={value}
            key={index}
            max={filter.type === "number" ? 100 : undefined}
            maxLength={120}
            min={filter.type === "number" ? 0 : undefined}
            onChange={(event) => changeValue(index, event.target.value)}
            type={inputTypes[filter.type]}
          />
        ))}
      </PopoverContent>
    </Popover>
  );
}

function describeValues(filter: ApplicationFilter) {
  switch (filter.type) {
    case "date":
      return filter.values.map(formatShortDay).join(" – ");
    case "number":
      return filter.values.map((value) => `${value}%`).join(" – ");
    default:
      return filter.values.join(", ");
  }
}
