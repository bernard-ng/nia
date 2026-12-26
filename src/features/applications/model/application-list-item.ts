import type { ApplicationSummary } from "../application.contracts";

export type ApplicationListItem = ApplicationSummary & {
  /** The percentage of the requirements that are complete. */
  completion: number;
  /** A short reference to read aloud. It is derived from the id, so two applications can share it. */
  identifier: string;
};

type RequirementCounts = Pick<ApplicationSummary, "completedRequirements" | "requirementCount">;

export function applicationCompletion({
  completedRequirements,
  requirementCount,
}: RequirementCounts) {
  if (requirementCount <= 0) {
    return 0;
  }

  return Math.round((completedRequirements / requirementCount) * 100);
}

export function applicationIdentifier(id: string) {
  let hash = 0;

  for (const character of id) {
    hash = (hash * 31 + character.charCodeAt(0)) % 900;
  }

  return `NIA-${String(hash + 100).padStart(3, "0")}`;
}

export function toApplicationListItem(application: ApplicationSummary): ApplicationListItem {
  return {
    ...application,
    completion: applicationCompletion(application),
    identifier: applicationIdentifier(application.id),
  };
}
