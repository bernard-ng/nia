import { Link } from "@tanstack/react-router";

import { formatDay } from "~/core/lib/dates";
import { LOCALE_LABELS } from "~/core/lib/locales";
import type { DataTableColumnDef } from "~/core/ui/components/data-table";
import { RecordLink } from "~/core/ui/components/record-list";
import { StackedCell } from "~/core/ui/components/stacked-cell";
import { fillColumn } from "~/core/ui/lib/column-meta";

import { OPPORTUNITY_TYPE_LABELS } from "../model/opportunity-labels";
import type { OpportunitySummary } from "../opportunity.contracts";
import { OpportunityStatusDot } from "./opportunity-status-dot";

export const opportunityColumns: DataTableColumnDef<OpportunitySummary>[] = [
  {
    accessorKey: "title",
    cell: ({ row: { original } }) => (
      <StackedCell caption={original.location}>
        <RecordLink
          className="font-medium"
          render={
            <Link params={{ opportunityId: original.id }} to="/opportunities/$opportunityId" />
          }
        >
          {original.title}
        </RecordLink>
      </StackedCell>
    ),
    enableHiding: false,
    header: "Opportunity",
    meta: fillColumn,
  },
  { accessorKey: "organization", header: "Organization" },
  {
    accessorKey: "type",
    cell: ({ row: { original } }) => OPPORTUNITY_TYPE_LABELS[original.type],
    header: "Type",
  },
  {
    accessorKey: "status",
    cell: ({ row: { original } }) => <OpportunityStatusDot status={original.status} />,
    header: "Status",
  },
  {
    accessorKey: "sourceLocale",
    cell: ({ row: { original } }) => LOCALE_LABELS[original.sourceLocale],
    header: "Language",
  },
  {
    accessorKey: "deadline",
    cell: ({ row: { original } }) => (
      <span className="tabular-nums">{formatDay(original.deadline)}</span>
    ),
    header: "Deadline",
  },
];
