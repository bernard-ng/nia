import { Link } from "@tanstack/react-router";

import { CardList, CardListRow } from "~/core/ui/components/card-list";
import { EmptyNote } from "~/core/ui/components/empty-note";
import { RecordLink } from "~/core/ui/components/record-list";
import { StackedCell } from "~/core/ui/components/stacked-cell";

import type { getOpportunity } from "../opportunity.functions";

export type LinkedApplication = NonNullable<
  Awaited<ReturnType<typeof getOpportunity>>
>["application"];

type OpportunityApplicationProps = { application: LinkedApplication };

export function OpportunityApplication({ application }: OpportunityApplicationProps) {
  if (!application) {
    return <EmptyNote>No application yet. Start one from the applications page.</EmptyNote>;
  }

  return (
    <CardList>
      <CardListRow>
        <StackedCell
          caption={`${application.completedRequirements} of ${application.requirementCount} requirements complete`}
        >
          <RecordLink
            className="font-medium text-sm"
            render={
              <Link params={{ applicationId: application.id }} to="/applications/$applicationId" />
            }
          >
            {application.title}
          </RecordLink>
        </StackedCell>
      </CardListRow>
    </CardList>
  );
}
