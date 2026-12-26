import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";

import { FieldError, FieldGroup } from "~/core/ui/components/field";
import { TextField } from "~/core/ui/components/form-fields";
import { SubmitButton } from "~/core/ui/components/submit-button";

import { type PersonalFormValues, personalFormSchema } from "../model/personal-form.contracts";
import { savePersonalInformationMutation } from "../onboarding.queries";

type PersonalFormProps = { defaultValues: PersonalFormValues; onSaved: () => void };

const fields = [
  { autoComplete: "name", label: "Full name", name: "name", type: "text" },
  { autoComplete: "email", label: "Email", name: "email", type: "email" },
  { autoComplete: "tel", label: "Phone number", name: "phoneNumber", type: "tel" },
  {
    autoComplete: "street-address",
    label: "Address",
    name: "physicalAddress",
    placeholder: "City, region, country",
    type: "text",
  },
  {
    label: "LinkedIn (optional)",
    name: "linkedin",
    placeholder: "https://linkedin.com/in/…",
    type: "url",
  },
  { label: "GitHub (optional)", name: "github", placeholder: "https://github.com/…", type: "url" },
] as const;

export function PersonalForm({ defaultValues, onSaved }: PersonalFormProps) {
  const savePersonalInformation = useMutation({
    ...savePersonalInformationMutation(),
    onSuccess: onSaved,
  });
  const form = useForm({
    defaultValues,
    onSubmit: ({ value }) => savePersonalInformation.mutate(value),
    validators: { onSubmit: personalFormSchema },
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
        {fields.map(({ name, ...props }) => (
          <form.Field key={name} name={name}>
            {(field) => (
              <TextField
                errors={field.state.meta.errors}
                onChange={field.handleChange}
                value={field.state.value}
                {...props}
              />
            )}
          </form.Field>
        ))}
        {savePersonalInformation.isError ? (
          <FieldError>Could not save your information. Try again.</FieldError>
        ) : null}
        <SubmitButton isSubmitting={savePersonalInformation.isPending}>Continue</SubmitButton>
      </FieldGroup>
    </form>
  );
}
