import { type ComponentProps, type ReactNode, useId } from "react";

import { Field, FieldContent, FieldDescription, FieldError, FieldLabel } from "./field";
import { Input } from "./input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";
import { Switch } from "./switch";
import { Textarea } from "./textarea";

type FieldErrors = readonly ({ message?: string } | undefined)[];

type FieldFrameProps = {
  description?: ReactNode;
  errors?: FieldErrors;
  label: string;
  /** What sits at the end of the label, such as a link. */
  labelAction?: ReactNode;
};

type TextFieldProps = Omit<ComponentProps<typeof Input>, "onChange" | "value"> &
  FieldFrameProps & {
    onChange: (value: string) => void;
    value: string;
  };

type TextareaFieldProps = Omit<ComponentProps<typeof Textarea>, "onChange" | "value"> &
  FieldFrameProps & {
    onChange: (value: string) => void;
    value: string;
  };

type SelectFieldProps<Value extends string> = FieldFrameProps & {
  disabled?: boolean;
  onChange: (value: Value) => void;
  options: readonly { label: string; value: Value }[];
  placeholder?: string;
  value: Value | "";
};

type SwitchFieldProps = {
  checked: boolean;
  description?: ReactNode;
  label: string;
  onChange: (checked: boolean) => void;
};

/** One line of text with its label, its help and its error. The `className` is for the whole field. */
export function TextField({
  className,
  description,
  errors,
  id,
  label,
  labelAction,
  onChange,
  ...props
}: TextFieldProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const isInvalid = hasError(errors);

  return (
    <Field className={className} data-invalid={isInvalid}>
      <FieldHeading htmlFor={controlId} label={label} labelAction={labelAction} />
      <Input
        aria-invalid={isInvalid || undefined}
        id={controlId}
        onChange={(event) => onChange(event.target.value)}
        {...props}
      />
      <FieldNotes description={description} errors={errors} />
    </Field>
  );
}

export function TextareaField({
  description,
  errors,
  id,
  label,
  labelAction,
  onChange,
  ...props
}: TextareaFieldProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const isInvalid = hasError(errors);

  return (
    <Field data-invalid={isInvalid}>
      <FieldHeading htmlFor={controlId} label={label} labelAction={labelAction} />
      <Textarea
        aria-invalid={isInvalid || undefined}
        id={controlId}
        onChange={(event) => onChange(event.target.value)}
        {...props}
      />
      <FieldNotes description={description} errors={errors} />
    </Field>
  );
}

export function SelectField<Value extends string>({
  description,
  disabled,
  errors,
  label,
  labelAction,
  onChange,
  options,
  placeholder,
  value,
}: SelectFieldProps<Value>) {
  const id = useId();
  const isInvalid = hasError(errors);

  return (
    <Field data-invalid={isInvalid}>
      <FieldHeading htmlFor={id} label={label} labelAction={labelAction} />
      <Select
        disabled={disabled}
        items={options}
        onValueChange={(nextValue) => {
          if (nextValue) {
            onChange(nextValue as Value);
          }
        }}
        value={value || null}
      >
        <SelectTrigger aria-invalid={isInvalid || undefined} className="w-full" id={id}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldNotes description={description} errors={errors} />
    </Field>
  );
}

/** A choice between on and off: its text on the left, its switch on the right. */
export function SwitchField({ checked, description, label, onChange }: SwitchFieldProps) {
  const id = useId();

  return (
    <Field orientation="horizontal">
      <FieldContent>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {description ? <FieldDescription>{description}</FieldDescription> : null}
      </FieldContent>
      <Switch checked={checked} id={id} onCheckedChange={onChange} />
    </Field>
  );
}

type FieldHeadingProps = { htmlFor: string; label: string; labelAction?: ReactNode };

function FieldHeading({ htmlFor, label, labelAction }: FieldHeadingProps) {
  if (!labelAction) {
    return <FieldLabel htmlFor={htmlFor}>{label}</FieldLabel>;
  }

  return (
    <div className="flex items-center justify-between gap-3">
      <FieldLabel htmlFor={htmlFor}>{label}</FieldLabel>
      {labelAction}
    </div>
  );
}

function FieldNotes({ description, errors }: Pick<FieldFrameProps, "description" | "errors">) {
  return (
    <>
      {description ? <FieldDescription>{description}</FieldDescription> : null}
      {errors ? <FieldError errors={[...errors]} /> : null}
    </>
  );
}

function hasError(errors: FieldErrors | undefined) {
  return Boolean(errors?.some(Boolean));
}
