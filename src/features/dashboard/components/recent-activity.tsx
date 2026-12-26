import { CircleAlertIcon, CircleCheckIcon, CircleDotIcon } from "lucide-react";

import { EmptyNote } from "~/core/ui/components/empty-note";
import { EventFeed, EventFeedItem } from "~/core/ui/components/event-feed";
import { Skeleton } from "~/core/ui/components/skeleton";

import type { ActivityItem } from "../dashboard.contracts";

type RecentActivityProps = { events: readonly ActivityItem[] };

const toneIcons = {
  amber: CircleAlertIcon,
  blue: CircleDotIcon,
  green: CircleCheckIcon,
  violet: CircleDotIcon,
} satisfies Record<ActivityItem["tone"], typeof CircleDotIcon>;

export function RecentActivity({ events }: RecentActivityProps) {
  if (events.length === 0) {
    return <EmptyNote>Nothing happened yet.</EmptyNote>;
  }

  return (
    <EventFeed className="-ml-2.5">
      {events.map((event) => (
        <EventFeedItem icon={toneIcons[event.tone]} key={event.id}>
          <span className="block text-foreground">{event.title}</span>
          <span className="block font-normal">{event.detail}</span>
          <span className="block font-normal tabular-nums">{event.timestamp}</span>
        </EventFeedItem>
      ))}
    </EventFeed>
  );
}

export function RecentActivitySkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      {["first", "second", "third", "fourth"].map((row) => (
        <div className="flex flex-col gap-1.5" key={row}>
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-3 w-4/5" />
        </div>
      ))}
    </div>
  );
}
