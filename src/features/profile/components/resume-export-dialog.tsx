import { useMutation } from "@tanstack/react-query";
import { DownloadIcon } from "lucide-react";
import { useState } from "react";

import type { ContentLocale } from "~/core/api/contracts";
import { downloadBase64File } from "~/core/lib/files/download-file";
import { localeOptions } from "~/core/lib/locales";
import { CardList, CardListRow } from "~/core/ui/components/card-list";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/core/ui/components/dialog";
import { FieldError } from "~/core/ui/components/field";
import { SelectField } from "~/core/ui/components/form-fields";
import { SubmitButton } from "~/core/ui/components/submit-button";
import { entryTitle } from "~/features/career/model/career-entry-text";
import { groupByCareerSection } from "~/features/career/model/career-sections";

import { fullResumeSelection, toggleValue } from "../model/resume-selection";
import type { ResumeSectionKey } from "../profile.contracts";
import { type ProfileDetail, exportProfileResumeMutation } from "../profile.queries";
import { ResumeChoice } from "./resume-choice";

type ResumeExportDialogProps = {
  onOpenChange: (open: boolean) => void;
  open: boolean;
  profile: ProfileDetail;
};

export function ResumeExportDialog({ onOpenChange, open, profile }: ResumeExportDialogProps) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Download the resume</DialogTitle>
          <DialogDescription>Choose its language and what it holds.</DialogDescription>
        </DialogHeader>
        <ResumeExportForm onExported={() => onOpenChange(false)} profile={profile} />
      </DialogContent>
    </Dialog>
  );
}

type ResumeExportFormProps = { onExported: () => void; profile: ProfileDetail };

type ResumeSection = {
  entries: { id: string; isIncluded: boolean; label: string; onToggle: () => void }[];
  key: ResumeSectionKey;
  label: string;
};

function ResumeExportForm({ onExported, profile }: ResumeExportFormProps) {
  const [locale, setLocale] = useState<ContentLocale>(profile.primaryLocale);
  const [selection, setSelection] = useState(() => fullResumeSelection(profile));
  const exportResume = useMutation({
    ...exportProfileResumeMutation(),
    onSuccess: (file) => {
      downloadBase64File(file);
      onExported();
    },
  });

  const sections: ResumeSection[] = [
    { entries: [], key: "summary", label: "Summary" },
    {
      entries: profile.experience.map((experience) => ({
        id: experience.id,
        isIncluded: selection.includedExperienceIds.includes(experience.id),
        label: `${entryTitle(experience, locale)} · ${experience.organization}`,
        onToggle: () =>
          setSelection((current) => ({
            ...current,
            includedExperienceIds: toggleValue(current.includedExperienceIds, experience.id),
          })),
      })),
      key: "experience",
      label: "Experience",
    },
    ...groupByCareerSection(profile.items).map(
      ({ items, kind, label }): ResumeSection => ({
        entries: items.map((item) => ({
          id: item.id,
          isIncluded: selection.includedItemIds.includes(item.id),
          label: entryTitle(item, locale),
          onToggle: () =>
            setSelection((current) => ({
              ...current,
              includedItemIds: toggleValue(current.includedItemIds, item.id),
            })),
        })),
        key: kind,
        label,
      }),
    ),
  ];

  return (
    <form
      className="flex min-w-0 flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        exportResume.mutate({ ...selection, id: profile.id, locale });
      }}
    >
      <SelectField label="Language" onChange={setLocale} options={localeOptions} value={locale} />
      <CardList>
        {sections.map((section) => {
          const isIncluded = selection.includedSections.includes(section.key);

          return (
            <CardListRow className="flex-col items-stretch gap-2" key={section.key}>
              <ResumeChoice
                count={
                  section.entries.length > 0
                    ? `${section.entries.filter((entry) => entry.isIncluded).length} of ${section.entries.length}`
                    : undefined
                }
                isChecked={isIncluded}
                label={section.label}
                onToggle={() =>
                  setSelection((current) => ({
                    ...current,
                    includedSections: toggleValue(current.includedSections, section.key),
                  }))
                }
              />
              {isIncluded && section.entries.length > 0 ? (
                <div className="flex flex-col gap-2 pl-6.5">
                  {section.entries.map((entry) => (
                    <ResumeChoice
                      isChecked={entry.isIncluded}
                      isMuted
                      key={entry.id}
                      label={entry.label}
                      onToggle={entry.onToggle}
                    />
                  ))}
                </div>
              ) : null}
            </CardListRow>
          );
        })}
      </CardList>
      <DialogFooter className="items-center">
        {exportResume.isError ? (
          <FieldError className="mr-auto pl-1">Could not make the PDF. Try again.</FieldError>
        ) : null}
        <SubmitButton
          disabled={selection.includedSections.length === 0}
          isSubmitting={exportResume.isPending}
        >
          <span className="flex items-center gap-1.5">
            <DownloadIcon />
            Download PDF
          </span>
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}
