import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { BriefcaseBusinessIcon, LanguagesIcon, UserRoundIcon } from "lucide-react";
import { z } from "zod";

import { LOCALE_LABELS } from "~/core/lib/locales";
import {
  ComposerContent,
  ComposerFooter,
  ComposerHeader,
  ComposerProperties,
} from "~/core/ui/components/composer";
import { Dialog } from "~/core/ui/components/dialog";
import { FieldError } from "~/core/ui/components/field";
import { PillField } from "~/core/ui/components/pill-field";
import { SearchPill } from "~/core/ui/components/search-pill";
import { SelectPill } from "~/core/ui/components/select-pill";
import { SubmitButton } from "~/core/ui/components/submit-button";
import { openOpportunitiesQuery } from "~/features/opportunities/opportunity.queries";
import { profilesQuery } from "~/features/profile/profile.queries";

import { createApplicationSchema } from "../application.contracts";
import { createApplicationMutation } from "../application.queries";
import {
  APPLICATION_PRIORITY_LABELS,
  APPLICATION_PRIORITY_ORDER,
} from "../model/application-labels";
import { ApplicationPriorityIcon } from "./application-priority-icon";

type CreateApplicationDialogProps = {
  onOpenChange: (open: boolean) => void;
  open: boolean;
  /** The opportunity to start from, when the page already knows it. */
  opportunityId?: string;
};

export function CreateApplicationDialog({
  onOpenChange,
  open,
  opportunityId,
}: CreateApplicationDialogProps) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <ComposerContent>
        <CreateApplicationForm
          onCreated={() => onOpenChange(false)}
          opportunityId={opportunityId}
        />
      </ComposerContent>
    </Dialog>
  );
}

type CreateApplicationFormProps = { onCreated: () => void; opportunityId?: string };

const newApplicationSchema = createApplicationSchema.extend({
  opportunityId: z.uuid("Choose an opportunity."),
  profileId: z.uuid("Choose a profile."),
});

function CreateApplicationForm({ onCreated, opportunityId = "" }: CreateApplicationFormProps) {
  const navigate = useNavigate();
  const opportunities = useQuery(openOpportunitiesQuery());
  const profiles = useQuery(profilesQuery());
  const createApplication = useMutation({
    ...createApplicationMutation(),
    onSuccess: async (application) => {
      onCreated();
      await navigate({
        params: { applicationId: application.id },
        to: "/applications/$applicationId",
      });
    },
  });
  const defaultValues: z.infer<typeof newApplicationSchema> = {
    locale: "en",
    opportunityId,
    priority: "medium",
    profileId: "",
  };
  const form = useForm({
    defaultValues,
    onSubmit: ({ value }) => createApplication.mutate(value),
    validators: { onSubmit: newApplicationSchema },
  });
  const loadError = opportunities.error ?? profiles.error;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <ComposerHeader
        description="Choose the opportunity, and the profile that grounds the application."
        title="Start an application"
      />
      <ComposerProperties>
        <form.Field name="opportunityId">
          {(field) => (
            <PillField errors={field.state.meta.errors} label="Opportunity">
              <SearchPill
                contentClassName="w-80 min-w-80"
                emptyText={
                  opportunities.isPending ? "Loading…" : "No open opportunity. Add one first."
                }
                getKey={(opportunity) => opportunity.id}
                getLabel={(opportunity) => `${opportunity.title} · ${opportunity.organization}`}
                icon={<BriefcaseBusinessIcon />}
                items={opportunities.data ?? []}
                onChange={(opportunity) => field.handleChange(opportunity?.id ?? "")}
                searchPlaceholder="Search opportunities…"
                value={opportunities.data?.find(({ id }) => id === field.state.value) ?? null}
              />
            </PillField>
          )}
        </form.Field>
        <form.Field name="profileId">
          {(field) => (
            <PillField errors={field.state.meta.errors} label="Profile">
              <SearchPill
                contentClassName="w-72 min-w-72"
                emptyText={profiles.isPending ? "Loading…" : "No profile. Create one first."}
                getKey={(profile) => profile.id}
                getLabel={(profile) => profile.name}
                icon={<UserRoundIcon />}
                items={profiles.data ?? []}
                onChange={(profile) => field.handleChange(profile?.id ?? "")}
                searchPlaceholder="Search profiles…"
                value={profiles.data?.find(({ id }) => id === field.state.value) ?? null}
              />
            </PillField>
          )}
        </form.Field>
        <form.Field name="priority">
          {(field) => (
            <PillField label="Priority">
              <SelectPill
                icon={<ApplicationPriorityIcon priority={field.state.value} />}
                labels={APPLICATION_PRIORITY_LABELS}
                onChange={field.handleChange}
                options={APPLICATION_PRIORITY_ORDER}
                value={field.state.value}
              />
            </PillField>
          )}
        </form.Field>
        <form.Field name="locale">
          {(field) => (
            <PillField label="Language">
              <SelectPill
                icon={<LanguagesIcon />}
                labels={LOCALE_LABELS}
                onChange={field.handleChange}
                options={["en", "fr"]}
                value={field.state.value}
              />
            </PillField>
          )}
        </form.Field>
      </ComposerProperties>
      <ComposerFooter>
        {loadError ? (
          <FieldError className="mr-auto">
            Could not load the opportunities and profiles.
          </FieldError>
        ) : null}
        {createApplication.isError ? (
          <FieldError className="mr-auto">
            Could not create the application. The opportunity may be closed.
          </FieldError>
        ) : null}
        <SubmitButton isSubmitting={createApplication.isPending}>Create application</SubmitButton>
      </ComposerFooter>
    </form>
  );
}
