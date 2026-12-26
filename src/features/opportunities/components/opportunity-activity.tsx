import { CalendarClockIcon, CircleDotIcon } from "lucide-react";

import { formatDay } from "~/core/lib/dates";
import { EventFeed, EventFeedItem } from "~/core/ui/components/event-feed";

import type { OpportunitySummary } from "../opportunity.contracts";

type OpportunityActivityProps = { opportunity: OpportunitySummary };

export function OpportunityActivity({ opportunity }: OpportunityActivityProps) {
  return (
    <EventFeed>
      <EventFeedItem icon={CircleDotIcon}>
        <span className="text-foreground">The opportunity is {opportunity.status}</span>
      </EventFeedItem>
      <EventFeedItem icon={CalendarClockIcon} moment={formatDay(opportunity.deadline)}>
        <span className="text-foreground">Deadline to apply</span>
      </EventFeedItem>
    </EventFeed>
  );
}
