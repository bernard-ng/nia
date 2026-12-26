import { Link } from "@tanstack/react-router";

import { formatDay } from "~/core/lib/dates";
import { LOCALE_LABELS } from "~/core/lib/locales";
import {
  EmptyProperty,
  Property,
  PropertyCard,
  PropertyLink,
  PropertyPanel,
} from "~/core/ui/components/property-panel";

import { OPPORTUNITY_TYPE_LABELS } from "../model/opportunity-labels";
import type { OpportunitySummary } from "../opportunity.contracts";
import type { LinkedApplication } from "./opportunity-application";
import { OpportunityStatusDot } from "./opportunity-status-dot";

type OpportunityPropertiesProps = {
  application: LinkedApplication;
  opportunity: OpportunitySummary;
};

export function OpportunityProperties({ application, opportunity }: OpportunityPropertiesProps) {
  return (
    <PropertyPanel label="Opportunity properties">
      <PropertyCard title="Properties">
        <Property label="Status">
          <OpportunityStatusDot className="text-sm" status={opportunity.status} />
        </Property>
        <Property label="Type">{OPPORTUNITY_TYPE_LABELS[opportunity.type]}</Property>
        <Property label="Organization">{opportunity.organization}</Property>
        <Property label="Location">{opportunity.location || <EmptyProperty />}</Property>
        <Property label="Language">{LOCALE_LABELS[opportunity.sourceLocale]}</Property>
        <Property label="Deadline">{formatDay(opportunity.deadline)}</Property>
      </PropertyCard>
      <PropertyCard title="Application">
        <Property label="Linked to">
          {application ? (
            <PropertyLink
              render={
                <Link
                  params={{ applicationId: application.id }}
                  to="/applications/$applicationId"
                />
              }
            >
              {application.title}
            </PropertyLink>
          ) : (
            <EmptyProperty>None</EmptyProperty>
          )}
        </Property>
        {application ? (
          <Property label="Requirements">
            <span className="tabular-nums">
              {application.completedRequirements} of {application.requirementCount}
            </span>
          </Property>
        ) : null}
      </PropertyCard>
    </PropertyPanel>
  );
}
