import { X } from "lucide-react";
import { useMemo, useState } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { Button } from "~/core/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/core/components/ui/select";
import { cn } from "~/core/lib/utils";
import type { ApplicationStatus } from "~/features/applications/application.contracts";
import { useApplicationStore } from "~/features/applications/application.store";
import type { ApplicationIssue } from "~/features/applications/model/application-view-model";
import {
  APPLICATION_PRIORITY_META,
  APPLICATION_PRIORITY_ORDER,
} from "~/features/applications/model/application-view-model";
import type { OpportunityType } from "~/features/opportunities/opportunity.contracts";

const TYPES: Array<{ id: OpportunityType; name: string; color: string }> = [
  { color: "#5e6ad2", id: "job", name: "Job" },
  { color: "#8b5cf6", id: "university", name: "University" },
  { color: "#22c55e", id: "scholarship", name: "Scholarship" },
  { color: "#26b5ce", id: "fellowship", name: "Fellowship" },
  { color: "#f2994a", id: "grant", name: "Grant" },
  { color: "#ec4899", id: "conference", name: "Conference" },
  { color: "#95a2b3", id: "programme", name: "Programme" },
] as const;

const STATUSES: Array<{
  id: ApplicationStatus;
  name: string;
  color: string;
  fraction: number;
  terminal?: boolean;
}> = [
  { color: "#facc15", fraction: 0.25, id: "preparing", name: "Preparing" },
  { color: "#5e6ad2", fraction: 0.2, id: "submitted", name: "Submitted" },
  { color: "#22c55e", fraction: 0.4, id: "under_review", name: "Under review" },
  { color: "#26b5ce", fraction: 0.5, id: "interview", name: "Interview" },
  { color: "#f2994a", fraction: 0.8, id: "offer", name: "Offer" },
  { color: "#4cb782", fraction: 1, id: "accepted", name: "Accepted", terminal: true },
  { color: "#eb5757", fraction: 1, id: "rejected", name: "Rejected", terminal: true },
  { color: "#95a2b3", fraction: 1, id: "withdrawn", name: "Withdrawn", terminal: true },
];

type InsightsRow = {
  status: (typeof STATUSES)[number];
  total: number;
  bySegment: Record<string, number>;
};

type InsightSegment = "priority" | "type" | "locale" | "completion";

const SEGMENT_OPTIONS: Record<
  InsightSegment,
  Array<{ id: string; name: string; color: string }>
> = {
  completion: [
    { color: "#4cb782", id: "complete", name: "Complete" },
    { color: "#f2994a", id: "in-progress", name: "In progress" },
    { color: "#95a2b3", id: "not-started", name: "Not started" },
  ],
  locale: [
    { color: "#5e6ad2", id: "en", name: "English" },
    { color: "#facc15", id: "fr", name: "French" },
  ],
  priority: APPLICATION_PRIORITY_ORDER.map((priority) => ({
    id: priority,
    ...APPLICATION_PRIORITY_META[priority],
  })),
  type: TYPES,
};

function segmentValue(application: ApplicationIssue, segment: InsightSegment) {
  if (segment === "priority") return application.priority;
  if (segment === "type") return application.type;
  if (segment === "locale") return application.locale;
  if (application.completion === 100) return "complete";
  if (application.completion === 0) return "not-started";
  return "in-progress";
}

export type ApplicationsInsightsPanelProps = {
  applications: ApplicationIssue[];
  activeStatusFilter: ApplicationStatus | null;
  onStatusFilterChange: (status: ApplicationStatus | null) => void;
};

function StatusIcon({
  status,
  className,
}: {
  status: (typeof STATUSES)[number];
  className?: string;
}) {
  if (status.terminal) {
    return (
      <svg
        aria-hidden="true"
        className={cn("size-3.5", className)}
        fill={status.color}
        viewBox="0 0 14 14"
      >
        <circle cx="7" cy="7" r="7" />
        {status.id === "accepted" ? (
          <path d="m3.5 7 2.1 2.1 4.9-5" fill="none" stroke="white" strokeWidth="1.5" />
        ) : (
          <path d="m4.5 4.5 5 5m0-5-5 5" fill="none" stroke="white" strokeWidth="1.5" />
        )}
      </svg>
    );
  }

  const clamped = Math.max(0, Math.min(status.fraction, 0.9999));
  const angle = clamped * 2 * Math.PI;
  const x = 3.5 + 3.5 * Math.sin(angle);
  const y = 3.5 - 3.5 * Math.cos(angle);
  return (
    <svg aria-hidden="true" className={cn("size-3.5", className)} fill="none" viewBox="0 0 14 14">
      <circle cx="7" cy="7" r="6" stroke={status.color} strokeWidth="1.5" />
      <path
        d={`M 3.5,3.5 L3.5,0 A3.5,3.5 0 ${clamped > 0.5 ? 1 : 0},1 ${x.toFixed(4)},${y.toFixed(4)} z`}
        fill={status.color}
        transform="translate(3.5,3.5)"
      />
    </svg>
  );
}

