import { PencilIcon, Trash2Icon } from "lucide-react";

import { CardListRow } from "~/core/ui/components/card-list";
import { ToolbarIconButton } from "~/core/ui/components/page-toolbar";
import { StackedCell } from "~/core/ui/components/stacked-cell";

import { countProfiles } from "../model/career-entry-text";

type CareerRowProps = {
  caption: string;
  linkedProfileCount: number;
  onDelete: () => void;
  onEdit: () => void;
  title: string;
};

export function CareerRow({
  caption,
  linkedProfileCount,
  onDelete,
  onEdit,
  title,
}: CareerRowProps) {
  return (
    <CardListRow>
      <div className="min-w-0 flex-1">
        <StackedCell caption={caption}>
          <span className="font-medium text-sm">{title}</span>
        </StackedCell>
      </div>
      <span className="type-caption hidden shrink-0 tabular-nums @xl/main:inline">
        {linkedProfileCount === 0 ? "Not used" : countProfiles(linkedProfileCount)}
      </span>
      <div className="flex shrink-0 items-center gap-1">
        <ToolbarIconButton label={`Edit ${title}`} onClick={onEdit} type="button" variant="ghost">
          <PencilIcon />
        </ToolbarIconButton>
        <ToolbarIconButton
          className="hover:text-danger-strong"
          label={`Delete ${title}`}
          onClick={onDelete}
          type="button"
          variant="ghost"
        >
          <Trash2Icon />
        </ToolbarIconButton>
      </div>
    </CardListRow>
  );
}
