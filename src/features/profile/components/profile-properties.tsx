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

import type { ProfileDetail } from "../profile.queries";

type ProfilePropertiesProps = { profile: ProfileDetail };

export function ProfileProperties({ profile }: ProfilePropertiesProps) {
  const { identity } = profile;

  return (
    <PropertyPanel label="Profile properties">
      <PropertyCard title="Properties">
        <Property label="Completeness">
          <span className="flex items-center gap-2 tabular-nums">
            <Progress
              aria-label="Profile completeness"
              className="flex-1"
              value={profile.completeness}
            />
            {profile.completeness}%
          </span>
        </Property>
        <Property label="Primary language">{LOCALE_LABELS[profile.primaryLocale]}</Property>
        <Property label="Updated">{formatDay(profile.updatedAt)}</Property>
      </PropertyCard>
      <PropertyCard title="Identity">
        <Property label="Full name">{identity.fullName}</Property>
        <Property label="Email">{identity.email}</Property>
        <Property label="Phone">{identity.phoneNumber || <EmptyProperty />}</Property>
        <Property label="Address">{identity.physicalAddress || <EmptyProperty />}</Property>
      </PropertyCard>
      {identity.links.length > 0 ? (
        <PropertyCard title="Links">
          {identity.links.map((link) => (
            <Property key={link.id} label={link.label}>
              <PropertyLink
                render={
                  // biome-ignore lint/a11y/useAnchorContent: the content comes from PropertyLink.
                  <a href={link.url} rel="noreferrer" target="_blank" />
                }
              >
                {link.url.replace(/^https?:\/\/(www\.)?/, "")}
              </PropertyLink>
            </Property>
          ))}
        </PropertyCard>
      ) : null}
    </PropertyPanel>
  );
}
