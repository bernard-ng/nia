import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { CopyIcon } from "lucide-react";
import { z } from "zod";

import { copyText } from "~/core/lib/copy-text";
import { Button } from "~/core/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/core/ui/components/dialog";
import { FieldError } from "~/core/ui/components/field";
import { TextField } from "~/core/ui/components/form-fields";
import { SubmitButton } from "~/core/ui/components/submit-button";

import { createMcpAccessTokenMutation } from "../mcp-token.queries";

type CreateTokenDialogProps = { onOpenChange: (open: boolean) => void; open: boolean };

const tokenFormSchema = z.object({
  name: z.string().trim().min(2, "Use at least 2 characters.").max(80),
});

const daysToExpiry = 90;

export function CreateTokenDialog({ onOpenChange, open }: CreateTokenDialogProps) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create a token</DialogTitle>
          <DialogDescription>It works for {daysToExpiry} days.</DialogDescription>
        </DialogHeader>
        <CreateTokenForm onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function CreateTokenForm({ onDone }: { onDone: () => void }) {
  const createToken = useMutation(createMcpAccessTokenMutation());
  const form = useForm({
    defaultValues: { name: "Codex" },
    onSubmit: ({ value }) => createToken.mutate({ ...value, expiresInDays: daysToExpiry }),
    validators: { onSubmit: tokenFormSchema },
  });

  if (createToken.isSuccess) {
    const { token } = createToken.data;

    return (
      <div>
        <TextField
          className="**:data-[slot=input]:font-mono"
          description="Copy it now. Nia does not show it again."
          label="New token"
          onChange={() => undefined}
          readOnly
          value={token}
        />
        <DialogFooter className="mt-2">
          <Button onClick={onDone} type="button" variant="ghost">
            Done
          </Button>
          <Button onClick={() => copyText(token, "Token copied")} type="button">
            <CopyIcon />
            Copy
          </Button>
        </DialogFooter>
      </div>
    );
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="name">
        {(field) => (
          <TextField
            autoFocus
            description="The client that will use it"
            errors={field.state.meta.errors}
            label="Name"
            maxLength={80}
            onChange={field.handleChange}
            value={field.state.value}
          />
        )}
      </form.Field>
      <DialogFooter className="mt-2 items-center">
        {createToken.isError ? (
          <FieldError className="mr-auto pl-1">Could not create the token. Try again.</FieldError>
        ) : null}
        <SubmitButton isSubmitting={createToken.isPending}>Create token</SubmitButton>
      </DialogFooter>
    </form>
  );
}
