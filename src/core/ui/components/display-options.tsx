import { Settings2Icon } from "lucide-react";
import { type ReactNode, useId } from "react";

import { Button } from "./button";
import { ToolbarButtonDot, ToolbarIconButton } from "./page-toolbar";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";
import { Switch } from "./switch";

type DisplayOptionsProps = {
  children: ReactNode;
  /** Something is no longer the default: the button has a dot, and the panel a way back. */
  isCustomized: boolean;
  onReset: () => void;
};

type DisplaySelectProps<Value extends string> = {
  label: string;
  onChange: (value: Value) => void;
  options: readonly { label: string; value: Value }[];
  value: Value;
};

type DisplaySwitchProps = {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
};

type DisplayPropertiesProps<Key extends string> = {
  label: string;
  onToggle: (key: Key) => void;
  options: readonly { key: Key; label: string }[];
  visible: Record<Key, boolean>;
};

/** How a page that is not a table is shown: its groups, its order and its properties. */
export function DisplayOptions({ children, isCustomized, onReset }: DisplayOptionsProps) {
  return (
    <Popover>
      <PopoverTrigger
        render={
          <ToolbarIconButton className="relative" label="Display" type="button">
            <Settings2Icon />
            {isCustomized ? <ToolbarButtonDot /> : null}
          </ToolbarIconButton>
        }
      />
      <PopoverContent align="end" className="w-75 gap-0 p-0 text-xs">
        {children}
        {isCustomized ? (
          <div className="flex justify-end border-t px-2 py-1.5">
            <Button onClick={onReset} size="xs" type="button" variant="ghost">
              Reset
            </Button>
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

export function DisplayOptionsGroup({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-2.5 px-4 py-3 not-first:border-t">{children}</div>;
}

export function DisplaySelect<Value extends string>({
  label,
  onChange,
  options,
  value,
}: DisplaySelectProps<Value>) {
  return (
    <div className="flex items-center gap-1">
      <span className="mr-auto font-medium text-muted-foreground">{label}</span>
      <Select
        items={options}
        onValueChange={(nextValue) => {
          if (nextValue) {
            onChange(nextValue as Value);
          }
        }}
        value={value}
      >
        <SelectTrigger aria-label={label} size="sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="end" alignItemWithTrigger={false} data-size="sm">
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function DisplaySwitch({ checked, label, onChange }: DisplaySwitchProps) {
  const id = useId();

  return (
    <div className="flex min-h-6 items-center justify-between gap-2">
      <label className="font-medium text-muted-foreground" htmlFor={id}>
        {label}
      </label>
      <Switch checked={checked} id={id} onCheckedChange={onChange} />
    </div>
  );
}

export function DisplayProperties<Key extends string>({
  label,
  onToggle,
  options,
  visible,
}: DisplayPropertiesProps<Key>) {
  return (
    <>
      <span className="font-medium text-muted-foreground">{label}</span>
      <div className="flex flex-wrap gap-1">
        {options.map((option) => (
          <button
            aria-pressed={visible[option.key]}
            className="h-6 cursor-pointer rounded-full border border-control-border bg-control px-2 font-medium text-muted-foreground shadow-control outline-none transition-colors duration-100 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 aria-pressed:border-transparent aria-pressed:bg-secondary aria-pressed:text-secondary-foreground aria-pressed:shadow-none"
            key={option.key}
            onClick={() => onToggle(option.key)}
            type="button"
          >
            {option.label}
          </button>
        ))}
      </div>
    </>
  );
}
