import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";

import { Button } from "~/core/ui/components/button";
import { FieldError } from "~/core/ui/components/field";
import { TextField } from "~/core/ui/components/form-fields";
import {
  SettingsCard,
  SettingsFieldRow,
  SettingsFormActions,
  SettingsSection,
} from "~/core/ui/components/settings";
import { SubmitButton } from "~/core/ui/components/submit-button";
import { accountSettingsSchema } from "~/features/account/account.contracts";
import type { getAccountSettings } from "~/features/account/account.functions";
import { updateAccountSettingsMutation } from "~/features/account/account.queries";

type AccountSectionProps = { account: Awaited<ReturnType<typeof getAccountSettings>> };

const fields = [
  {
    autoComplete: "name",
    description: "The name on every profile and resume",
    label: "Full name",
    name: "name",
    type: "text",
  },
  {
    autoComplete: "email",
    description: "Your sign-in address, also shown on resumes",
    label: "Email",
    name: "email",
    type: "email",
  },
  {
    autoComplete: "tel",
    description: "Shown on resumes",
    label: "Phone number",
    name: "phoneNumber",
    type: "tel",
  },
  {
    autoComplete: "street-address",
    description: "City, region and country",
    label: "Address",
    name: "physicalAddress",
    type: "text",
  },
] as const;

export function AccountSection({ account }: AccountSectionProps) {
  const updateAccount = useMutation({
    ...updateAccountSettingsMutation(),
    onSuccess: (saved) => form.reset(saved),
  });
  const form = useForm({
    defaultValues: {
      email: account.email,
      name: account.name,
      phoneNumber: account.phoneNumber,
      physicalAddress: account.physicalAddress,
    },
    onSubmit: ({ value }) => updateAccount.mutate(value),
    validators: { onSubmit: accountSettingsSchema },
  });

  return (
    <SettingsSection title="Account">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <SettingsCard>
          {fields.map(({ name, ...props }) => (
            <form.Field key={name} name={name}>
              {(field) => (
                <SettingsFieldRow
                  render={
                    <TextField
                      errors={field.state.meta.errors}
                      onChange={field.handleChange}
                      value={field.state.value}
                      {...props}
                    />
                  }
                />
              )}
            </form.Field>
          ))}
        </SettingsCard>
        <form.Subscribe selector={(state) => !state.isDefaultValue}>
          {(isChanged) => (
            <SettingsFormActions isVisible={isChanged}>
              {updateAccount.isError ? (
                <FieldError className="mr-auto self-center pl-3">
                  Could not save the account. Try again.
                </FieldError>
              ) : null}
              <Button onClick={() => form.reset()} type="button" variant="ghost">
                Cancel
              </Button>
              <SubmitButton isSubmitting={updateAccount.isPending}>Save</SubmitButton>
            </SettingsFormActions>
          )}
        </form.Subscribe>
      </form>
    </SettingsSection>
  );
}
