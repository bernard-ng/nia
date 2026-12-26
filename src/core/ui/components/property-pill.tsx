import {
  type ComponentProps,
  type FocusEvent,
  type ReactNode,
  createContext,
  use,
  useMemo,
} from "react";

import { cn } from "../lib/utils";

type PropertyPillProps = Omit<
  ComponentProps<"button">,
  "aria-describedby" | "aria-invalid" | "aria-label" | "children" | "value"
> & {
  icon?: ReactNode;
  /** What the reader chose. The pill shows its label, dimmed, until there is one. */
  value?: string;
};

type PropertyPillField = {
  describedBy?: string;
  disabled?: boolean;
  id?: string;
  invalid?: boolean;
  /** The name of the property. */
  label: string;
  onBlur?: () => void;
};

type PropertyPillProviderProps = PropertyPillField & { children: ReactNode };

const PropertyPillContext = createContext<PropertyPillField | null>(null);

/** Gives a pill the field it belongs to. */
export function PropertyPillProvider({
  children,
  describedBy,
  disabled,
  id,
  invalid,
  label,
  onBlur,
}: PropertyPillProviderProps) {
  const field = useMemo(
    () => ({ describedBy, disabled, id, invalid, label, onBlur }),
    [describedBy, disabled, id, invalid, label, onBlur],
  );

  return <PropertyPillContext value={field}>{children}</PropertyPillContext>;
}

/** The field of a pill, for what it opens. */
export function usePropertyPillField() {
  const field = use(PropertyPillContext);

  if (!field) {
    throw new Error("A pill must be inside PropertyPillProvider.");
  }

  return field;
}

/** One property of a form, as a pill that opens a small menu. */
export function PropertyPill({ className, icon, onBlur, value, ...props }: PropertyPillProps) {
  const field = usePropertyPillField();

  // The menu that the pill opens also listens to it.
  function handleBlur(event: FocusEvent<HTMLButtonElement>) {
    onBlur?.(event);
    field.onBlur?.();
  }

  return (
    <button
      aria-label={value ? `${field.label}: ${value}` : field.label}
      className={cn(
        "inline-flex h-6 max-w-64 items-center gap-1.5 rounded-full border-[0.5px] border-control-border bg-control pr-2 pl-1.5 font-medium text-foreground text-xs shadow-control outline-none transition-colors duration-150 select-none hover:bg-[#f3f3f3] dark:hover:bg-control-hover focus-visible:border-primary focus-visible:ring-[0.5px] focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive data-popup-open:bg-[#f3f3f3] dark:data-popup-open:bg-control-hover [&_svg]:size-3.5 [&_svg]:shrink-0",
        !value && "text-muted-foreground",
        className,
      )}
      data-slot="property-pill"
      type="button"
      {...props}
      aria-describedby={field.describedBy}
      aria-invalid={field.invalid}
      id={field.id ?? props.id}
      onBlur={handleBlur}
    >
      {icon}
      <span className="truncate">{value || field.label}</span>
    </button>
  );
}
