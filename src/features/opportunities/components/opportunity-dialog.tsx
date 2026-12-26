import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { Building2Icon, LanguagesIcon, MapPinIcon, TagIcon } from "lucide-react";
import { useId, useState } from "react";
import type { z } from "zod";

import { addDays, todayIsoDay } from "~/core/lib/dates";
import { LOCALE_LABELS } from "~/core/lib/locales";
import {
  ComposerBody,
  ComposerContent,
  ComposerFooter,
  ComposerProperties,
} from "~/core/ui/components/composer";
import { ComposerTextField, ComposerTitleField } from "~/core/ui/components/composer-fields";
import { DatePill } from "~/core/ui/components/date-pill";
import { Dialog, DialogTitle } from "~/core/ui/components/dialog";
import { FieldError } from "~/core/ui/components/field";
import { PillField } from "~/core/ui/components/pill-field";
import { SelectPill } from "~/core/ui/components/select-pill";
import { SubmitButton } from "~/core/ui/components/submit-button";
import { Switch } from "~/core/ui/components/switch";
import { TextPill } from "~/core/ui/components/text-pill";

import { OPPORTUNITY_TYPE_LABELS } from "../model/opportunity-labels";
import {
  OPPORTUNITY_TYPES,
  type OpportunitySummary,
  createOpportunitySchema,
} from "../opportunity.contracts";
import { createOpportunityMutation, updateOpportunityMutation } from "../opportunity.queries";

type OpportunityDialogProps = {
  onOpenChange: (open: boolean) => void;
  open: boolean;
  /** The opportunity to edit. Without it, the form adds one. */
  opportunity?: OpportunitySummary;
};

export function OpportunityDialog({ onOpenChange, open, opportunity }: OpportunityDialogProps) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <ComposerContent className="sm:max-w-xl">
        <DialogTitle className="sr-only">
          {opportunity ? "Edit opportunity" : "Add an opportunity"}
        </DialogTitle>
        <OpportunityForm onSaved={() => onOpenChange(false)} opportunity={opportunity} />
      </ComposerContent>
    </Dialog>
  );
}

type OpportunityFormProps = { onSaved: () => void; opportunity?: OpportunitySummary };

type OpportunityFormValues = z.infer<typeof createOpportunitySchema>;

const usualDaysToApply = 30;

function OpportunityForm({ onSaved, opportunity }: OpportunityFormProps) {
  const createMoreId = useId();
  const [isCreatingMore, setIsCreatingMore] = useState(false);
  const createOpportunity = useMutation(createOpportunityMutation());
  const updateOpportunity = useMutation(updateOpportunityMutation());
  const form = useForm({
    defaultValues: formValues(opportunity),
    onSubmit: ({ value }) => {
      if (opportunity) {
        updateOpportunity.mutate(
          { ...value, id: opportunity.id, status: opportunity.status },
          { onSuccess: onSaved },
        );

        return;
      }

      createOpportunity.mutate(value, {
        onSuccess: isCreatingMore ? () => form.reset() : onSaved,
      });
    },
    validators: { onSubmit: createOpportunitySchema },
  });
  const isSubmitting = createOpportunity.isPending || updateOpportunity.isPending;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <ComposerBody>
        <form.Field name="title">
          {(field) => (
            <ComposerTitleField
              autoFocus
              errors={field.state.meta.errors}
              label="Title"
              maxLength={120}
              onChange={field.handleChange}
              placeholder="Opportunity title"
              value={field.state.value}
            />
          )}
        </form.Field>
        <form.Field name="description">
          {(field) => (
            <ComposerTextField
              errors={field.state.meta.errors}
              label="Description"
              maxLength={10_000}
              onChange={field.handleChange}
              placeholder="Description, in Markdown…"
              value={field.state.value}
            />
          )}
        </form.Field>
      </ComposerBody>
      <ComposerProperties>
        <form.Field name="type">
          {(field) => (
            <PillField label="Type">
              <SelectPill
                icon={<TagIcon />}
                labels={OPPORTUNITY_TYPE_LABELS}
                onChange={field.handleChange}
                options={OPPORTUNITY_TYPES}
                value={field.state.value}
              />
            </PillField>
          )}
        </form.Field>
        <form.Field name="organization">
          {(field) => (
            <PillField errors={field.state.meta.errors} label="Organization">
              <TextPill
                icon={<Building2Icon />}
                maxLength={120}
                onChange={field.handleChange}
                value={field.state.value}
              />
            </PillField>
          )}
        </form.Field>
        <form.Field name="location">
          {(field) => (
            <PillField errors={field.state.meta.errors} label="Location">
              <TextPill
                icon={<MapPinIcon />}
                maxLength={120}
                onChange={field.handleChange}
                value={field.state.value}
              />
            </PillField>
          )}
        </form.Field>
        <form.Field name="deadline">
          {(field) => (
            <PillField errors={field.state.meta.errors} label="Deadline">
              <DatePill onChange={field.handleChange} value={field.state.value} />
            </PillField>
          )}
        </form.Field>
        <form.Field name="sourceLocale">
          {(field) => (
            <PillField label="Language">
              <SelectPill
                icon={<LanguagesIcon />}
                labels={LOCALE_LABELS}
                onChange={field.handleChange}
                options={["en", "fr"]}
                value={field.state.value}
              />
            </PillField>
          )}
        </form.Field>
      </ComposerProperties>
      <ComposerFooter>
        {createOpportunity.isError || updateOpportunity.isError ? (
          <FieldError className="mr-auto">Could not save the opportunity. Try again.</FieldError>
        ) : null}
        {opportunity ? null : (
          <div className="flex items-center gap-2 text-muted-foreground text-xs">
            <Switch
              checked={isCreatingMore}
              id={createMoreId}
              onCheckedChange={setIsCreatingMore}
            />
            <label htmlFor={createMoreId}>Add another</label>
          </div>
        )}
        <SubmitButton isSubmitting={isSubmitting}>
          {opportunity ? "Save" : "Add opportunity"}
        </SubmitButton>
      </ComposerFooter>
    </form>
  );
}

function formValues(opportunity: OpportunitySummary | undefined): OpportunityFormValues {
  return {
    deadline: opportunity?.deadline ?? addDays(todayIsoDay(), usualDaysToApply),
    description: opportunity?.description ?? "",
    location: opportunity?.location ?? "",
    organization: opportunity?.organization ?? "",
    sourceLocale: opportunity?.sourceLocale ?? "en",
    title: opportunity?.title ?? "",
    type: opportunity?.type ?? "job",
  };
}
