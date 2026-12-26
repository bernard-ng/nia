import type { ReactNode } from "react";

import { Field, FieldError } from "./field";
import { PropertyPillProvider } from "./property-pill";

type PillFieldProps = {
  /** A `SelectPill`, a `SearchPill`, a `DatePill` or a `TextPill`. */
  children: ReactNode;
  disabled?: boolean;
  errors?: readonly ({ message?: string } | undefined)[];
  label: string;
};

/** One property of a composer: its pill, then what is wrong with it. */
export function PillField({ children, disabled, errors = [], label }: PillFieldProps) {
  const isInvalid = errors.some(Boolean);

  return (
    <Field data-invalid={isInvalid || undefined}>
      <PropertyPillProvider disabled={disabled} invalid={isInvalid || undefined} label={label}>
        {children}
      </PropertyPillProvider>
      <FieldError errors={[...errors]} />
    </Field>
  );
}
