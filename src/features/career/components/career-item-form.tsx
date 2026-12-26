import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import type { ContentLocale } from "~/core/api/contracts";
import { LocaleTabs } from "~/core/components/locale-tabs";
import { DialogFooter } from "~/core/ui/components/dialog";
import { FieldError, FieldGroup } from "~/core/ui/components/field";
import { SwitchField, TextField, TextareaField } from "~/core/ui/components/form-fields";
import { SubmitButton } from "~/core/ui/components/submit-button";

import { type ProfileItemKind, careerItemInputSchema } from "../career.contracts";
import {
  type CareerItem,
  createCareerItemMutation,
  updateCareerItemMutation,
} from "../career.queries";
import { itemFormValues } from "../model/career-form-values";
import { sharedItemFields } from "../model/career-item-fields";
import { CAREER_SECTIONS } from "../model/career-sections";

type CareerItemFormProps = { item?: CareerItem; kind: ProfileItemKind; onSaved: () => void };

/** One form for every kind of entry: the section of the kind says which fields it has. */
export function CareerItemForm({ item, kind, onSaved }: CareerItemFormProps) {
  const section = CAREER_SECTIONS[kind];
  const [locale, setLocale] = useState<ContentLocale>("en");
  const createItem = useMutation({ ...createCareerItemMutation(), onSuccess: onSaved });
  const updateItem = useMutation({ ...updateCareerItemMutation(), onSuccess: onSaved });
  const form = useForm({
    defaultValues: itemFormValues(kind, item),
    onSubmit: ({ value }) => {
      if (item) {
        updateItem.mutate({ id: item.id, value });

        return;
      }

      createItem.mutate(value);
    },
    // A missing title is reported in the English fields.
    onSubmitInvalid: () => setLocale("en"),
    validators: { onSubmit: careerItemInputSchema },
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
                    label={section.titleLabel}
                    maxLength={240}
                    onChange={field.handleChange}
                    value={field.state.value}
                  />
                )}
              </form.Field>
              {section.subtitleLabel ? (
                <form.Field name={`${contentLocale}Subtitle`}>
                  {(field) => (
                    <TextField
                      label={section.subtitleLabel ?? ""}
                      maxLength={240}
                      onChange={field.handleChange}
                      value={field.state.value}
                    />
                  )}
                </form.Field>
              ) : null}
              {section.detailsLabel ? (
                <form.Field name={`${contentLocale}Details`}>
                  {(field) => (
                    <TextareaField
                      label={section.detailsLabel ?? ""}
                      maxLength={2_000}
                      onChange={field.handleChange}
                      value={field.state.value}
                    />
                  )}
                </form.Field>
              ) : null}
              <form.Field name={`${contentLocale}Description`}>
                {(field) => (
                  <TextareaField
                    label="Description"
                    maxLength={4_000}
                    onChange={field.handleChange}
                    value={field.state.value}
                  />
                )}
              </form.Field>
            </>
          )}
        </LocaleTabs>
        {sharedItemFields(kind).map(({ isMultiline, label, name, placeholder }) => (
          <form.Field key={name} name={name}>
            {(field) => {
              const FieldControl = isMultiline ? TextareaField : TextField;

              return (
                <FieldControl
                  errors={field.state.meta.errors}
                  label={label}
                  onChange={field.handleChange}
                  placeholder={placeholder}
                  value={field.state.value}
                />
              );
            }}
          </form.Field>
        ))}
        {section.dates ? (
          <>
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
                  label="Current, or does not expire"
                  onChange={field.handleChange}
                />
              )}
            </form.Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <form.Field name="startDate">
                {(field) => (
                  <TextField
                    errors={field.state.meta.errors}
                    label="Start or issue date"
                    onChange={(day) => field.handleChange(day || null)}
                    type="date"
                    value={field.state.value ?? ""}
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
                        label="End or expiry date"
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
        ) : null}
      </FieldGroup>
      <DialogFooter className="mt-2 items-center">
        {createItem.isError || updateItem.isError ? (
          <FieldError className="mr-auto pl-1">Could not save the entry. Try again.</FieldError>
        ) : null}
        <SubmitButton isSubmitting={createItem.isPending || updateItem.isPending}>
          {item ? "Save" : "Add entry"}
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}
