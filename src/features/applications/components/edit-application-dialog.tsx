import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { LanguagesIcon, TagIcon, UserRoundIcon } from "lucide-react";
import { z } from "zod";

import { LOCALE_LABELS } from "~/core/lib/locales";
import {
  ComposerBody,
  ComposerContent,
  ComposerFooter,
  ComposerProperties,
} from "~/core/ui/components/composer";
import { ComposerTextField, ComposerTitleField } from "~/core/ui/components/composer-fields";
import { Dialog, DialogTitle } from "~/core/ui/components/dialog";
import { FieldError } from "~/core/ui/components/field";
import { PillField } from "~/core/ui/components/pill-field";
import { SearchPill } from "~/core/ui/components/search-pill";
import { SelectPill } from "~/core/ui/components/select-pill";
import { SubmitButton } from "~/core/ui/components/submit-button";
import type { ProfileSummary } from "~/features/profile/profile.contracts";

import { type ApplicationDetail, updateApplicationSchema } from "../application.contracts";
import { updateApplicationMutation } from "../application.queries";
import {
  APPLICATION_PRIORITY_LABELS,
  APPLICATION_PRIORITY_ORDER,
  APPLICATION_STATUS_LABELS,
  APPLICATION_STATUS_ORDER,
} from "../model/application-labels";
import { ApplicationPriorityIcon } from "./application-priority-icon";

type EditApplicationDialogProps = {
  application: ApplicationDetail;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  profiles: readonly ProfileSummary[];
};

export function EditApplicationDialog({
  application,
  onOpenChange,
  open,
  profiles,
}: EditApplicationDialogProps) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <ComposerContent className="sm:max-w-xl">
        <DialogTitle className="sr-only">Edit application</DialogTitle>
        <EditApplicationForm
          application={application}
          onSaved={() => onOpenChange(false)}
          profiles={profiles}
        />
      </ComposerContent>
    </Dialog>
  );
}

const applicationFormSchema = updateApplicationSchema.extend({
  profileId: z.uuid("Choose a profile."),
});

type EditApplicationFormProps = Pick<EditApplicationDialogProps, "application" | "profiles"> & {
  onSaved: () => void;
};

function EditApplicationForm({ application, onSaved, profiles }: EditApplicationFormProps) {
  const updateApplication = useMutation({ ...updateApplicationMutation(), onSuccess: onSaved });
  const form = useForm({
    defaultValues: {
      id: application.id,
      locale: application.locale,
      nextAction: application.nextAction,
      notes: application.notes,
      priority: application.priority,
      profileId: application.profileId ?? "",
      status: application.status,
    },
    onSubmit: ({ value }) => updateApplication.mutate(value),
    validators: { onSubmit: applicationFormSchema },
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <ComposerBody>
        <form.Field name="nextAction">
          {(field) => (
            <ComposerTitleField
              autoFocus
              label="Next action"
              maxLength={240}
              onChange={field.handleChange}
              placeholder="Next action"
              value={field.state.value}
            />
          )}
        </form.Field>
        <form.Field name="notes">
          {(field) => (
            <ComposerTextField
              label="Notes"
              maxLength={10_000}
              onChange={field.handleChange}
              placeholder="Notes…"
              value={field.state.value}
            />
          )}
        </form.Field>
      </ComposerBody>
      <ComposerProperties>
        <form.Field name="status">
          {(field) => (
            <PillField label="Status">
              <SelectPill
                icon={<TagIcon />}
                labels={APPLICATION_STATUS_LABELS}
                onChange={field.handleChange}
                options={APPLICATION_STATUS_ORDER}
                value={field.state.value}
              />
            </PillField>
          )}
        </form.Field>
        <form.Field name="priority">
          {(field) => (
            <PillField label="Priority">
              <SelectPill
                icon={<ApplicationPriorityIcon priority={field.state.value} />}
                labels={APPLICATION_PRIORITY_LABELS}
                onChange={field.handleChange}
                options={APPLICATION_PRIORITY_ORDER}
                value={field.state.value}
              />
            </PillField>
          )}
        </form.Field>
        <form.Field name="profileId">
          {(field) => (
            <PillField errors={field.state.meta.errors} label="Profile">
              <SearchPill
                contentClassName="w-72 min-w-72"
                emptyText="No profile. Create one first."
                getKey={(profile) => profile.id}
                getLabel={(profile) => profile.name}
                icon={<UserRoundIcon />}
                items={profiles}
                onChange={(profile) => field.handleChange(profile?.id ?? "")}
                searchPlaceholder="Search profiles…"
                value={profiles.find(({ id }) => id === field.state.value) ?? null}
              />
            </PillField>
          )}
        </form.Field>
        <form.Field name="locale">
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
        {updateApplication.isError ? (
          <FieldError className="mr-auto">Could not save the application. Try again.</FieldError>
        ) : null}
        <SubmitButton isSubmitting={updateApplication.isPending}>Save</SubmitButton>
      </ComposerFooter>
    </form>
  );
}
