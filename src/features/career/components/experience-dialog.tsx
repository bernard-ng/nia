import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import type { ContentLocale } from "~/core/api/contracts";
import { LocaleTabs } from "~/core/components/locale-tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/core/ui/components/dialog";
import { FieldError, FieldGroup } from "~/core/ui/components/field";
import { SwitchField, TextField, TextareaField } from "~/core/ui/components/form-fields";
import { SubmitButton } from "~/core/ui/components/submit-button";

import { careerExperienceInputSchema } from "../career.contracts";
import {
  type CareerExperience,
  createCareerExperienceMutation,
  updateCareerExperienceMutation,
} from "../career.queries";
import { experienceFormValues } from "../model/career-form-values";

type ExperienceDialogProps = {
  /** The experience to edit. Without it, the form adds one. */
  experience?: CareerExperience;
  onOpenChange: (open: boolean) => void;
  open: boolean;
};

export function ExperienceDialog({ experience, onOpenChange, open }: ExperienceDialogProps) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{experience ? "Edit experience" : "Add an experience"}</DialogTitle>
          <DialogDescription>
            {experience
              ? "Every profile that uses this role changes with it."
              : "Save the role once, then use it in any profile."}
          </DialogDescription>
        </DialogHeader>
        <ExperienceForm experience={experience} onSaved={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

type ExperienceFormProps = Pick<ExperienceDialogProps, "experience"> & { onSaved: () => void };

function ExperienceForm({ experience, onSaved }: ExperienceFormProps) {
  const [locale, setLocale] = useState<ContentLocale>("en");
  const createExperience = useMutation({ ...createCareerExperienceMutation(), onSuccess: onSaved });
  const updateExperience = useMutation({ ...updateCareerExperienceMutation(), onSuccess: onSaved });
  const form = useForm({
    defaultValues: experienceFormValues(experience),
    onSubmit: ({ value }) => {
      if (experience) {
        updateExperience.mutate({ id: experience.id, value });

        return;
      }

      createExperience.mutate(value);
    },
    // A missing title is reported in the English fields.
    onSubmitInvalid: () => setLocale("en"),
    validators: { onSubmit: careerExperienceInputSchema },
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
        <LocaleTabs onChange={setLocale} value={locale}>
          {(contentLocale) => (
            <>
              <form.Field name={`${contentLocale}Title`}>
                {(field) => (
                  <TextField
                    errors={field.state.meta.errors}
                    label="Role"
                    maxLength={160}
                    onChange={field.handleChange}
                    value={field.state.value}
                  />
                )}
              </form.Field>
              <form.Field name={`${contentLocale}Summary`}>
                {(field) => (
                  <TextareaField
                    errors={field.state.meta.errors}
                    label="Highlights"
                    maxLength={2_000}
                    onChange={field.handleChange}
                    placeholder="What you did and what it changed…"
                    value={field.state.value}
                  />
                )}
              </form.Field>
            </>
          )}
        </LocaleTabs>
        <form.Field name="organization">
          {(field) => (
            <TextField
              errors={field.state.meta.errors}
              label="Organization"
              maxLength={160}
              onChange={field.handleChange}
              value={field.state.value}
            />
          )}
        </form.Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <form.Field name="employmentType">
            {(field) => (
              <TextField
                label="Employment type"
                maxLength={80}
                onChange={field.handleChange}
                placeholder="Full-time, contract…"
                value={field.state.value}
              />
            )}
          </form.Field>
          <form.Field name="locationType">
            {(field) => (
              <TextField
                label="Location type"
                maxLength={80}
                onChange={field.handleChange}
                placeholder="On-site, hybrid, remote"
                value={field.state.value}
              />
            )}
          </form.Field>
        </div>
        <form.Field name="location">
          {(field) => (
            <TextField
              label="Location"
              maxLength={160}
              onChange={field.handleChange}
              placeholder="City, region, country"
              value={field.state.value}
            />
          )}
        </form.Field>
        <form.Field name="skills">
          {(field) => (
            <TextField
              label="Skills"
              maxLength={2_000}
              onChange={field.handleChange}
              placeholder="Separate skills with commas"
              value={field.state.value}
            />
          )}
        </form.Field>
        <form.Field
          listeners={{
            onChange: ({ value }) => {
              if (value) {
                form.setFieldValue("endDate", null);
              }
            },
          }}
          name="current"
        >
          {(field) => (
            <SwitchField
              checked={field.state.value}
              label="I currently work here"
              onChange={field.handleChange}
            />
          )}
        </form.Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <form.Field name="startDate">
            {(field) => (
              <TextField
                errors={field.state.meta.errors}
                label="Start date"
                onChange={field.handleChange}
                type="date"
                value={field.state.value}
              />
            )}
          </form.Field>
          <form.Subscribe selector={(state) => state.values.current}>
            {(isCurrent) => (
              <form.Field name="endDate">
                {(field) => (
                  <TextField
                    disabled={isCurrent}
                    errors={field.state.meta.errors}
                    label="End date"
                    onChange={(day) => field.handleChange(day || null)}
                    type="date"
                    value={field.state.value ?? ""}
                  />
                )}
              </form.Field>
            )}
          </form.Subscribe>
        </div>
      </FieldGroup>
      <DialogFooter className="mt-2 items-center">
        {createExperience.isError || updateExperience.isError ? (
          <FieldError className="mr-auto pl-1">
            Could not save the experience. Try again.
          </FieldError>
        ) : null}
        <SubmitButton isSubmitting={createExperience.isPending || updateExperience.isPending}>
          {experience ? "Save" : "Add experience"}
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}
