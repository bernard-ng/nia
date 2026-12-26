import { useState } from "react";

import type { ContentLocale } from "~/core/api/contracts";
import { LocaleTabs } from "~/core/components/locale-tabs";
import {
  SelectField,
  SwitchField,
  TextField,
  TextareaField,
} from "~/core/ui/components/form-fields";

import { careerFormOptions, withCareerForm } from "../model/career-form";

// The career library keeps these as text, so the choice is stored the way it reads.
const employmentTypes = ["Full-time", "Part-time", "Contract", "Freelance", "Internship"].map(
  toOption,
);
const locationTypes = ["On-site", "Hybrid", "Remote"].map(toOption);

export const ExperienceFields = withCareerForm({
  ...careerFormOptions,
  render: function ExperienceFields({ form }) {
    const [locale, setLocale] = useState<ContentLocale>("en");

    return (
      <>
        <form.Field name="experience.organization">
          {(field) => (
            <TextField
              errors={field.state.meta.errors}
              label="Organization"
              onChange={field.handleChange}
              value={field.state.value ?? ""}
            />
          )}
        </form.Field>
        <LocaleTabs onChange={setLocale} primaryLocale="en" value={locale}>
          {(contentLocale) => (
            <>
              <form.Field name={`experience.${contentLocale}Title`}>
                {(field) => (
                  <TextField
                    errors={field.state.meta.errors}
                    label="Role"
                    onChange={field.handleChange}
                    value={field.state.value ?? ""}
                  />
                )}
              </form.Field>
              <form.Field name={`experience.${contentLocale}Summary`}>
                {(field) => (
                  <TextareaField
                    errors={field.state.meta.errors}
                    label="Highlights"
                    onChange={field.handleChange}
                    placeholder="What you did and what it changed…"
                    value={field.state.value ?? ""}
                  />
                )}
              </form.Field>
            </>
          )}
        </LocaleTabs>
        <div className="grid gap-4 sm:grid-cols-2">
          <form.Field name="experience.employmentType">
            {(field) => (
              <SelectField
                label="Employment type"
                onChange={field.handleChange}
                options={employmentTypes}
                value={field.state.value ?? ""}
              />
            )}
          </form.Field>
          <form.Field name="experience.locationType">
            {(field) => (
              <SelectField
                label="Location type"
                onChange={field.handleChange}
                options={locationTypes}
                value={field.state.value ?? ""}
              />
            )}
          </form.Field>
        </div>
        <form.Field name="experience.location">
          {(field) => (
            <TextField
              label="Location"
              onChange={field.handleChange}
              placeholder="City or region"
              value={field.state.value ?? ""}
            />
          )}
        </form.Field>
        <form.Field name="experience.skills">
          {(field) => (
            <TextField
              label="Skills used in this role"
              onChange={field.handleChange}
              placeholder="Separate skills with commas"
              value={field.state.value ?? ""}
            />
          )}
        </form.Field>
        <form.Field
          listeners={{
            onChange: ({ value }) => {
              if (value) {
                form.setFieldValue("experience.endDate", null);
              }
            },
          }}
          name="experience.current"
        >
          {(field) => (
            <SwitchField
              checked={field.state.value ?? false}
              label="I currently work here"
              onChange={field.handleChange}
            />
          )}
        </form.Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <form.Field name="experience.startDate">
            {(field) => (
              <TextField
                errors={field.state.meta.errors}
                label="Start date"
                onChange={(day) => field.handleChange(day || null)}
                type="date"
                value={field.state.value ?? ""}
              />
            )}
          </form.Field>
          <form.Subscribe selector={(state) => state.values.experience?.current ?? false}>
            {(isCurrent) => (
              <form.Field name="experience.endDate">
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
      </>
    );
  },
});

function toOption(label: string) {
  return { label, value: label };
}
