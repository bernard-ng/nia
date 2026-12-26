import { XIcon } from "lucide-react";

import { CardListRow } from "~/core/ui/components/card-list";
import { ToolbarIconButton } from "~/core/ui/components/page-toolbar";

type ProfileEntryRowProps = {
  caption: string;
  description: string;
  isRemoving: boolean;
  onRemove: () => void;
  title: string;
  url?: string;
};

export function ProfileEntryRow({
  caption,
  description,
  isRemoving,
  onRemove,
  title,
  url,
}: ProfileEntryRowProps) {
  return (
    <CardListRow className="items-start">
      <div className="min-w-0 flex-1">
        <p className="font-medium text-sm">{title}</p>
        {caption ? <p className="type-caption">{caption}</p> : null}
        {description ? (
          <p className="type-body-muted mt-1 whitespace-pre-wrap">{description}</p>
        ) : null}
        {url ? (
          <a
            className="type-link block truncate text-xs"
            href={url}
            rel="noreferrer"
            target="_blank"
          >
            {url}
          </a>
        ) : null}
      </div>
      <ToolbarIconButton
        disabled={isRemoving}
        label={`Remove ${title} from this profile`}
        onClick={onRemove}
        type="button"
        variant="ghost"
      >
        <XIcon />
      </ToolbarIconButton>
    </CardListRow>
  );
}
