import { Link } from "@tanstack/react-router";
import { format, parseISO } from "date-fns";
import { BriefcaseBusiness, Languages, Plus, Tag, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef } from "react";
import { DndProvider, type DragSourceMonitor, useDrag, useDragLayer, useDrop } from "react-dnd";
import { HTML5Backend, getEmptyImage } from "react-dnd-html5-backend";

import { Badge } from "~/core/components/ui/badge";
import { Button } from "~/core/components/ui/button";
import { EmptyState } from "~/core/components/ui/data-state";
import type { ApplicationStatus } from "~/features/applications/application.contracts";
import { ApplicationPriorityIcon } from "~/features/applications/components/application-priority-icon";
import type {
  ApplicationDisplayProperty,
  ApplicationGroup,
  ApplicationGrouping,
  ApplicationIssue,
} from "~/features/applications/model/application-view-model";
import {
  APPLICATION_STATUS_META,
  getApplicationCompletion,
} from "~/features/applications/model/application-view-model";

export type {
  ApplicationGroup,
  ApplicationIssue,
} from "~/features/applications/model/application-view-model";
export {
  groupApplications as groupApplicationIssues,
  toApplicationIssues,
} from "~/features/applications/model/application-view-model";

type ApplicationsIssuesViewProps = {
  groups: ApplicationGroup[];
  view: "list" | "board";
  grouping: ApplicationGrouping;
  displayProperties: Record<ApplicationDisplayProperty, boolean>;
  onMove: (id: string, status: ApplicationStatus) => void;
  onCreate: () => void;
  hiddenCount?: number;
  onClearFilters?: () => void;
};

export function ApplicationsIssuesView({
  groups,
  view,
  grouping,
  displayProperties,
  onMove,
  onCreate,
  hiddenCount = 0,
  onClearFilters,
}: ApplicationsIssuesViewProps) {
  const visibleGroups = groups.filter((group) => group.applications.length > 0);
  const footer =
    hiddenCount > 0 && onClearFilters ? (
      <HiddenByFiltersFooter count={hiddenCount} onClear={onClearFilters} />
    ) : null;
  return (
    <DndProvider backend={HTML5Backend}>
      <CustomDragLayer />
      {view === "board" ? (
        <div className="flex h-full flex-col">
          <div className="min-h-0 flex-1 overflow-x-auto">
            <div className="grid h-full min-w-full grid-flow-col auto-cols-[minmax(20rem,1fr)] gap-4 p-4">
              {groups.map((group) => (
                <ApplicationGroupView
                  displayProperties={displayProperties}
                  group={group}
                  grouping={grouping}
                  key={group.id}
                  onCreate={onCreate}
                  onMove={onMove}
                  view={view}
                />
              ))}
              {groups.length === 0 && <EmptyApplications onCreate={onCreate} />}
            </div>
          </div>
          {footer}
        </div>
      ) : (
        <div className="h-full overflow-y-auto">
          {visibleGroups.map((group) => (
            <ApplicationGroupView
              displayProperties={displayProperties}
              group={group}
              grouping={grouping}
              key={group.id}
              onCreate={onCreate}
              onMove={onMove}
              view={view}
            />
          ))}
          {visibleGroups.length === 0 && <EmptyApplications onCreate={onCreate} />}
          {footer}
        </div>
      )}
    </DndProvider>
  );
}

function HiddenByFiltersFooter({ count, onClear }: { count: number; onClear: () => void }) {
  return (
    <div className="flex items-center justify-center gap-3 py-4 text-xs text-muted-foreground">
      <span>
        <span className="font-medium text-foreground">
          {count} {count === 1 ? "application" : "applications"}
        </span>{" "}
        hidden by filters
      </span>
      <button
        className="flex items-center gap-1 transition-colors hover:text-foreground"
        onClick={onClear}
        type="button"
      >
        Clear filters
        <X className="size-3" />
      </button>
    </div>
  );
}

function EmptyApplications({ onCreate }: { onCreate: () => void }) {
  return (
    <EmptyState
      action={
        <Button onClick={onCreate} size="sm">
          <Plus />
          Create application
        </Button>
      }
      className="h-full min-h-64 w-full"
      description="Create an application from an open opportunity and choose the focused profile you want to use."
      icon={<BriefcaseBusiness />}
      title="No applications yet"
    />
  );
}

