import { Select as SelectPrimitive } from "@base-ui/react/select";
import type { ReactNode } from "react";

import { PropertyPill, usePropertyPillField } from "./property-pill";
import { Select, SelectContent, SelectItem } from "./select";

type SelectPillProps<Value extends string> = {
  icon?: ReactNode;
  labels: Record<Value, string>;
  onChange: (value: Value) => void;
  options: readonly Value[];
  value: Value | null;
};

/** A property chosen from a short list. A long list is a `SearchPill`. */
export function SelectPill<Value extends string>({
  icon,
  labels,
  onChange,
  options,
  value,
}: SelectPillProps<Value>) {
  const { disabled } = usePropertyPillField();

  return (
    <Select
      disabled={disabled}
      onValueChange={(nextValue) => {
        if (nextValue !== null) {
          onChange(nextValue);
        }
      }}
      value={value}
    >
      <SelectPrimitive.Trigger
        render={<PropertyPill icon={icon} value={value ? labels[value] : undefined} />}
      />
      <SelectContent
        align="start"
        alignItemWithTrigger={false}
        className="w-auto min-w-44"
        sideOffset={6}
      >
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {labels[option]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
