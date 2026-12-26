import { Link } from "@tanstack/react-router";

import { formatDay } from "~/core/lib/dates";
import { LOCALE_LABELS } from "~/core/lib/locales";
import { Progress } from "~/core/ui/components/progress";
import {
  EmptyProperty,
  Property,
  PropertyCard,
  PropertyLink,
  PropertyPanel,
} from "~/core/ui/components/property-panel";
import { OPPORTUNITY_TYPE_LABELS } from "~/features/opportunities/model/opportunity-labels";

import type { ApplicationDetail } from "../application.contracts";
import { applicationCompletion, applicationIdentifier } from "../model/application-list-item";
import { ApplicationPriorityLabel } from "./application-priority-label";
import { ApplicationStatusDot } from "./application-status-dot";

type ApplicationPropertiesProps = { application: ApplicationDetail };

export function ApplicationProperties({ application }: ApplicationPropertiesProps) {
  const completion = applicationCompletion(application);

  return (
    <PropertyPanel label="Application properties">
      <PropertyCard title="Properties">
        <Property label="Status">
          <ApplicationStatusDot className="text-sm" status={application.status} />
        </Property>
        <Property label="Priority">
          <ApplicationPriorityLabel priority={application.priority} />
        </Property>
        <Property label="Deadline">
          {application.deadline ? (
            formatDay(application.deadline)
          ) : (
            <EmptyProperty>None</EmptyProperty>
          )}
        </Property>
        <Property label="Language">{LOCALE_LABELS[application.locale]}</Property>
        <Property label="Identifier">{applicationIdentifier(application.id)}</Property>
      </PropertyCard>
      <PropertyCard title="Progress">
        <Property label="Requirements">
          <span className="tabular-nums">
            {application.completedRequirements} of {application.requirementCount}
          </span>
        </Property>
        <Property label="Complete">
          <span className="flex items-center gap-2 tabular-nums">
            <Progress aria-label="Requirements complete" className="flex-1" value={completion} />
            {completion}%
          </span>
        </Property>
      </PropertyCard>
      <PropertyCard title="Context">
        <Property label="Opportunity">
          <PropertyLink
            render={
              <Link
                params={{ opportunityId: application.opportunityId }}
                to="/opportunities/$opportunityId"
              />
            }
          >
            {application.title}
          </PropertyLink>
        </Property>
        <Property label="Organization">{application.organization}</Property>
        <Property label="Type">{OPPORTUNITY_TYPE_LABELS[application.type]}</Property>
        <Property label="Profile">
          {application.profileId ? (
            <PropertyLink
              render={
                <Link params={{ profileId: application.profileId }} to="/profile/$profileId" />
              }
            >
              {application.profileName}
            </PropertyLink>
          ) : (
            <EmptyProperty>Unassigned</EmptyProperty>
          )}
        </Property>
      </PropertyCard>
    </PropertyPanel>
  );
}
