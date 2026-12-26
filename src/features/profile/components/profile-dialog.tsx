import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { z } from "zod";

import type { ContentLocale } from "~/core/api/contracts";
import { LocaleTabs } from "~/core/components/locale-tabs";
import { localeOptions } from "~/core/lib/locales";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/core/ui/components/dialog";
import { FieldError, FieldGroup } from "~/core/ui/components/field";
import { SelectField, TextField, TextareaField } from "~/core/ui/components/form-fields";
import { SubmitButton } from "~/core/ui/components/submit-button";

import { profileInputSchema } from "../profile.contracts";
import {
  type ProfileDetail,
  createProfileMutation,
  updateProfileMutation,
} from "../profile.queries";
import { ProfileLinksField } from "./profile-links-field";

type ProfileDialogProps = {
  onOpenChange: (open: boolean) => void;
  open: boolean;
  /** The profile to edit. Without it, the form creates one and opens it. */
  profile?: ProfileDetail;
};

export function ProfileDialog({ onOpenChange, open, profile }: ProfileDialogProps) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{profile ? "Edit profile" : "Add a profile"}</DialogTitle>
          <DialogDescription>
            A profile presents your career to one kind of reader. The primary language must be
            complete.
          </DialogDescription>
        </DialogHeader>
        <ProfileForm onSaved={() => onOpenChange(false)} profile={profile} />
      </DialogContent>
    </Dialog>
  );
}

type ProfileFormProps = Pick<ProfileDialogProps, "profile"> & { onSaved: () => void };

function ProfileForm({ onSaved, profile }: ProfileFormProps) {
  const navigate = useNavigate();
  const [locale, setLocale] = useState<ContentLocale>(profile?.primaryLocale ?? "en");
  const createProfile = useMutation({
    ...createProfileMutation(),
    onSuccess: (created) => {
      onSaved();

      if (created) {
        void navigate({ params: { profileId: created.id }, to: "/profile/$profileId" });
      }
    },
  });
  const updateProfile = useMutation({ ...updateProfileMutation(), onSuccess: onSaved });
  const form = useForm({
    defaultValues: formValues(profile),
    onSubmit: ({ value }) => {
      if (profile) {
        updateProfile.mutate({ ...value, id: profile.id });

        return;
      }

      createProfile.mutate(value);
    },
    // Only the primary language can be incomplete.
    onSubmitInvalid: ({ value }) => setLocale(value.primaryLocale),
    validators: { onSubmit: profileInputSchema },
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
        <form.Field name="primaryLocale">
          {(field) => (
            <SelectField
              label="Primary language"
              onChange={(primaryLocale) => {
                field.handleChange(primaryLocale);
                setLocale(primaryLocale);
              }}
              options={localeOptions}
              value={field.state.value}
            />
          )}
        </form.Field>
        <form.Subscribe selector={(state) => state.values.primaryLocale}>
          {(primaryLocale) => (
            <LocaleTabs onChange={setLocale} primaryLocale={primaryLocale} value={locale}>
              {(contentLocale) => (
                <>
                  <form.Field name={`${contentLocale}Name`}>
                    {(field) => (
                      <TextField
                        errors={field.state.meta.errors}
                        label="Profile name"
                        maxLength={120}
                        onChange={field.handleChange}
                        placeholder="Python backend"
                        value={field.state.value}
                      />
                    )}
                  </form.Field>
                  <form.Field name={`${contentLocale}Headline`}>
                    {(field) => (
                      <TextField
                        errors={field.state.meta.errors}
                        label="Professional headline"
                        maxLength={160}
                        onChange={field.handleChange}
                        placeholder="Backend engineer"
                        value={field.state.value}
                      />
                    )}
                  </form.Field>
                  <form.Field name={`${contentLocale}Summary`}>
                    {(field) => (
                      <TextareaField
                        errors={field.state.meta.errors}
                        label="Professional summary"
                        maxLength={4_000}
                        onChange={field.handleChange}
                        placeholder="Your focus, your strengths and your goals…"
                        value={field.state.value}
                      />
                    )}
                  </form.Field>
                </>
              )}
            </LocaleTabs>
          )}
        </form.Subscribe>
        <form.Field name="selectedLinkIds">
          {(field) => <ProfileLinksField onChange={field.handleChange} value={field.state.value} />}
        </form.Field>
      </FieldGroup>
      <DialogFooter className="mt-2 items-center">
        {createProfile.isError || updateProfile.isError ? (
          <FieldError className="mr-auto pl-1">Could not save the profile. Try again.</FieldError>
        ) : null}
        <SubmitButton isSubmitting={createProfile.isPending || updateProfile.isPending}>
          {profile ? "Save" : "Create profile"}
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}

function formValues(profile: ProfileDetail | undefined): z.infer<typeof profileInputSchema> {
  return {
    enHeadline: profile?.content.en.headline ?? "",
    enName: profile?.content.en.name ?? "",
    enSummary: profile?.content.en.summary ?? "",
    frHeadline: profile?.content.fr.headline ?? "",
    frName: profile?.content.fr.name ?? "",
    frSummary: profile?.content.fr.summary ?? "",
    primaryLocale: profile?.primaryLocale ?? "en",
    selectedLinkIds: profile?.identity.links.map(({ id }) => id) ?? [],
  };
}
