import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { type ComponentProps, type KeyboardEvent, type ReactNode, useState } from "react";

import { Popover, PopoverContent } from "./popover";
import { PropertyPill, usePropertyPillField } from "./property-pill";

type TextPillProps = Pick<ComponentProps<"input">, "inputMode" | "maxLength" | "placeholder"> & {
  icon?: ReactNode;
  onChange: (value: string) => void;
  value: string;
};

const inputClassName =
  "w-full bg-transparent px-3.5 text-sm outline-none placeholder:text-placeholder";

/** A short property that the reader types, in a small panel under its pill. */
export function TextPill({
  icon,
  inputMode,
  maxLength,
  onChange,
  placeholder,
  value,
}: TextPillProps) {
  const { disabled, label } = usePropertyPillField();
  const [open, setOpen] = useState(false);

  function closeOnEnter(event: KeyboardEvent) {
    if (event.key === "Enter") {
      event.preventDefault();
      setOpen(false);
    }
  }

  const inputProps = {
    "aria-label": label,
    maxLength,
    onKeyDown: closeOnEnter,
    placeholder: placeholder ?? label,
    value,
  };

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverPrimitive.Trigger
        disabled={disabled}
        render={<PropertyPill icon={icon} value={value.trim()} />}
      />
      <PopoverContent align="start" className="w-64 p-0" sideOffset={6}>
        <input
          {...inputProps}
          className={`${inputClassName} h-9`}
          inputMode={inputMode}
          onChange={(event) => onChange(event.target.value)}
        />
      </PopoverContent>
    </Popover>
  );
}