function StatusTick({
  x = 0,
  y = 0,
  payload,
}: {
  x?: number;
  y?: number;
  payload?: { value: string };
}) {
  const status = STATUSES.find((candidate) => candidate.id === payload?.value);
  return status ? (
    <g transform={`translate(${x - 7}, ${y + 2})`}>
      <StatusIcon status={status} />
    </g>
  ) : (
    <g />
  );
}

/** Circle's analytics side panel, using the currently URL-filtered applications. */
export function ApplicationsInsightsPanel({
  applications,
  activeStatusFilter,
  onStatusFilterChange,
}: ApplicationsInsightsPanelProps) {
  const closePanel = useApplicationStore((state) => state.closeApplicationPanel);
  const [segment, setSegment] = useState<InsightSegment>("priority");
  const segments = SEGMENT_OPTIONS[segment];

  const rows = useMemo<InsightsRow[]>(
    () =>
      STATUSES.map((status) => {
        const statusApplications = applications.filter(
          (application) => application.status === status.id,
        );
        return {
          bySegment: Object.fromEntries(
            segments.map((item) => [
              item.id,
              statusApplications.filter(
                (application) => segmentValue(application, segment) === item.id,
              ).length,
            ]),
          ) as Record<string, number>,
          status,
          total: statusApplications.length,
        };
      }).filter((row) => row.total > 0),
    [applications, segment, segments],
  );

  const chartData = useMemo(
    () =>
      rows.map((row) => ({
        id: row.status.id,
        name: row.status.name,
        ...row.bySegment,
      })),
    [rows],
  );

  return (
    <div className="flex h-full w-full flex-col">
      <div className="flex shrink-0 items-center justify-between px-4 pb-2 pt-4">
        <div className="flex items-baseline gap-1.5">
          <span className="text-xl font-semibold">{applications.length}</span>
          <span className="text-sm text-muted-foreground">applications</span>
        </div>
        <Button
          aria-label="Close insights"
          className="size-7"
          onClick={closePanel}
          size="icon"
          variant="ghost"
        >
          <X className="size-4" />
        </Button>
      </div>

      <div className="grid shrink-0 grid-cols-3 gap-2 px-4 pb-4">
        <InsightDimension label="Measure" text="Application count" />
        <InsightDimension label="Slice" text="Status" />
        <div className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">Segment</span>
          <Select onValueChange={(value) => setSegment(value as InsightSegment)} value={segment}>
            <SelectTrigger className="h-8 w-full text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="priority">Priority</SelectItem>
              <SelectItem value="type">Type</SelectItem>
              <SelectItem value="locale">Language</SelectItem>
              <SelectItem value="completion">Progress</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="shrink-0 px-2">
        <ResponsiveContainer height={220} width="100%">
          <BarChart data={chartData} margin={{ bottom: 4, left: 0, right: 8, top: 4 }}>
            <XAxis
              axisLine={false}
              dataKey="id"
              interval={0}
              tick={<StatusTick />}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              axisLine={false}
              tick={{ fill: "currentColor", fontSize: 11, opacity: 0.6 }}
              tickLine={false}
              width={34}
            />
            <Tooltip
              contentStyle={{
                background: "var(--popover)",
                border: "1px solid var(--border)",
                borderRadius: 6,
                color: "var(--popover-foreground)",
                fontSize: 12,
              }}
              cursor={{ fill: "var(--accent)", opacity: 0.4 }}
            />
            {segments.map((item) => (
              <Bar
                dataKey={item.id}
                fill={item.color}
                isAnimationActive={false}
                key={item.id}
                maxBarSize={22}
                name={item.name}
                stackId="applications"
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-2 flex-1 overflow-auto border-t">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10 bg-container">
            <tr className="text-left text-muted-foreground">
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-3 py-2 text-right font-medium">Application count</th>
              {segments.map((item) => (
                <th className="px-3 py-2 font-medium" key={item.id}>
                  <div className="flex items-center gap-1.5 whitespace-nowrap">
                    <span
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="hidden xl:inline">{item.name}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const active = activeStatusFilter === row.status.id;
              return (
                <tr
                  className={cn(
                    "group cursor-pointer border-t border-border/50 transition-colors hover:bg-accent/50",
                    active && "bg-accent hover:bg-accent",
                  )}
                  key={row.status.id}
                  onClick={() => onStatusFilterChange(active ? null : row.status.id)}
                >
                  <td className="px-4 py-2">
                    <div className="flex items-center gap-2 whitespace-nowrap">
                      <StatusIcon status={row.status} />
                      <span className="max-w-28 truncate">{row.status.name}</span>
                      <span className="whitespace-nowrap rounded bg-background/80 px-1.5 py-0.5 text-[10px] text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                        {active ? "Clear filter" : "Filter"}
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right font-medium">{row.total}</td>
                  {segments.map((item) => (
                    <td className="px-3 py-2 text-right text-muted-foreground" key={item.id}>
                      {row.bySegment[item.id]}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function InsightDimension({ label, text }: { label: string; text: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="flex h-8 items-center rounded-md border px-3 text-xs">{text}</div>
    </div>
  );
}
