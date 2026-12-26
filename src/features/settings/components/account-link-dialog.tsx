import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";

import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/core/ui/components/dialog";
import { FieldError, FieldGroup } from "~/core/ui/components/field";
import { TextField } from "~/core/ui/components/form-fields";
import { SubmitButton } from "~/core/ui/components/submit-button";
import { createAccountLinkSchema } from "~/features/account/account.contracts";
import { type AccountLink, saveAccountLinkMutation } from "~/features/account/account.queries";

type AccountLinkDialogProps = {
  /** The link to edit. Without it, the form adds one. */
  link?: AccountLink;
  onOpenChange: (open: boolean) => void;
  open: boolean;
};

export function AccountLinkDialog({ link, onOpenChange, open }: AccountLinkDialogProps) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{link ? "Edit link" : "Add a link"}</DialogTitle>
        </DialogHeader>
        <AccountLinkForm link={link} onSaved={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

type AccountLinkFormProps = Pick<AccountLinkDialogProps, "link"> & { onSaved: () => void };

function AccountLinkForm({ link, onSaved }: AccountLinkFormProps) {
  const saveLink = useMutation({ ...saveAccountLinkMutation(), onSuccess: onSaved });
  const form = useForm({
    defaultValues: { label: link?.label ?? "", url: link?.url ?? "" },
    onSubmit: ({ value }) => saveLink.mutate({ ...value, id: link?.id }),
    validators: { onSubmit: createAccountLinkSchema },
  });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <FieldGroup>
        <form.Field name="label">
          {(field) => (
            <TextField
              autoFocus
              errors={field.state.meta.errors}
              label="Name"
              maxLength={40}
              onChange={field.handleChange}
              placeholder="LinkedIn"
              value={field.state.value}
            />
          )}
        </form.Field>
        <form.Field name="url">
          {(field) => (
            <TextField
              errors={field.state.meta.errors}
              label="Address"
              onChange={field.handleChange}
              placeholder="https://linkedin.com/in/…"
              type="url"
              value={field.state.value}
            />
          )}
        </form.Field>
      </FieldGroup>
      <DialogFooter className="mt-2 items-center">
        {saveLink.isError ? (
          <FieldError className="mr-auto pl-1">Could not save the link. Try again.</FieldError>
        ) : null}
        <SubmitButton isSubmitting={saveLink.isPending}>{link ? "Save" : "Add link"}</SubmitButton>
      </DialogFooter>
    </form>
  );
}
