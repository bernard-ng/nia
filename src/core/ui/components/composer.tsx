import type { ComponentProps, ReactNode } from "react";

import { cn } from "../lib/utils";
import { DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./dialog";

/** The window of a creation form: a name without a box, then a row of pills, then the action. A form with a long text gives it more width. */
export function ComposerContent({ className, ...props }: ComponentProps<typeof DialogContent>) {
  return (
    <DialogContent
      className={cn(
        "p-3 sm:max-w-lg *:data-[slot=dialog-close]:top-4 *:data-[slot=dialog-close]:right-3.5",
        className,
      )}
      {...props}
    />
  );
}

/** What the reader writes. Its text starts a little inside the pills, and stops before the close button. */
export function ComposerBody({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-2 pt-1 pr-12 pb-2 pl-1.5", className)} {...props} />;
}

/** The visible title of a form that has no name to type, and what its action does. */
export function ComposerHeader({
  description,
  title,
}: {
  description?: ReactNode;
  title: ReactNode;
}) {
  return (
    <DialogHeader className="pt-1.5 pr-12 pl-1.5">
      <DialogTitle>{title}</DialogTitle>
      {description ? <DialogDescription>{description}</DialogDescription> : null}
    </DialogHeader>
  );
}

export function ComposerProperties({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-start gap-1.5 pt-6 *:data-[slot=field]:w-auto **:data-[slot=field-error]:pl-1.5 **:data-[slot=property-pill]:w-fit",
        className,
      )}
      {...props}
    />
  );
}

export function ComposerFooter({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("flex items-center justify-end gap-3 pt-6", className)} {...props} />;
}
