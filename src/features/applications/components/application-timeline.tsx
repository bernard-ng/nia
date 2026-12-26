import { CircleDotIcon } from "lucide-react";

import { EmptyNote } from "~/core/ui/components/empty-note";
import { EventFeed, EventFeedItem } from "~/core/ui/components/event-feed";

import type { ApplicationDetail } from "../application.contracts";

type ApplicationTimelineProps = { events: ApplicationDetail["timeline"] };

export function ApplicationTimeline({ events }: ApplicationTimelineProps) {
  if (events.length === 0) {
    return <EmptyNote>Nothing happened yet.</EmptyNote>;
  }

  return (
    <EventFeed>
      {events.map((event) => (
        <EventFeedItem icon={CircleDotIcon} key={event.id} moment={event.date}>
          <span className="text-foreground">{event.title}</span>
          <span className="font-normal"> · {event.detail}</span>
        </EventFeedItem>
      ))}
    </EventFeed>
  );
}
