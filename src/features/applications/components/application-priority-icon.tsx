import type { SVGProps } from "react";

import type { ApplicationPriority } from "../application.contracts";

type ApplicationPriorityIconProps = SVGProps<SVGSVGElement> & { priority: ApplicationPriority };

/** Always next to the name of the priority, so screen readers skip it. */
export function ApplicationPriorityIcon({ priority, ...props }: ApplicationPriorityIconProps) {
  if (priority === "urgent") {
    return (
      <svg
        aria-hidden="true"
        fill="currentColor"
        height="16"
        viewBox="0 0 16 16"
        width="16"
        {...props}
      >
        <path d="M3 1C1.91 1 1 1.91 1 3v10c0 1.09.91 2 2 2h10c1.09 0 2-.91 2-2V3c0-1.09-.91-2-2-2H3Zm4 3h2l-.246 4.998H7.25L7 4Zm2 7a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z" />
      </svg>
    );
  }

  const activeBars = priority === "high" ? 3 : priority === "medium" ? 2 : 1;

  return (
    <svg
      aria-hidden="true"
      fill="currentColor"
      height="16"
      viewBox="0 0 16 16"
      width="16"
      {...props}
    >
      <rect height="6" opacity={activeBars >= 1 ? 1 : 0.35} rx="1" width="3" x="1.5" y="8" />
      <rect height="9" opacity={activeBars >= 2 ? 1 : 0.35} rx="1" width="3" x="6.5" y="5" />
      <rect height="12" opacity={activeBars >= 3 ? 1 : 0.35} rx="1" width="3" x="11.5" y="2" />
    </svg>
  );
}
