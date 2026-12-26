import { StatusDot } from "~/core/ui/components/status-dot";

import type { ApplicationStatus } from "../application.contracts";
import { APPLICATION_STATUS_LABELS, APPLICATION_STATUS_TONES } from "../model/application-labels";

type ApplicationStatusDotProps = { className?: string; status: ApplicationStatus };

export function ApplicationStatusDot({ className, status }: ApplicationStatusDotProps) {
  return (
    <StatusDot className={className} tone={APPLICATION_STATUS_TONES[status]}>
      {APPLICATION_STATUS_LABELS[status]}
    </StatusDot>
  );
}
