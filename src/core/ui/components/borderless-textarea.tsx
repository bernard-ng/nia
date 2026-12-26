import type { ComponentProps } from "react";

import { cn } from "../lib/utils";

/** A text typed straight on the dialog, under its name. It has no box and grows with what is written. */
export function BorderlessTextarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "field-sizing-content block max-h-80 min-h-16 w-full resize-none bg-transparent text-[0.9375rem] leading-6 outline-none placeholder:text-(--title-placeholder) disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      data-slot="borderless-textarea"
      {...props}
    />
  );
}
