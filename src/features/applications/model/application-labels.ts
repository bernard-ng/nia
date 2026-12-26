import type { StatusTone } from "~/core/ui/components/status-dot";

import type { ApplicationPriority, ApplicationStatus } from "../application.contracts";

/** The statuses in the order an application goes through them. */
export const APPLICATION_STATUS_ORDER: readonly ApplicationStatus[] = [
  "preparing",
  "submitted",
  "under_review",
  "interview",
  "offer",
  "accepted",
  "rejected",
  "withdrawn",
];

export const APPLICATION_STATUS_LABELS = {
  accepted: "Accepted",
  interview: "Interview",
  offer: "Offer",
  preparing: "Preparing",
  rejected: "Rejected",
  submitted: "Submitted",
  under_review: "Under review",
  withdrawn: "Withdrawn",
} satisfies Record<ApplicationStatus, string>;

export const APPLICATION_STATUS_TONES = {
  accepted: "success",
  interview: "info",
  offer: "success",
  preparing: "warning",
  rejected: "danger",
  submitted: "info",
  under_review: "info",
  withdrawn: "neutral",
} satisfies Record<ApplicationStatus, StatusTone>;

/** Most pressing first. */
export const APPLICATION_PRIORITY_ORDER: readonly ApplicationPriority[] = [
  "urgent",
  "high",
  "medium",
  "low",
];

export const APPLICATION_PRIORITY_LABELS = {
  high: "High",
  low: "Low",
  medium: "Medium",
  urgent: "Urgent",
} satisfies Record<ApplicationPriority, string>;

const closedStatuses: ReadonlySet<ApplicationStatus> = new Set([
  "accepted",
  "rejected",
  "withdrawn",
]);

/** Nothing is left to do: the application has its answer, or was withdrawn. */
export function isClosedStatus(status: ApplicationStatus) {
  return closedStatuses.has(status);
}
