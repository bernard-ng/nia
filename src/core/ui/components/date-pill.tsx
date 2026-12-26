import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { format, parseISO } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { useState } from "react";

import { Calendar } from "./calendar";
import { Popover, PopoverContent } from "./popover";
import { PropertyPill, usePropertyPillField } from "./property-pill";

type DatePillProps = {
  onChange: (value: string) => void;
  /** An ISO day, or an empty string. */
  value: string;
};

/** A day chosen in a calendar, under its pill. */
export function DatePill({ onChange, value }: DatePillProps) {
  const { disabled } = usePropertyPillField();
  const [isOpen, setIsOpen] = useState(false);
  const selected = value ? parseISO(value) : undefined;

  return (
    <Popover onOpenChange={setIsOpen} open={isOpen}>
      <PopoverPrimitive.Trigger
        disabled={disabled}
        render={
          <PropertyPill
            icon={<CalendarIcon />}
            value={selected ? format(selected, "d MMM yyyy") : undefined}
          />
        }
      />
      <PopoverContent align="start" className="w-auto p-1" sideOffset={6}>
        <Calendar
          defaultMonth={selected}
          mode="single"
          onSelect={(day) => {
            if (day) {
              onChange(format(day, "yyyy-MM-dd"));
              setIsOpen(false);
            }
          }}
          selected={selected}
          weekStartsOn={1}
        />
      </PopoverContent>
    </Popover>
  );
}
