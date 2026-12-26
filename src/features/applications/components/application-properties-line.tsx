import { formatShortDay } from "~/core/lib/dates";
import { LOCALE_LABELS } from "~/core/lib/locales";
import { OPPORTUNITY_TYPE_LABELS } from "~/features/opportunities/model/opportunity-labels";

import type { ApplicationDisplayProperty } from "../application.store";
import type { ApplicationListItem } from "../model/application-list-item";
import { ApplicationPriorityLabel } from "./application-priority-label";
import { ApplicationStatusDot } from "./application-status-dot";

type ApplicationPropertiesLineProps = {
  application: ApplicationListItem;
  visible: Record<ApplicationDisplayProperty, boolean>;
};

/** The states and the dates of an application, as far as the reader wants to see them. */
export function ApplicationPropertiesLine({
  application,
  visible,
}: ApplicationPropertiesLineProps) {
  return (
    <>
      {visible.type ? <span>{OPPORTUNITY_TYPE_LABELS[application.type]}</span> : null}
      {visible.locale ? <span>{LOCALE_LABELS[application.locale]}</span> : null}
      {visible.progress ? (
        <span className="tabular-nums" title="Requirements complete">
          {application.completedRequirements}/{application.requirementCount}
        </span>
      ) : null}
      {visible.priority ? <ApplicationPriorityLabel priority={application.priority} /> : null}
      {visible.status ? <ApplicationStatusDot status={application.status} /> : null}
      {visible.deadline ? (
        <span className="tabular-nums">
          {application.deadline ? formatShortDay(application.deadline) : "No deadline"}
        </span>
      ) : null}
    </>
  );
}