function ApplicationGroupView({
  group,
  view,
  grouping,
  displayProperties,
  onMove,
  onCreate,
}: {
  group: ApplicationGroup;
  view: "list" | "board";
  grouping: ApplicationGrouping;
  displayProperties: Record<ApplicationDisplayProperty, boolean>;
  onMove: (id: string, status: ApplicationStatus) => void;
  onCreate: () => void;
}) {
  return (
    <div
      className={
        view === "board"
          ? "flex h-full min-w-80 flex-col overflow-hidden rounded-lg bg-container ring-1 ring-foreground/10"
          : "bg-container"
      }
    >
      <div
        className={`sticky top-0 z-10 w-full bg-container ${view === "board" ? "h-[50px] rounded-t-md" : "h-10"}`}
      >
        <div
          className={`flex h-full w-full items-center justify-between ${view === "board" ? "px-3" : "px-6"}`}
          style={{ backgroundColor: view === "board" ? `${group.color}10` : `${group.color}08` }}
        >
          <div className="flex items-center gap-2">
            <GroupIcon group={group} grouping={grouping} />
            <span className="text-sm font-medium">{group.name}</span>
            <span className="text-sm text-muted-foreground">{group.applications.length}</span>
          </div>
          <Button
            aria-label={`Add ${group.name} application`}
            onClick={onCreate}
            size="icon"
            variant="ghost"
          >
            <Plus className="size-4" />
          </Button>
        </div>
      </div>
      {view === "list" ? (
        <div>
          {group.applications.map((application) => (
            <ApplicationIssueLine
              application={application}
              key={application.id}
              properties={displayProperties}
            />
          ))}
        </div>
      ) : (
        <ApplicationIssueGridList
          applications={group.applications}
          onMove={onMove}
          properties={displayProperties}
          status={grouping === "status" ? (group.id as ApplicationStatus) : undefined}
        />
      )}
    </div>
  );
}

function GroupIcon({
  group,
  grouping,
}: {
  group: ApplicationGroup;
  grouping: ApplicationGrouping;
}) {
  if (grouping === "status" && group.id in APPLICATION_STATUS_META)
    return <ApplicationStatusIcon status={group.id as ApplicationStatus} />;
  if (grouping === "priority")
    return (
      <ApplicationPriorityIcon
        className="size-4 text-muted-foreground"
        priority={group.id as ApplicationIssue["priority"]}
      />
    );
  if (grouping === "organization")
    return <BriefcaseBusiness className="size-4" style={{ color: group.color }} />;
  if (grouping === "type") return <Tag className="size-4" style={{ color: group.color }} />;
  if (grouping === "locale") return <Languages className="size-4" style={{ color: group.color }} />;
  return <span className="size-3 rounded-sm border" style={{ borderColor: group.color }} />;
}

const ApplicationDragType = "APPLICATION";

