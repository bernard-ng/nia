import { useMutation } from "@tanstack/react-query";

import { Button } from "~/core/ui/components/button";
import { CardFrame } from "~/core/ui/components/card-frame";
import { FieldError, FieldGroup } from "~/core/ui/components/field";
import { SwitchField, TextField } from "~/core/ui/components/form-fields";
import { SubmitButton } from "~/core/ui/components/submit-button";

import {
  careerFormOptions,
  emptyEducation,
  emptyExperience,
  useCareerForm,
} from "../model/career-form";
import { completeOnboardingMutation } from "../onboarding.queries";
import { EducationFields } from "./education-fields";
import { ExperienceFields } from "./experience-fields";

type CareerFormProps = { onBack: () => void };

export function CareerForm({ onBack }: CareerFormProps) {
  const completeOnboarding = useMutation({
    ...completeOnboardingMutation(),
    // A full load lets the server see that the account is ready.
    onSuccess: () => window.location.assign("/"),
  });
  const form = useCareerForm({
    ...careerFormOptions,
    onSubmit: ({ value }) => completeOnboarding.mutate(value),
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
        <CardFrame className="flex flex-col gap-4 p-4">
          <form.Field name="experience">
            {(field) => (
              <>
                <SwitchField
                  checked={field.state.value !== null}
                  description="A role that your profiles can share"
                  label="Work experience"
                  onChange={(isIncluded) => field.handleChange(isIncluded ? emptyExperience : null)}
                />
                {field.state.value ? <ExperienceFields form={form} /> : null}
              </>
            )}
          </form.Field>
        </CardFrame>
        <CardFrame className="flex flex-col gap-4 p-4">
          <form.Field name="education">
            {(field) => (
              <>
                <SwitchField
                  checked={field.state.value !== null}
                  description="A school, a degree or a training program"
                  label="Education"
                  onChange={(isIncluded) => field.handleChange(isIncluded ? emptyEducation : null)}
                />
                {field.state.value ? <EducationFields form={form} /> : null}
              </>
            )}
          </form.Field>
        </CardFrame>
        <form.Field name="skills">
          {(field) => (
            <TextField
              description="The skills that no single role covers. Separate them with commas."
              errors={field.state.meta.errors}
              label="Core skills"
              onChange={field.handleChange}
              placeholder="React, Symfony, TypeScript"
              value={field.state.value}
            />
          )}
        </form.Field>
        {completeOnboarding.isError ? (
          <FieldError>Could not save your career. Try again.</FieldError>
        ) : null}
        <div className="flex justify-between gap-2">
          <Button onClick={onBack} type="button" variant="ghost">
            Back
          </Button>
          <SubmitButton isSubmitting={completeOnboarding.isPending || completeOnboarding.isSuccess}>
            Finish
          </SubmitButton>
        </div>
      </FieldGroup>
    </form>
  );
}
