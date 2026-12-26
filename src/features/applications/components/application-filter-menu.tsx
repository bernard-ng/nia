import {
  BriefcaseBusinessIcon,
  Building2Icon,
  CalendarIcon,
  GaugeIcon,
  LanguagesIcon,
  ListTodoIcon,
  type LucideIcon,
  SignalIcon,
  TagIcon,
} from "lucide-react";
import { type ReactElement, type ReactNode, useState } from "react";

import { addDays, todayIsoDay } from "~/core/lib/dates";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "~/core/ui/components/dropdown-menu";
import { Input } from "~/core/ui/components/input";
import { Kbd } from "~/core/ui/components/kbd";

import type { ApplicationFilter } from "../application.contracts";
import { breakdownFilter } from "../model/application-breakdown";
import { filterOptions } from "../model/application-filter-options";
import {
  APPLICATION_FILTER_TITLES,
  type ApplicationFilterColumn,
  type OptionFilterColumn,
  optionFilter,
  replaceFilter,
  toggleOption,
} from "../model/application-filters";
import type { ApplicationListItem } from "../model/application-list-item";

export type ApplicationFiltersProps = {
  /** The applications that the options are read from. */
  applications: readonly ApplicationListItem[];
  filters: readonly ApplicationFilter[];
  onChange: (filters: ApplicationFilter[]) => void;
};

type ApplicationFilterMenuProps = ApplicationFiltersProps & {
  align?: "end" | "start";
  onOpenChange?: (open: boolean) => void;
  open?: boolean;
  trigger: ReactElement;
};

const optionColumns: readonly { columnId: OptionFilterColumn; icon: LucideIcon }[] = [
  { columnId: "status", icon: TagIcon },
  { columnId: "priority", icon: SignalIcon },
  { columnId: "type", icon: BriefcaseBusinessIcon },
  { columnId: "organization", icon: Building2Icon },
  { columnId: "locale", icon: LanguagesIcon },
];

/** The one menu that filters the applications: a property on the first level, its values on the second. */
export function ApplicationFilterMenu({
  align = "end",
  applications,
  filters,
  onChange,
  onOpenChange,
  open,
  trigger,
}: ApplicationFilterMenuProps) {
  function putInForce(filter: ApplicationFilter) {
    onChange(replaceFilter(filters, filter));
  }

  return (
    <DropdownMenu onOpenChange={onOpenChange} open={open}>
      <DropdownMenuTrigger render={trigger} />
      <DropdownMenuContent align={align} className="w-60">
        <div className="-mx-1.5 mb-1.5 flex h-8 items-center justify-between border-b px-3.5 text-muted-foreground text-sm">
          Filter by
          <Kbd>F</Kbd>
        </div>
        <DropdownMenuGroup>
          {optionColumns.map(({ columnId, icon }) => (
            <FilterSubmenu columnId={columnId} icon={icon} key={columnId}>
              {filterOptions(columnId, applications).map(({ label, value }) => (
                <DropdownMenuCheckboxItem
                  checked={optionFilter(filters, columnId)?.values.includes(value) ?? false}
                  key={value}
                  onCheckedChange={() => onChange(toggleOption(filters, columnId, value))}
                >
                  {label}
                </DropdownMenuCheckboxItem>
              ))}
            </FilterSubmenu>
          ))}
          <FilterSubmenu columnId="deadline" icon={CalendarIcon}>
            {deadlineShortcuts().map(({ filter, label }) => (
              <DropdownMenuItem key={label} onClick={() => putInForce(filter)}>
                {label}
              </DropdownMenuItem>
            ))}
          </FilterSubmenu>
          <FilterSubmenu columnId="completion" icon={GaugeIcon}>
            <DropdownMenuItem onClick={() => putInForce(breakdownFilter("progress", "complete"))}>
              Complete
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => putInForce(breakdownFilter("progress", "in-progress"))}
            >
              In progress
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => putInForce(breakdownFilter("progress", "not-started"))}
            >
              Not started
            </DropdownMenuItem>
          </FilterSubmenu>
          <FilterSubmenu columnId="nextAction" icon={ListTodoIcon}>
            <NextActionInput
              onSubmit={(value) =>
                putInForce({
                  columnId: "nextAction",
                  operator: "contains",
                  type: "text",
                  values: [value],
                })
              }
            />
          </FilterSubmenu>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

type FilterSubmenuProps = {
  children: ReactNode;
  columnId: ApplicationFilterColumn;
  icon: LucideIcon;
};

function FilterSubmenu({ children, columnId, icon: Icon }: FilterSubmenuProps) {
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <Icon />
        {APPLICATION_FILTER_TITLES[columnId]}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="min-w-48">{children}</DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

function NextActionInput({ onSubmit }: { onSubmit: (value: string) => void }) {
  const [value, setValue] = useState("");

  return (
    <Input
      aria-label="Words of the next action"
      maxLength={120}
      onChange={(event) => setValue(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          return;
        }

        // The menu would read the letters as a search among its items.
        event.stopPropagation();

        if (event.key === "Enter" && value.trim()) {
          onSubmit(value.trim());
        }
      }}
      placeholder="Contains…"
      value={value}
    />
  );
}

function deadlineShortcuts(): { filter: ApplicationFilter; label: string }[] {
  const today = todayIsoDay();
  const upcoming = [7, 14, 30].map((days) => ({
    filter: deadlineFilter("is between", [today, addDays(today, days)]),
    label: `Next ${days} days`,
  }));

  return [...upcoming, { filter: deadlineFilter("is before", [today]), label: "Overdue" }];
}

function deadlineFilter(operator: "is before" | "is between", values: string[]): ApplicationFilter {
  return { columnId: "deadline", operator, type: "date", values };
}
