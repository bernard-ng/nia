import { Link } from "@tanstack/react-router";

import { Button } from "~/core/ui/components/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "~/core/ui/components/command";
import { matchKeywords } from "~/core/ui/lib/command-filter";

export type CareerEntryGroup = {
  entries: readonly { caption: string; id: string; title: string }[];
  label: string;
};

type CareerEntryPickerProps = {
  groups: readonly CareerEntryGroup[];
  isPending: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (id: string) => void;
  open: boolean;
  title: string;
};

/** Adds entries of the library to a profile. It stays open, to add several. */
export function CareerEntryPicker({
  groups,
  isPending,
  onOpenChange,
  onSelect,
  open,
  title,
}: CareerEntryPickerProps) {
  return (
    <CommandDialog filter={matchKeywords} onOpenChange={onOpenChange} open={open} title={title}>
      <CommandInput placeholder={`${title}…`} />
      <CommandList>
        <CommandEmpty>Nothing left to add.</CommandEmpty>
        {groups.map((group) => (
          <CommandGroup heading={group.label} key={group.label}>
            {group.entries.map((entry) => (
              <CommandItem
                disabled={isPending}
                key={entry.id}
                keywords={[entry.title, entry.caption]}
                onSelect={() => onSelect(entry.id)}
                value={entry.id}
              >
                <span className="truncate">{entry.title}</span>
                <span className="ml-auto truncate text-muted-foreground text-xs">
                  {entry.caption}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
      <div className="flex items-center justify-between gap-3 border-t px-4.5 py-2">
        <p className="type-caption">New entries are written in the career library.</p>
        <Button nativeButton={false} render={<Link to="/career" />} size="sm" variant="ghost">
          Open the library
        </Button>
      </div>
    </CommandDialog>
  );
}
