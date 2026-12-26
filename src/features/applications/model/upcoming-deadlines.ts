import type { ApplicationSummary } from "../application.contracts";
import { isClosedStatus } from "./application-labels";

/** The open applications due between two days, both included, the nearest first. */
export function upcomingDeadlines<
  Application extends Pick<ApplicationSummary, "deadline" | "status">,
>(applications: readonly Application[], from: string, to: string) {
  return applications
    .filter(
      (application): application is Application & { deadline: string } =>
        !isClosedStatus(application.status) &&
        application.deadline !== null &&
        application.deadline >= from &&
        application.deadline <= to,
    )
    .sort((left, right) => left.deadline.localeCompare(right.deadline));
}
