import { Link } from "@tanstack/react-router";

import { EmptyNote } from "~/core/ui/components/empty-note";
import { RecordLink, RecordList, RecordListRow } from "~/core/ui/components/record-list";
import { StatusDot } from "~/core/ui/components/status-dot";
import { formatNumber } from "~/core/ui/lib/format";

import { useApplicationDisplay } from "../application.store";
import type { ApplicationListItem } from "../model/application-list-item";
import type { ApplicationGroup } from "../model/application-view-model";
import { ApplicationPropertiesLine } from "./application-properties-line";

type ApplicationsListProps = { groups: readonly ApplicationGroup[] };

export function ApplicationsList({ groups }: ApplicationsListProps) {
  return (
    <div className="flex flex-col gap-6">
      {groups.map((group) => (
        <section aria-label={group.name} key={group.id}>
          <ApplicationGroupHeading group={group} />
          {group.applications.length > 0 ? (
            <RecordList className="mx-0 -ml-2.5 mt-1">
              {group.applications.map((application) => (
                <ApplicationRow application={application} key={application.id} />
              ))}
            </RecordList>
          ) : (
            <EmptyNote className="mt-2">No applications</EmptyNote>
          )}
        </section>
      ))}
    </div>
  );
}

type ApplicationGroupHeadingProps = { group: ApplicationGroup };

export function ApplicationGroupHeading({ group }: ApplicationGroupHeadingProps) {
  return (
    <h2 className="flex h-7 items-center gap-2 font-medium text-sm">
      {group.tone ? (
        <StatusDot className="font-medium text-sm" tone={group.tone}>
          {group.name}
        </StatusDot>
      ) : (
        <span className="truncate">{group.name}</span>
      )}
      <span className="font-normal text-muted-foreground text-xs tabular-nums">
        {formatNumber(group.applications.length)}
      </span>
    </h2>
  );
}

function ApplicationRow({ application }: { application: ApplicationListItem }) {
  const visible = useApplicationDisplay((display) => display.properties);
  const caption = [
    visible.id && application.identifier,
    visible.organization && application.organization,
    visible.nextAction && application.nextAction,
  ].filter(Boolean);

  return (
    <RecordListRow
      caption={caption.join(" · ")}
      details={
        <div className="hidden items-center gap-4 @2xl/records:flex">
          <ApplicationPropertiesLine application={application} visible={visible} />
        </div>
      }
    >
      <RecordLink
        render={
          <Link params={{ applicationId: application.id }} to="/applications/$applicationId" />
        }
      >
        {application.title}
      </RecordLink>
    </RecordListRow>
  );
}
