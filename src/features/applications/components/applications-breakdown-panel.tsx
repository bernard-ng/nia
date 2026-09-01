import { X } from "lucide-react";
import { useMemo } from "react";

import { cn } from "~/core/lib/utils";
import type { ApplicationPriority } from "~/features/applications/application.contracts";
import { useApplicationStore } from "~/features/applications/application.store";
import { ApplicationPriorityIcon } from "~/features/applications/components/application-priority-icon";
import type {
  ApplicationFilter,
  ApplicationIssue,
} from "~/features/applications/model/application-view-model";
import { APPLICATION_PRIORITY_META } from "~/features/applications/model/application-view-model";
import type { OpportunityType } from "~/features/opportunities/opportunity.contracts";

type BreakdownRow = {
  key: string;
  label: string;
  color?: string;
  count: number;
};

const TABS = [
  { key: "priorities", label: "Priority" },
  { key: "types", label: "Types" },
  { key: "locales", label: "Languages" },
  { key: "organizations", label: "Organizations" },
  { key: "progress", label: "Progress" },
] as const;

const TYPE_META: Record<OpportunityType, { label: string; color: string }> = {
  conference: { color: "#ec4899", label: "Conference" },
  fellowship: { color: "#26b5ce", label: "Fellowship" },
  grant: { color: "#f2994a", label: "Grant" },
  job: { color: "#5e6ad2", label: "Job" },
  programme: { color: "#95a2b3", label: "Programme" },
  scholarship: { color: "#22c55e", label: "Scholarship" },
  university: { color: "#8b5cf6", label: "University" },
};

const LOCALE_COLORS: Record<string, string> = {
  en: "#5e6ad2",
  fr: "#facc15",
};

/** Circle's breakdown side panel, adapted to application metadata. */
export type ApplicationsBreakdownPanelProps = {
  applications: ApplicationIssue[];
  onFilter: (filter: ApplicationFilter) => void;
};

export function ApplicationsBreakdownPanel({
  applications,
  onFilter,
}: ApplicationsBreakdownPanelProps) {
  const tab = useApplicationStore((state) => state.breakdownTab);
  const setTab = useApplicationStore((state) => state.setBreakdownTab);
  const closePanel = useApplicationStore((state) => state.closeApplicationPanel);

  const rows = useMemo<BreakdownRow[]>(() => {
    const counter = new Map<string, BreakdownRow>();
    const bump = (key: string, row: Omit<BreakdownRow, "count">) => {
      const existing = counter.get(key);
      if (existing) existing.count += 1;
      else counter.set(key, { ...row, count: 1 });
    };

    for (const application of applications) {
      if (tab === "priorities") {
        const priority = APPLICATION_PRIORITY_META[application.priority];
        bump(application.priority, {
          color: priority.color,
          key: application.priority,
          label: priority.name,
        });
      } else if (tab === "types") {
        const type = TYPE_META[application.type];
        bump(application.type, {
          color: type.color,
          key: application.type,
          label: type.label,
        });
      } else if (tab === "organizations") {
        bump(application.organization, {
          color: application.accent,
          key: application.organization,
          label: application.organization,
        });
      } else if (tab === "locales") {
        bump(application.locale, {
          color: LOCALE_COLORS[application.locale],
          key: application.locale,
          label: application.locale === "fr" ? "French" : "English",
        });
      } else {
        const progress =
          application.completion === 100
            ? { color: "#4cb782", key: "complete", label: "Complete" }
            : application.completion === 0
              ? { color: "#95a2b3", key: "not-started", label: "Not started" }
              : { color: "#f2994a", key: "in-progress", label: "In progress" };
        bump(progress.key, progress);
      }
    }

    return [...counter.values()].sort(
      (a, b) => b.count - a.count || a.label.localeCompare(b.label),
    );
  }, [applications, tab]);

  return (
    <div className="flex h-full w-full flex-col gap-4 overflow-y-auto p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {TABS.map((item) => (
            <button
              className={cn(
                "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                tab === item.key
                  ? "border-transparent bg-accent"
                  : "text-muted-foreground hover:bg-accent/50",
              )}
              key={item.key}
              onClick={() => setTab(item.key)}
              type="button"
            >
              {item.label}
            </button>
          ))}
        </div>
        <button
          aria-label="Close breakdown"
          className="shrink-0 text-muted-foreground transition-colors hover:text-foreground"
          onClick={closePanel}
          type="button"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="flex flex-col gap-1">
        {rows.map((row) => (
          <button
            className="flex w-full items-center gap-2 rounded-md px-1.5 py-1.5 text-left text-sm hover:bg-accent/40"
            key={row.key}
            onClick={() => {
              if (tab === "priorities")
                onFilter({
                  columnId: "priority",
                  operator: "is",
                  type: "option",
                  values: [row.key],
                });
              else if (tab === "types")
                onFilter({ columnId: "type", operator: "is", type: "option", values: [row.key] });
              else if (tab === "locales")
                onFilter({ columnId: "locale", operator: "is", type: "option", values: [row.key] });
              else if (tab === "organizations")
                onFilter({
                  columnId: "organization",
                  operator: "is",
                  type: "option",
                  values: [row.key],
                });
              else if (row.key === "complete")
                onFilter({ columnId: "completion", operator: "is", type: "number", values: [100] });
              else if (row.key === "not-started")
                onFilter({ columnId: "completion", operator: "is", type: "number", values: [0] });
              else
                onFilter({
                  columnId: "completion",
                  operator: "is between",
                  type: "number",
                  values: [1, 99],
                });
            }}
            type="button"
          >
            {tab === "priorities" ? (
              <ApplicationPriorityIcon
                className="size-4 shrink-0 text-muted-foreground"
                priority={row.key as ApplicationPriority}
              />
            ) : (
              row.color && (
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: row.color }}
                />
              )
            )}
            <span className="flex-1 truncate">{row.label}</span>
            <span className="text-xs text-muted-foreground">{row.count}</span>
          </button>
        ))}
        {rows.length === 0 && (
          <span className="py-6 text-center text-sm text-muted-foreground">No data</span>
        )}
      </div>
    </div>
  );
}
