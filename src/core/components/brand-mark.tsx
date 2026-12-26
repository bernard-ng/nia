import iconPrimaryUrl from "~/assets/icon-primary.svg";
import { cn } from "~/core/ui/lib/utils";

type BrandMarkProps = { className?: string };

/** The mark of Nia. The favicon uses the same file. */
export function BrandMark({ className }: BrandMarkProps) {
  return (
    <img
      alt=""
      aria-hidden="true"
      className={cn("size-5 shrink-0 object-contain", className)}
      src={iconPrimaryUrl}
    />
  );
}
