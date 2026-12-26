import { useMutation, useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { LibraryBigIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "~/core/ui/components/button";
import { CardList } from "~/core/ui/components/card-list";
import { CollapsibleSection } from "~/core/ui/components/collapsible-section";
import { ConfirmDialog } from "~/core/ui/components/confirm-dialog";
import { EmptyState } from "~/core/ui/components/empty-state";
import { ListPage } from "~/core/ui/components/list-page";
import { PageColumn } from "~/core/ui/components/page-column";
import { PageHeader } from "~/core/ui/components/page-header";
import { PageToolbar, PageToolbarActions } from "~/core/ui/components/page-toolbar";

import type { ProfileItemKind } from "../career.contracts";
import {
  type CareerExperience,
  type CareerItem,
  careerLibraryQuery,
  deleteCareerExperienceMutation,
  deleteCareerItemMutation,
} from "../career.queries";
import { AddCareerMenu } from "../components/add-career-menu";
import { CareerItemDialog } from "../components/career-item-dialog";
import { CareerRow } from "../components/career-row";
import { ExperienceDialog } from "../components/experience-dialog";
import {
  countProfiles,
  entryTitle,
  experienceCaption,
  itemCaption,
} from "../model/career-entry-text";
import { groupByCareerSection } from "../model/career-sections";

const routeApi = getRouteApi("/career");

type CareerDialog =
  | { experience: CareerExperience; type: "deleteExperience" }
  | { experience?: CareerExperience; type: "experience" }
  | { item: CareerItem; type: "deleteItem" }
  | { item?: CareerItem; kind: ProfileItemKind; type: "item" };

export function CareerLibraryPage() {
  const { data: library } = useQuery({
    ...careerLibraryQuery(),
    initialData: routeApi.useLoaderData(),
  });
  const [dialog, setDialog] = useState<CareerDialog>();
  const deleteExperience = useMutation(deleteCareerExperienceMutation());
  const deleteItem = useMutation(deleteCareerItemMutation());
  const isEmpty = library.experiences.length === 0 && library.items.length === 0;
  const deletedEntry =
    dialog?.type === "deleteExperience"
      ? dialog.experience
      : dialog?.type === "deleteItem"
        ? dialog.item
        : undefined;

  function closeDialog(open: boolean) {
    if (!open) {
      setDialog(undefined);
    }
  }

  return (
    <ListPage>
      <PageToolbar>
        <PageToolbarActions>
          <AddCareerMenu
            onAddExperience={() => setDialog({ type: "experience" })}
            onAddItem={(kind) => setDialog({ kind, type: "item" })}
          />
        </PageToolbarActions>
      </PageToolbar>
      <PageColumn>
        <PageHeader
          description="Write each fact once. Your profiles choose what they show from here."
          title="Career library"
        />
        {isEmpty ? (
          <EmptyState
            description="Start with a role, a degree or a skill."
            icon={<LibraryBigIcon />}
            title="Your library is empty"
          >
            <Button onClick={() => setDialog({ type: "experience" })} size="sm" variant="secondary">
              Add an experience
            </Button>
          </EmptyState>
        ) : (
          <div className="mt-4 flex flex-col gap-8">
            {library.experiences.length > 0 ? (
              <CollapsibleSection
                count={library.experiences.length}
                headingClassName="mb-2 h-7"
                title="Experience"
              >
                <CardList>
                  {library.experiences.map((experience) => (
                    <CareerRow
                      caption={experienceCaption(experience)}
                      key={experience.id}
                      linkedProfileCount={experience.linkedProfileCount}
                      onDelete={() => setDialog({ experience, type: "deleteExperience" })}
                      onEdit={() => setDialog({ experience, type: "experience" })}
                      title={entryTitle(experience)}
                    />
                  ))}
                </CardList>
              </CollapsibleSection>
            ) : null}
            {groupByCareerSection(library.items).map((section) => (
              <CollapsibleSection
                count={section.items.length}
                headingClassName="mb-2 h-7"
                key={section.kind}
                title={section.label}
              >
                <CardList>
                  {section.items.map((item) => (
                    <CareerRow
                      caption={itemCaption(item)}
                      key={item.id}
                      linkedProfileCount={item.linkedProfileCount}
                      onDelete={() => setDialog({ item, type: "deleteItem" })}
                      onEdit={() => setDialog({ item, kind: item.kind, type: "item" })}
                      title={entryTitle(item)}
                    />
                  ))}
                </CardList>
              </CollapsibleSection>
            ))}
          </div>
        )}
      </PageColumn>

      {dialog?.type === "experience" ? (
        <ExperienceDialog experience={dialog.experience} onOpenChange={closeDialog} open />
      ) : null}
      {dialog?.type === "item" ? (
        <CareerItemDialog item={dialog.item} kind={dialog.kind} onOpenChange={closeDialog} open />
      ) : null}
      <ConfirmDialog
        confirmLabel="Delete"
        confirmVariant="destructive"
        description={
          deletedEntry?.linkedProfileCount
            ? `It also disappears from ${countProfiles(deletedEntry.linkedProfileCount)}.`
            : "This cannot be undone."
        }
        onConfirm={async () => {
          if (dialog?.type === "deleteExperience") {
            await deleteExperience.mutateAsync(dialog.experience.id);
          }

          if (dialog?.type === "deleteItem") {
            await deleteItem.mutateAsync(dialog.item.id);
          }
        }}
        onOpenChange={closeDialog}
        open={deletedEntry !== undefined}
        title={deletedEntry ? `Delete “${entryTitle(deletedEntry)}”?` : "Delete this entry?"}
      />
    </ListPage>
  );
}
