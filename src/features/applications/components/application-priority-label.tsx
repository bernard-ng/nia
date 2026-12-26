import type { ApplicationPriority } from "../application.contracts";
import { APPLICATION_PRIORITY_LABELS } from "../model/application-labels";
import { ApplicationPriorityIcon } from "./application-priority-icon";

type ApplicationPriorityLabelProps = { priority: ApplicationPriority };

export function ApplicationPriorityLabel({ priority }: ApplicationPriorityLabelProps) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <ApplicationPriorityIcon className="size-3.5 text-muted-foreground" priority={priority} />
      {APPLICATION_PRIORITY_LABELS[priority]}
    </span>
  );
}
