import type { ComponentProps } from "react";

import { cn } from "../lib/utils";

/** The name of what a form creates, typed straight on the dialog. It has no box, so its placeholder says what to write. */
export function BorderlessInput({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "h-7 w-full min-w-0 bg-transparent font-semibold text-lg outline-none placeholder:text-(--title-placeholder) disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      data-slot="borderless-input"
      {...props}
    />
  );
}
