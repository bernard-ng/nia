import { useState } from "react";

import type { ContentLocale } from "~/core/api/contracts";
import { LocaleTabs } from "~/core/components/locale-tabs";
import { TextField, TextareaField } from "~/core/ui/components/form-fields";

import { careerFormOptions, withCareerForm } from "../model/career-form";

export const EducationFields = withCareerForm({
  ...careerFormOptions,
  render: function EducationFields({ form }) {
    const [locale, setLocale] = useState<ContentLocale>("en");

    return (
      <>
        <form.Field name="education.school">
          {(field) => (
            <TextField
              errors={field.state.meta.errors}
              label="School"
              onChange={field.handleChange}
              value={field.state.value ?? ""}
            />
          )}
        </form.Field>
        <LocaleTabs onChange={setLocale} value={locale}>
          {(contentLocale) => (
            <>
              <form.Field name={`education.${contentLocale}Degree`}>
                {(field) => (
                  <TextField
                    label="Degree"
                    onChange={field.handleChange}
                    value={field.state.value ?? ""}
                  />
                )}
              </form.Field>
              <form.Field name={`education.${contentLocale}Field`}>
                {(field) => (
                  <TextField
                    label="Field of study"
                    onChange={field.handleChange}
                    value={field.state.value ?? ""}
                  />
                )}
              </form.Field>
              <form.Field name={`education.${contentLocale}Description`}>
                {(field) => (
                  <TextareaField
                    errors={field.state.meta.errors}
                    label="Description"
                    onChange={field.handleChange}
                    value={field.state.value ?? ""}
                  />
                )}
              </form.Field>
            </>
          )}
        </LocaleTabs>
        <form.Field name="education.grade">
          {(field) => (
            <TextField
              label="Grade"
              onChange={field.handleChange}
              value={field.state.value ?? ""}
            />
          )}
        </form.Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <form.Field name="education.startDate">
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
          <form.Field name="education.endDate">
            {(field) => (
              <TextField
                errors={field.state.meta.errors}
                label="End date, or expected"
                onChange={(day) => field.handleChange(day || null)}
                type="date"
                value={field.state.value ?? ""}
              />
            )}
          </form.Field>
        </div>
      </>
    );
  },
});