function ApplicationIssueGridList({
  applications,
  status,
  onMove,
  properties,
}: {
  applications: ApplicationIssue[];
  status?: ApplicationStatus;
  onMove: (id: string, status: ApplicationStatus) => void;
  properties: Record<ApplicationDisplayProperty, boolean>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [{ isOver }, drop] = useDrop(
    () => ({
      accept: ApplicationDragType,
      canDrop: () => Boolean(status),
      collect: (monitor) => ({ isOver: Boolean(status) && monitor.isOver() && monitor.canDrop() }),
      drop(item: ApplicationIssue) {
        if (status && item.status !== status) onMove(item.id, status);
      },
    }),
    [status, onMove],
  );
  drop(ref);
  return (
    <div
      className="relative flex-1 space-y-2 overflow-y-auto bg-zinc-50/50 p-2 dark:bg-zinc-900/50"
      ref={ref}
    >
      <AnimatePresence>
        {isOver && (
          <motion.div
            animate={{ opacity: 1 }}
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-background/90"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            transition={{ duration: 0.1 }}
          >
            <div className="max-w-[90%] rounded-md border border-border bg-background p-3 shadow-md">
              <p className="text-center text-sm font-medium">Drop to update status</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {applications.map((application) => (
        <ApplicationIssueGrid
          application={application}
          key={application.id}
          properties={properties}
        />
      ))}
    </div>
  );
}

function ApplicationIssueGrid({
  application,
  properties,
}: {
  application: ApplicationIssue;
  properties: Record<ApplicationDisplayProperty, boolean>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [{ isDragging }, drag, preview] = useDrag(
    () => ({
      collect: (monitor: DragSourceMonitor) => ({ isDragging: monitor.isDragging() }),
      item: application,
      type: ApplicationDragType,
    }),
    [application],
  );
  useEffect(() => {
    preview(getEmptyImage(), { captureDraggingState: true });
  }, [preview]);
  drag(ref);
  return (
    <motion.article
      className="w-full rounded-md border border-border/50 bg-background p-3 shadow-xs"
      layoutId={`application-grid-${application.identifier}`}
      ref={ref}
      style={{ cursor: isDragging ? "grabbing" : "grab", opacity: isDragging ? 0.5 : 1 }}
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          {properties.priority && (
            <ApplicationPriorityIcon className="size-4" priority={application.priority} />
          )}
          {properties.id ? application.identifier : application.organization}
        </span>
        {properties.status && <ApplicationStatusIcon status={application.status} />}
      </div>
      <Link
        params={{ applicationId: application.id }}
        search={{ tab: "overview" }}
        to="/applications/$applicationId"
      >
        <h3 className="mb-3 line-clamp-2 text-sm font-semibold">{application.title}</h3>
      </Link>
      <ApplicationProperties application={application} compact properties={properties} />
    </motion.article>
  );
}

function ApplicationIssueLine({
  application,
  properties,
}: {
  application: ApplicationIssue;
  properties: Record<ApplicationDisplayProperty, boolean>;
}) {
  return (
    <motion.div
      className="flex h-11 w-full items-center justify-start px-6 hover:bg-sidebar/50"
      layoutId={`application-line-${application.identifier}`}
    >
      <div className="flex items-center gap-0.5">
        {properties.priority && (
          <span className="flex size-7 items-center justify-center">
            <ApplicationPriorityIcon
              className="size-4 text-muted-foreground"
              priority={application.priority}
            />
          </span>
        )}
        {properties.id && (
          <span className="mr-0.5 hidden w-[86px] shrink-0 truncate text-sm font-medium text-muted-foreground sm:inline-block">
            {application.identifier}
          </span>
        )}
        {properties.status && (
          <span className="flex size-7 items-center justify-center">
            <ApplicationStatusIcon status={application.status} />
          </span>
        )}
      </div>
      <Link
        className="ml-0.5 mr-1 flex min-w-0 items-center justify-start"
        params={{ applicationId: application.id }}
        search={{ tab: "overview" }}
        to="/applications/$applicationId"
      >
        <span className="truncate text-xs font-medium sm:text-sm sm:font-semibold">
          {application.title}
        </span>
      </Link>
      <div className="ml-auto flex items-center justify-end gap-2">
        <ApplicationProperties application={application} properties={properties} />
      </div>
    </motion.div>
  );
}

function ApplicationProperties({
  application,
  properties,
  compact = false,
}: {
  application: ApplicationIssue;
  properties: Record<ApplicationDisplayProperty, boolean>;
  compact?: boolean;
}) {
  const completion = getApplicationCompletion(application);
  return (
    <div
      className={
        compact ? "flex flex-wrap items-center gap-1.5" : "flex items-center justify-end gap-2"
      }
    >
      {properties.type && (
        <Badge
          className="gap-1.5 rounded-full bg-background text-muted-foreground"
          variant="outline"
        >
          <span className="size-1.5 rounded-full bg-violet-500" />
          {application.type}
        </Badge>
      )}
      {properties.locale && (
        <Badge
          className="gap-1.5 rounded-full bg-background text-muted-foreground"
          variant="outline"
        >
          <Languages className="size-3.5" />
          {application.locale.toUpperCase()}
        </Badge>
      )}
      {properties.organization && (
        <Badge
          className="gap-1.5 rounded-full bg-background text-muted-foreground"
          variant="outline"
        >
          <BriefcaseBusiness className="size-3.5" />
          {application.organization}
        </Badge>
      )}
      {properties.progress && (
        <span className="whitespace-nowrap text-xs text-muted-foreground">
          {completion}% · {application.completedRequirements}/{application.requirementCount}
        </span>
      )}
      {properties.deadline && (
        <span className="whitespace-nowrap text-xs text-orange-400">
          {application.deadline
            ? `Due ${format(parseISO(application.deadline), "MMM dd")}`
            : "No deadline"}
        </span>
      )}
      {properties.nextAction && (
        <span
          className={`${compact ? "w-full pt-1" : "hidden max-w-48 truncate lg:inline"} text-xs text-muted-foreground`}
        >
          {application.nextAction}
        </span>
      )}
    </div>
  );
}

function CustomDragLayer() {
  const { itemType, isDragging, item, currentOffset } = useDragLayer((monitor) => ({
    currentOffset: monitor.getSourceClientOffset(),
    isDragging: monitor.isDragging(),
    item: monitor.getItem() as ApplicationIssue,
    itemType: monitor.getItemType(),
  }));
  if (!isDragging || itemType !== ApplicationDragType || !currentOffset) return null;
  return (
    <div
      className="pointer-events-none fixed left-0 top-0 z-50"
      style={{ transform: `translate(${currentOffset.x}px, ${currentOffset.y}px)`, width: "348px" }}
    >
      <div className="w-full overflow-hidden rounded-md border border-border/50 bg-background p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <ApplicationPriorityIcon className="size-4" priority={item.priority} />
            {item.identifier}
          </span>
          <ApplicationStatusIcon status={item.status} />
        </div>
        <h3 className="mb-3 line-clamp-2 text-sm font-semibold">{item.title}</h3>
      </div>
    </div>
  );
}

export function ApplicationStatusIcon({ status }: { status: ApplicationStatus }) {
  const meta = APPLICATION_STATUS_META[status];
  if (status === "accepted") return <StatusCheckIcon color={meta.color} />;
  if (status === "rejected" || status === "withdrawn") return <StatusXIcon color={meta.color} />;
  const fractions: Record<ApplicationStatus, number> = {
    accepted: 1,
    interview: 0.5,
    offer: 0.8,
    preparing: 0.25,
    rejected: 1,
    submitted: 0.2,
    under_review: 0.4,
    withdrawn: 1,
  };
  return <StatusPieIcon color={meta.color} fraction={fractions[status]} />;
}

function StatusPieIcon({ color, fraction }: { color: string; fraction: number }) {
  const clamped = Math.max(0, Math.min(fraction, 0.9999));
  const angle = clamped * 2 * Math.PI;
  const x = 3.5 + 3.5 * Math.sin(angle);
  const y = 3.5 - 3.5 * Math.cos(angle);
  return (
    <svg fill="none" height="14" role="img" viewBox="0 0 14 14" width="14">
      <rect height="12" rx="6" stroke={color} strokeWidth="1.5" width="12" x="1" y="1" />
      {clamped > 0 && (
        <path
          d={`M 3.5,3.5 L3.5,0 A3.5,3.5 0 ${clamped > 0.5 ? 1 : 0},1 ${x.toFixed(4)},${y.toFixed(4)} z`}
          fill={color}
          transform="translate(3.5,3.5)"
        />
      )}
    </svg>
  );
}
function StatusCheckIcon({ color }: { color: string }) {
  return (
    <svg fill={color} height="14" role="img" viewBox="0 0 14 14" width="14">
      <path
        clipRule="evenodd"
        d="M7 0C3.134 0 0 3.134 0 7s3.134 7 7 7 7-3.134 7-7-3.134-7-7-7Zm4.101 5.101a.85.85 0 0 0-1.202-1.202L5.5 8.298 4.101 6.899a.85.85 0 1 0-1.202 1.202l2 2a.85.85 0 0 0 1.202 0l5-5Z"
        fillRule="evenodd"
      />
    </svg>
  );
}
function StatusXIcon({ color }: { color: string }) {
  return (
    <svg fill={color} height="14" role="img" viewBox="0 0 14 14" width="14">
      <path
        clipRule="evenodd"
        d="M7 14A7 7 0 1 0 7 0a7 7 0 0 0 0 14ZM5.03 3.97a.75.75 0 0 0-1.06 1.06L5.94 7 3.97 8.97a.75.75 0 1 0 1.06 1.06L7 8.06l1.97 1.97a.75.75 0 0 0 1.06-1.06L8.06 7l1.97-1.97a.75.75 0 0 0-1.06-1.06L7 5.94 5.03 3.97Z"
        fillRule="evenodd"
      />
    </svg>
  );
}
