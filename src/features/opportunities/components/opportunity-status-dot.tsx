import { StatusDot } from "~/core/ui/components/status-dot";

import { OPPORTUNITY_STATUS_LABELS, OPPORTUNITY_STATUS_TONES } from "../model/opportunity-labels";
import type { OpportunityStatus } from "../opportunity.contracts";

type OpportunityStatusDotProps = { className?: string; status: OpportunityStatus };

export function OpportunityStatusDot({ className, status }: OpportunityStatusDotProps) {
  return (
    <StatusDot className={className} tone={OPPORTUNITY_STATUS_TONES[status]}>
      {OPPORTUNITY_STATUS_LABELS[status]}
    </StatusDot>
  );
}
