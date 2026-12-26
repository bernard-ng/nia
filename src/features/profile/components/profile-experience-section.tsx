import { useMutation } from "@tanstack/react-query";
import { PlusIcon } from "lucide-react";
import { useState } from "react";

import type { ContentLocale } from "~/core/api/contracts";
import { CardList } from "~/core/ui/components/card-list";
import { DetailDocumentSection } from "~/core/ui/components/detail-document";
import { EmptyNote } from "~/core/ui/components/empty-note";
import { ToolbarIconButton } from "~/core/ui/components/page-toolbar";
import { entryTitle, experienceCaption } from "~/features/career/model/career-entry-text";

import {
  type ProfileDetail,
  addProfileExperienceMutation,
  removeProfileExperienceMutation,
} from "../profile.queries";
import { CareerEntryPicker } from "./career-entry-picker";
import { ProfileEntryRow } from "./profile-entry-row";

type ProfileExperienceSectionProps = { locale: ContentLocale; profile: ProfileDetail };

export function ProfileExperienceSection({ locale, profile }: ProfileExperienceSectionProps) {
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const addExperience = useMutation(addProfileExperienceMutation());
  const removeExperience = useMutation(removeProfileExperienceMutation());
  const available = profile.availableExperience.map((experience) => ({
    caption: [experience.organization, experience.period].filter(Boolean).join(" · "),
    id: experience.id,
    title:
      (locale === "en" ? experience.enTitle : experience.frTitle) ||
      experience.enTitle ||
      experience.frTitle,
  }));

  return (
    <DetailDocumentSection
      actions={
        <ToolbarIconButton
          label="Add an experience"
          onClick={() => setIsPickerOpen(true)}
          type="button"
          variant="ghost"
        >
          <PlusIcon />
        </ToolbarIconButton>
      }
      count={profile.experience.length}
      title="Experience"
    >
      {profile.experience.length > 0 ? (
        <CardList>
          {profile.experience.map((experience) => (
            <ProfileEntryRow
              caption={experienceCaption(experience, locale)}
              description={experience[locale].summary}
              isRemoving={
                removeExperience.isPending &&
                removeExperience.variables.experienceId === experience.id
              }
              key={experience.id}
              onRemove={() =>
                removeExperience.mutate({ experienceId: experience.id, profileId: profile.id })
              }
              title={entryTitle(experience, locale)}
            />
          ))}
        </CardList>
      ) : (
        <EmptyNote>No experience yet.</EmptyNote>
      )}

      <CareerEntryPicker
        groups={available.length > 0 ? [{ entries: available, label: "Experience" }] : []}
        isPending={addExperience.isPending}
        onOpenChange={setIsPickerOpen}
        onSelect={(experienceId) => addExperience.mutate({ experienceId, profileId: profile.id })}
        open={isPickerOpen}
        title="Add an experience"
      />
    </DetailDocumentSection>
  );
}
