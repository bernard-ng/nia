import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";

import { ComposerBody, ComposerContent, ComposerFooter } from "~/core/ui/components/composer";
import { ComposerTextField, ComposerTitleField } from "~/core/ui/components/composer-fields";
import { Dialog, DialogTitle } from "~/core/ui/components/dialog";
import { FieldError } from "~/core/ui/components/field";
import { SubmitButton } from "~/core/ui/components/submit-button";

import { createRequirementSchema } from "../application.contracts";
import { createRequirementMutation } from "../application.queries";

type AddRequirementDialogProps = {
  applicationId: string;
  onOpenChange: (open: boolean) => void;
  open: boolean;
};

export function AddRequirementDialog({
  applicationId,
  onOpenChange,
  open,
}: AddRequirementDialogProps) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <ComposerContent>
        <DialogTitle className="sr-only">Add a requirement</DialogTitle>
        <AddRequirementForm applicationId={applicationId} onAdded={() => onOpenChange(false)} />
      </ComposerContent>
    </Dialog>
  );
}

type AddRequirementFormProps = { applicationId: string; onAdded: () => void };

function AddRequirementForm({ applicationId, onAdded }: AddRequirementFormProps) {
  const createRequirement = useMutation({ ...createRequirementMutation(), onSuccess: onAdded });
  const form = useForm({
    defaultValues: { applicationId, description: "", title: "" },
    onSubmit: ({ value }) => createRequirement.mutate(value),
    validators: { onSubmit: createRequirementSchema },
  });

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
              label="Requirement"
              maxLength={160}
              onChange={field.handleChange}
              placeholder="What is required?"
              value={field.state.value}
            />
          )}
        </form.Field>
        <form.Field name="description">
          {(field) => (
            <ComposerTextField
              label="Details"
              maxLength={500}
              onChange={field.handleChange}
              placeholder="Details…"
              value={field.state.value}
            />
          )}
        </form.Field>
      </ComposerBody>
      <ComposerFooter>
        {createRequirement.isError ? (
          <FieldError className="mr-auto">Could not add the requirement. Try again.</FieldError>
        ) : null}
        <SubmitButton isSubmitting={createRequirement.isPending}>Add requirement</SubmitButton>
      </ComposerFooter>
    </form>
  );
}
