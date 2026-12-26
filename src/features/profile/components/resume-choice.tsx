import { useId } from "react";

import { Checkbox } from "~/core/ui/components/checkbox";
import { cn } from "~/core/ui/lib/utils";

type ResumeChoiceProps = {
  /** How many entries of the section are chosen. */
  count?: string;
  isChecked: boolean;
  isMuted?: boolean;
  label: string;
  onToggle: () => void;
};

export function ResumeChoice({ count, isChecked, isMuted, label, onToggle }: ResumeChoiceProps) {
  const id = useId();

  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <Checkbox checked={isChecked} id={id} onCheckedChange={onToggle} />
      <label
        className={cn(
          "min-w-0 flex-1 truncate text-sm",
          isMuted ? "text-muted-foreground" : "font-medium",
        )}
        htmlFor={id}
      >
        {label}
      </label>
      {count ? <span className="type-caption tabular-nums">{count}</span> : null}
    </div>
  );
}
