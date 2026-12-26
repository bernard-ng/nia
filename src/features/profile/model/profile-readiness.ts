import type { ProfileSummary } from "../profile.contracts";

export type ProfileReadiness = "needs_work" | "ready";

const readyCompleteness = 80;

export const PROFILE_READINESS_LABELS = {
  needs_work: "Needs work",
  ready: "Ready",
} satisfies Record<ProfileReadiness, string>;

export function profileReadiness({
  completeness,
}: Pick<ProfileSummary, "completeness">): ProfileReadiness {
  return completeness >= readyCompleteness ? "ready" : "needs_work";
}
