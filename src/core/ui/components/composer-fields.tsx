import type { ComponentProps } from "react";

import { BorderlessInput } from "./borderless-input";
import { BorderlessTextarea } from "./borderless-textarea";
import { FieldError } from "./field";

type ComposerFieldProps = {
  errors?: readonly ({ message?: string } | undefined)[];
  /** Read by screen readers. The placeholder says it to the others. */
  label: string;
  onChange: (value: string) => void;
};

type ComposerTitleFieldProps = ComposerFieldProps &
  Omit<ComponentProps<typeof BorderlessInput>, "aria-label" | "onChange">;

type ComposerTextFieldProps = ComposerFieldProps &
  Omit<ComponentProps<typeof BorderlessTextarea>, "aria-label" | "onChange">;

/** The name of what a composer creates, then what is wrong with it. */
export function ComposerTitleField({
  errors = [],
  label,
  onChange,
  ...props
}: ComposerTitleFieldProps) {
  return (
    <div>
      <BorderlessInput
        aria-invalid={errors.some(Boolean) || undefined}
        aria-label={label}
        onChange={(event) => onChange(event.target.value)}
        {...props}
      />
      <FieldError errors={[...errors]} />
    </div>
  );
}

export function ComposerTextField({
  errors = [],
  label,
  onChange,
  ...props
}: ComposerTextFieldProps) {
  return (
    <div>
      <BorderlessTextarea
        aria-invalid={errors.some(Boolean) || undefined}
        aria-label={label}
        onChange={(event) => onChange(event.target.value)}
        {...props}
      />
      <FieldError errors={[...errors]} />
    </div>
  );
}
