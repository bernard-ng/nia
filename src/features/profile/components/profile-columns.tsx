import { Link } from "@tanstack/react-router";

import { formatDay } from "~/core/lib/dates";
import type { DataTableColumnDef } from "~/core/ui/components/data-table";
import { Progress } from "~/core/ui/components/progress";
import { RecordLink } from "~/core/ui/components/record-list";
import { StackedCell } from "~/core/ui/components/stacked-cell";
import { StatusDot } from "~/core/ui/components/status-dot";
import { endAlignedColumn, fillColumn } from "~/core/ui/lib/column-meta";

import { PROFILE_READINESS_LABELS, profileReadiness } from "../model/profile-readiness";
import type { ProfileSummary } from "../profile.contracts";

export const profileColumns: DataTableColumnDef<ProfileSummary>[] = [
  {
    accessorKey: "name",
    cell: ({ row: { original } }) => (
      <StackedCell caption={original.headline || "No headline"}>
        <RecordLink
          className="font-medium"
          render={<Link params={{ profileId: original.id }} to="/profile/$profileId" />}
        >
          {original.name}
        </RecordLink>
      </StackedCell>
    ),
    enableHiding: false,
    header: "Profile",
    meta: fillColumn,
  },
  { accessorKey: "headline", header: "Headline" },
  { accessorKey: "fullName", header: "Full name" },
  {
    accessorFn: profileReadiness,
    cell: ({ row: { original } }) => {
      const readiness = profileReadiness(original);

      return (
        <StatusDot tone={readiness === "ready" ? "success" : "warning"}>
          {PROFILE_READINESS_LABELS[readiness]}
        </StatusDot>
      );
    },
    header: "Status",
    id: "readiness",
  },
  {
    accessorKey: "completeness",
    cell: ({ row: { original } }) => (
      <span className="flex items-center gap-2 tabular-nums">
        <Progress
          aria-label={`${original.name} completeness`}
          className="w-16"
          value={original.completeness}
        />
        {original.completeness}%
      </span>
    ),
    header: "Completeness",
  },
  { accessorKey: "experienceCount", header: "Roles", meta: endAlignedColumn },
  { accessorKey: "physicalAddress", header: "Address" },
  {
    accessorKey: "updatedAt",
    cell: ({ row: { original } }) => (
      <span className="tabular-nums">{formatDay(original.updatedAt)}</span>
    ),
    header: "Updated",
  },
];
