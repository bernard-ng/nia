import { useMutation } from "@tanstack/react-query";
import { PlusIcon } from "lucide-react";
import { useState } from "react";

import type { ContentLocale } from "~/core/api/contracts";
import { CardList } from "~/core/ui/components/card-list";
import { DetailDocumentSection } from "~/core/ui/components/detail-document";
import { EmptyNote } from "~/core/ui/components/empty-note";
import { ToolbarIconButton } from "~/core/ui/components/page-toolbar";
import { entryTitle, itemCaption } from "~/features/career/model/career-entry-text";
import { groupByCareerSection } from "~/features/career/model/career-sections";

import {
  type ProfileDetail,
  addProfileItemMutation,
  removeProfileItemMutation,
} from "../profile.queries";
import { CareerEntryPicker } from "./career-entry-picker";
import { ProfileEntryRow } from "./profile-entry-row";

type ProfileItemSectionsProps = { locale: ContentLocale; profile: ProfileDetail };

/** Education, skills and the other parts of the resume, one section for each kind in use. */
export function ProfileItemSections({ locale, profile }: ProfileItemSectionsProps) {
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const addItem = useMutation(addProfileItemMutation());
  const removeItem = useMutation(removeProfileItemMutation());
  const sections = groupByCareerSection(profile.items);
  const available = groupByCareerSection(profile.availableItems).map(({ items, label }) => ({
    entries: items.map((item) => ({
      caption: item.organization,
      id: item.id,
      title: (locale === "en" ? item.enTitle : item.frTitle) || item.enTitle || item.frTitle,
    })),
    label,
  }));

  return (
    <>
      <DetailDocumentSection
        actions={
          <ToolbarIconButton
            label="Add an entry"
            onClick={() => setIsPickerOpen(true)}
            type="button"
            variant="ghost"
          >
            <PlusIcon />
          </ToolbarIconButton>
        }
        count={profile.items.length}
        title="Other entries"
      >
        {sections.length === 0 ? (
          <EmptyNote>No education, skill or project yet.</EmptyNote>
        ) : (
          <div className="flex flex-col gap-6">
            {sections.map((section) => (
              <section className="flex flex-col gap-2" key={section.kind}>
                <h3 className="type-title-card">{section.label}</h3>
                <CardList>
                  {section.items.map((item) => (
                    <ProfileEntryRow
                      caption={itemCaption(item, locale)}
                      description={item[locale].description}
                      isRemoving={removeItem.isPending && removeItem.variables.itemId === item.id}
                      key={item.id}
                      onRemove={() => removeItem.mutate({ itemId: item.id, profileId: profile.id })}
                      title={entryTitle(item, locale)}
                      url={item.url}
                    />
                  ))}
                </CardList>
              </section>
            ))}
          </div>
        )}
      </DetailDocumentSection>

      <CareerEntryPicker
        groups={available}
        isPending={addItem.isPending}
        onOpenChange={setIsPickerOpen}
        onSelect={(itemId) => addItem.mutate({ itemId, profileId: profile.id })}
        open={isPickerOpen}
        title="Add an entry"
      />
    </>
  );
}
