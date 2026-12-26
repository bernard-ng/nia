import { useState } from "react";

import { EmptyNote } from "~/core/ui/components/empty-note";
import { PropertyPanel, PropertyPanelCard } from "~/core/ui/components/property-panel";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/core/ui/components/select";
import { formatNumber } from "~/core/ui/lib/format";

import type { ApplicationFilter } from "../application.contracts";
import {
  type BreakdownDimension,
  type StatusRow,
  breakdownFilter,
  countByDimension,
  countByStatus,
  dimensionValues,
} from "../model/application-breakdown";
import { optionFilter, removeFilter, replaceFilter } from "../model/application-filters";
import type { ApplicationListItem } from "../model/application-list-item";

type ApplicationsInsightsProps = {
  applications: readonly ApplicationListItem[];
  filters: readonly ApplicationFilter[];
  onChange: (filters: ApplicationFilter[]) => void;
};

const dimensions: readonly { label: string; value: BreakdownDimension }[] = [
  { label: "Priority", value: "priority" },
  { label: "Type", value: "type" },
  { label: "Language", value: "locale" },
  { label: "Organization", value: "organization" },
  { label: "Progress", value: "progress" },
];

const rowClassName =
  "-mx-2 w-[calc(100%+1rem)] cursor-pointer rounded-lg px-2 py-1.5 text-left text-sm outline-none transition-colors duration-150 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 aria-pressed:bg-muted";

/** How the applications on screen split. A click on a row filters the page. */
export function ApplicationsInsights({
  applications,
  filters,
  onChange,
}: ApplicationsInsightsProps) {
  const [dimension, setDimension] = useState<BreakdownDimension>("priority");
  const values = dimensionValues(applications, dimension);
  const statuses = countByStatus(applications, dimension);
  const breakdown = countByDimension(applications, dimension);
  const highest = Math.max(0, ...statuses.map(({ count }) => count));
  const statusFilter = optionFilter(filters, "status");

  function toggleStatus(status: string) {
    onChange(
      isOnlyValue(statusFilter?.values, status)
        ? removeFilter(filters, "status")
        : replaceFilter(filters, {
            columnId: "status",
            operator: "is any of",
            type: "option",
            values: [status],
          }),
    );
  }

  return (
    <PropertyPanel isSticky label="Insights">
      <PropertyPanelCard title="By status">
        <div className="flex flex-col gap-1 px-3 pb-1">
          {statuses.map((row) => (
            <button
              aria-pressed={isOnlyValue(statusFilter?.values, row.key)}
              className={rowClassName}
              key={row.key}
              onClick={() => toggleStatus(row.key)}
              type="button"
            >
              <span className="flex items-baseline justify-between gap-3">
                {row.label}
                <span className="font-medium tabular-nums">{formatNumber(row.count)}</span>
              </span>
              <SegmentedBar highest={highest} row={row} values={values} />
            </button>
          ))}
          {statuses.length === 0 ? <EmptyNote>No applications</EmptyNote> : null}
        </div>
      </PropertyPanelCard>
      <PropertyPanelCard title="Breakdown">
        <div className="flex flex-col gap-3 px-3 pb-1">
          <Select
            items={dimensions}
            onValueChange={(value) => setDimension(value as BreakdownDimension)}
            value={dimension}
          >
            <SelectTrigger aria-label="Split by" className="w-full" size="sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent data-size="sm">
              {dimensions.map(({ label, value }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex flex-col">
            {breakdown.map(({ count, key, label }) => (
              <button
                className={`${rowClassName} flex items-center gap-2`}
                key={key}
                onClick={() => onChange(replaceFilter(filters, breakdownFilter(dimension, key)))}
                type="button"
              >
                <span
                  aria-hidden="true"
                  className="size-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: segmentColor(values, key) }}
                />
                <span className="min-w-0 flex-1 truncate">{label}</span>
                <span className="font-medium tabular-nums">{formatNumber(count)}</span>
              </button>
            ))}
          </div>
        </div>
      </PropertyPanelCard>
    </PropertyPanel>
  );
}

type SegmentedBarProps = { highest: number; row: StatusRow; values: readonly string[] };

function SegmentedBar({ highest, row, values }: SegmentedBarProps) {
  return (
    <span aria-hidden="true" className="mt-1 block h-1.5 overflow-hidden rounded-full bg-muted">
      <span
        className="flex h-full gap-px overflow-hidden rounded-full"
        style={{ width: `${(row.count / highest) * 100}%` }}
      >
        {values.map((value) => {
          const count = row.segments.find(({ key }) => key === value)?.count ?? 0;

          return count > 0 ? (
            <span
              key={value}
              style={{ backgroundColor: segmentColor(values, value), flexGrow: count }}
            />
          ) : null;
        })}
      </span>
    </span>
  );
}

/** One hue from strong to light, so the first values stand out. */
function segmentColor(values: readonly string[], value: string) {
  const strength = 100 - (values.indexOf(value) / Math.max(values.length, 1)) * 85;

  return `color-mix(in oklab, var(--chart-3) ${Math.round(strength)}%, var(--card))`;
}

function isOnlyValue(values: readonly string[] | undefined, value: string) {
  return values?.length === 1 && values[0] === value;
}
