import type { LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "../lib/utils";

/** What happened, one line per event. A thin line joins the icons. */
export function EventFeed({ className, ...props }: ComponentProps<"ol">) {
  return <ol className={cn("flex flex-col", className)} data-slot="event-feed" {...props} />;
}

export type EventFeedItemProps = {
  children: ReactNode;
  icon: LucideIcon;
  /** When it happened, in its own column before the event. */
  moment?: ReactNode;
};

export function EventFeedItem({ children, icon: Icon, moment }: EventFeedItemProps) {
  return (
    <li
      className="group/event relative flex gap-2.5 pb-3 pl-2.5 font-medium text-muted-foreground text-xs last:pb-0"
      data-slot="event-feed-item"
    >
      <span
        aria-hidden="true"
        // Between two icons a line is short: it needs more contrast than a border to be seen.
        className="absolute top-5 bottom-0.5 left-4.25 w-[0.5px] -translate-x-1/2 bg-rail group-last/event:hidden"
        data-slot="event-feed-line"
      />
      <Icon aria-hidden="true" className="mt-px size-3.5 shrink-0" />
      {moment ? <span className="shrink-0 tabular-nums">{moment}</span> : null}
      <div className="wrap-break-word min-w-0">{children}</div>
    </li>
  );
}
