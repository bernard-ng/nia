import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { DndProvider, useDrag, useDrop } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";

import { CardFrame } from "~/core/ui/components/card-frame";
import { RecordLink } from "~/core/ui/components/record-list";
import { cn } from "~/core/ui/lib/utils";

import type { ApplicationStatus } from "../application.contracts";
import { setApplicationStatusMutation } from "../application.queries";
import { useApplicationDisplay } from "../application.store";
import type { ApplicationListItem } from "../model/application-list-item";
import type { ApplicationGroup } from "../model/application-view-model";
import { ApplicationPropertiesLine } from "./application-properties-line";
import { ApplicationGroupHeading } from "./applications-list";

type ApplicationsBoardProps = { groups: readonly ApplicationGroup[] };

type DraggedApplication = Pick<ApplicationListItem, "id" | "status">;

const dragType = "application";

/** One column for each group. When the groups are statuses, a card moves from one to another. */
export function ApplicationsBoard({ groups }: ApplicationsBoardProps) {
  const isGroupedByStatus = useApplicationDisplay((display) => display.grouping === "status");
  const setStatus = useMutation(setApplicationStatusMutation());

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-4">
        {groups.map((group) => (
          <BoardColumn
            canDrop={isGroupedByStatus}
            group={group}
            key={group.id}
            onDrop={(id) => setStatus.mutate({ id, status: group.id as ApplicationStatus })}
          />
        ))}
      </div>
    </DndProvider>
  );
}

type BoardColumnProps = {
  canDrop: boolean;
  group: ApplicationGroup;
  onDrop: (id: string) => void;
};

function BoardColumn({ canDrop, group, onDrop }: BoardColumnProps) {
  const [{ isTarget }, connectDrop] = useDrop<DraggedApplication, unknown, { isTarget: boolean }>({
    accept: dragType,
    canDrop: (application) => canDrop && application.status !== group.id,
    collect: (monitor) => ({ isTarget: monitor.isOver() && monitor.canDrop() }),
    drop: ({ id }) => onDrop(id),
  });

  return (
    <section
      aria-label={group.name}
      className={cn(
        "flex min-h-64 w-72 shrink-0 flex-col gap-2 rounded-xl bg-muted/60 p-2 dark:bg-sidebar transition-colors duration-150",
        isTarget && "bg-accent",
      )}
      ref={(node) => {
        connectDrop(node);
      }}
    >
      <div className="px-1.5">
        <ApplicationGroupHeading group={group} />
      </div>
      {group.applications.map((application) => (
        <BoardCard application={application} canDrag={canDrop} key={application.id} />
      ))}
    </section>
  );
}

type BoardCardProps = { application: ApplicationListItem; canDrag: boolean };

function BoardCard({ application, canDrag }: BoardCardProps) {
  const visible = useApplicationDisplay((display) => display.properties);
  const [{ isDragging }, connectDrag] = useDrag<
    DraggedApplication,
    unknown,
    { isDragging: boolean }
  >({
    canDrag,
    collect: (monitor) => ({ isDragging: monitor.isDragging() }),
    item: { id: application.id, status: application.status },
    type: dragType,
  });

  return (
    <CardFrame
      className={cn(
        "relative flex flex-col gap-2 p-3 transition-colors duration-150 hover:bg-(--row-hover)",
        isDragging && "opacity-50",
      )}
      ref={(node) => {
        connectDrag(node);
      }}
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <RecordLink
          className="line-clamp-2 font-medium text-sm after:rounded-xl"
          draggable={false}
          render={
            <Link params={{ applicationId: application.id }} to="/applications/$applicationId" />
          }
        >
          {application.title}
        </RecordLink>
        {visible.organization ? (
          <span className="type-caption truncate">{application.organization}</span>
        ) : null}
        {visible.nextAction && application.nextAction ? (
          <span className="type-caption line-clamp-2">{application.nextAction}</span>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-xs">
        {visible.id ? <span className="tabular-nums">{application.identifier}</span> : null}
        <ApplicationPropertiesLine
          application={application}
          visible={{ ...visible, status: visible.status && !canDrag }}
        />
      </div>
    </CardFrame>
  );
}
