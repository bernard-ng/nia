import { CheckIcon, ChevronsUpDown } from "lucide-react";
import { type ReactNode, useState } from "react";

import { cn } from "~/core/lib/utils";

import { Button } from "./button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "./command";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

export type PropertySelectorOption<T extends string> = {
  value: T;
  label: string;
  icon?: ReactNode;
  detail?: string;
};

export function PropertySelector<T extends string>({
  value,
  options,
  onChange,
  placeholder = "Select…",
  searchPlaceholder = "Search…",
  emptyText = "No options found.",
  disabled,
  className,
}: {
  value: T | "";
  options: readonly PropertySelectorOption<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger asChild>
        <Button
          aria-expanded={open}
          className={cn("h-9 w-full min-w-0 justify-start gap-2 px-3 font-normal", className)}
          disabled={disabled}
          role="combobox"
          size="sm"
          type="button"
          variant="secondary"
        >
          {selected?.icon}
          <span
            className={cn(
              "min-w-0 flex-1 truncate text-left",
              !selected && "text-muted-foreground",
            )}
          >
            {selected?.label ?? placeholder}
          </span>
          <ChevronsUpDown className="ml-auto size-3.5 shrink-0 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="min-w-[var(--radix-popper-anchor-width)] p-0">
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList>
            <CommandEmpty>{emptyText}</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  className="flex items-center gap-2"
                  key={option.value}
                  onSelect={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  value={`${option.label} ${option.detail ?? ""}`}
                >
                  <span className="flex size-4 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-4">
                    {option.icon}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  {value === option.value && <CheckIcon className="size-4 shrink-0" />}
                  {option.detail && (
                    <span className="max-w-36 truncate text-xs text-muted-foreground">
                      {option.detail}
                    </span>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
