import type { StatusTone } from "~/core/ui/components/status-dot";

import type { OpportunityStatus, OpportunityType } from "../opportunity.contracts";

export const OPPORTUNITY_TYPE_LABELS = {
  conference: "Conference",
  fellowship: "Fellowship",
  grant: "Grant",
  job: "Job",
  programme: "Programme",
  scholarship: "Scholarship",
  university: "University",
} satisfies Record<OpportunityType, string>;

export const OPPORTUNITY_STATUS_LABELS = {
  closed: "Closed",
  open: "Open",
} satisfies Record<OpportunityStatus, string>;

export const OPPORTUNITY_STATUS_TONES = {
  closed: "neutral",
  open: "success",
} satisfies Record<OpportunityStatus, StatusTone>;
