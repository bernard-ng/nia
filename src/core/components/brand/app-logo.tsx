import iconPrimaryUrl from "~/assets/icon-primary.svg";
import { cn } from "~/core/lib/utils";

export function AppLogo({ className }: { className?: string }) {
  return (
    <img
      alt=""
      aria-hidden="true"
      className={cn("shrink-0 object-contain", className)}
      src={iconPrimaryUrl}
    />
  );
}
