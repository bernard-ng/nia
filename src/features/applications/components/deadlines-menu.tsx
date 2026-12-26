import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { BellIcon } from "lucide-react";

import { addDays, formatShortDay, todayIsoDay } from "~/core/lib/dates";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "~/core/ui/components/dropdown-menu";
import { ToolbarButtonDot, ToolbarIconButton } from "~/core/ui/components/page-toolbar";

import { applicationsQuery } from "../application.queries";
import { upcomingDeadlines } from "../model/upcoming-deadlines";

const noticeDays = 14;

/** The deadlines of the next two weeks, from every page. */
export function DeadlinesMenu() {
  const { data: applications = [], isError } = useQuery(applicationsQuery());
  const today = todayIsoDay();
  const deadlines = upcomingDeadlines(applications, today, addDays(today, noticeDays));

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <ToolbarIconButton
            className="relative"
            label={deadlines.length > 0 ? `Deadlines, ${deadlines.length} soon` : "Deadlines"}
            type="button"
            variant="ghost"
          >
            <BellIcon />
            {deadlines.length > 0 ? <ToolbarButtonDot /> : null}
          </ToolbarIconButton>
        }
      />
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Next {noticeDays} days</DropdownMenuLabel>
          {deadlines.map((application) => (
            <DropdownMenuItem
              key={application.id}
              render={
                <Link
                  params={{ applicationId: application.id }}
                  to="/applications/$applicationId"
                />
              }
            >
              <span className="min-w-0 flex-1 truncate">{application.title}</span>
              <span className="text-muted-foreground text-xs tabular-nums">
                {formatShortDay(application.deadline)}
              </span>
            </DropdownMenuItem>
          ))}
          {deadlines.length === 0 ? (
            <p className="px-2 py-3 text-muted-foreground text-sm">
              {isError ? "Could not load the deadlines." : "No deadline in the next two weeks."}
            </p>
          ) : null}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
