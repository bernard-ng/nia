import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Circle, Languages, Pencil, Trash2, UserRound } from "lucide-react";
import { useState } from "react";

import type { ContentLocale } from "~/core/api/contracts";
import { Button } from "~/core/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/core/components/ui/dialog";
import { PropertySelector } from "~/core/components/ui/property-selector";
import { queryKeys } from "~/core/integrations/tanstack-query/provider";
import type {
  ApplicationPriority,
  ApplicationStatus,
} from "~/features/applications/application.contracts";
import {
  deleteApplication,
  updateApplication,
} from "~/features/applications/application.functions";
import type { ProfileSummary } from "~/features/profile/profile.contracts";

import { ApplicationPriorityIcon } from "./application-priority-icon";

type EditableApplication = {
  id: string;
  profileId: string | null;
  status: ApplicationStatus;
  priority: ApplicationPriority;
  locale: ContentLocale;
  nextAction: string;
  notes: string;
};

const statuses = [
  "preparing",
  "submitted",
  "under_review",
  "interview",
  "offer",
  "accepted",
  "rejected",
  "withdrawn",
] as const;
const statusColors: Record<ApplicationStatus, string> = {
  accepted: "#22c55e",
  interview: "#26b5ce",
  offer: "#22c55e",
  preparing: "#eab308",
  rejected: "#ef4444",
  submitted: "#5e6ad2",
  under_review: "#8b5cf6",
  withdrawn: "#9ca3af",
};

export function ApplicationEditDialog({
  application,
  profiles,
}: {
  application: EditableApplication;
  profiles: ProfileSummary[];
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const save = useServerFn(updateApplication);
  const remove = useServerFn(deleteApplication);
  const queryClient = useQueryClient();
  const router = useRouter();
  const navigate = useNavigate();
  const mutation = useMutation({ mutationFn: save });
  const values = {
    locale: application.locale,
    nextAction: application.nextAction,
    notes: application.notes,
    priority: application.priority,
    profileId: application.profileId ?? profiles[0]?.id ?? "",
    status: application.status,
  };
  const form = useForm({
    defaultValues: values,
    onSubmit: async ({ value }) => {
      setError("");
      try {
        await mutation.mutateAsync({ data: { id: application.id, ...value } });
        await queryClient.invalidateQueries({ queryKey: queryKeys.applications });
        await queryClient.invalidateQueries({
          queryKey: queryKeys.application(application.id),
        });
        await router.invalidate();
        setOpen(false);
      } catch {
        setError("Could not update this application.");
      }
    },
  });

  async function destroy() {
    if (!window.confirm("Delete this application and its requirements?")) return;
    await remove({ data: { id: application.id } });
    await queryClient.invalidateQueries({ queryKey: queryKeys.applications });
    void navigate({
      search: { filters: [], q: "", tab: "all", view: "list" },
      to: "/applications",
    });
  }

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger asChild>
        <Button size="xs" variant="ghost">
          <Pencil />
          Edit
        </Button>
      </DialogTrigger>
      <DialogContent className="top-[30%] gap-0 p-0 sm:max-w-[750px]">
        <DialogHeader>
          <DialogTitle className="sr-only">Edit application</DialogTitle>
          <DialogDescription className="sr-only">Update this application.</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
        >
          <div className="space-y-3 px-4 pb-5 pt-8">
            <form.Field name="nextAction">
              {(field) => (
                <input
                  autoFocus
                  className="h-auto w-full bg-transparent text-2xl font-medium outline-none"
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder="Next action"
                  value={field.state.value}
                />
              )}
            </form.Field>
            <form.Field name="notes">
              {(field) => (
                <textarea
                  className="min-h-24 w-full resize-none bg-transparent text-sm leading-6 outline-none"
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder="Application notes…"
                  value={field.state.value}
                />
              )}
            </form.Field>
            <div className="flex flex-wrap gap-2">
              <form.Field name="profileId">
                {(field) => (
                  <PropertySelector
                    className="w-auto min-w-40"
                    onChange={field.handleChange}
                    options={profiles.map((profile) => ({
                      detail: profile.headline,
                      icon: <UserRound />,
                      label: profile.name,
                      value: profile.id,
                    }))}
                    placeholder="Select profile"
                    searchPlaceholder="Set profile…"
                    value={field.state.value}
                  />
                )}
              </form.Field>
              <form.Field name="status">
                {(field) => (
                  <PropertySelector
                    className="w-auto min-w-36"
                    onChange={field.handleChange}
                    options={statuses.map((value) => ({
                      icon: <Circle style={{ color: statusColors[value] }} />,
                      label: value
                        .replace("_", " ")
                        .replace(/\b\w/g, (letter) => letter.toUpperCase()),
                      value,
                    }))}
                    searchPlaceholder="Set status…"
                    value={field.state.value}
                  />
                )}
              </form.Field>
              <form.Field name="priority">
                {(field) => (
                  <PropertySelector
                    className="w-auto min-w-32"
                    onChange={field.handleChange}
                    options={(["urgent", "high", "medium", "low"] as const).map((value) => ({
                      icon: <ApplicationPriorityIcon priority={value} />,
                      label: value[0].toUpperCase() + value.slice(1),
                      value,
                    }))}
                    searchPlaceholder="Set priority…"
                    value={field.state.value}
                  />
                )}
              </form.Field>
              <form.Field name="locale">
                {(field) => (
                  <PropertySelector
                    className="w-auto min-w-32"
                    onChange={field.handleChange}
                    options={[
                      { icon: <Languages />, label: "English", value: "en" },
                      { icon: <Languages />, label: "French", value: "fr" },
                    ]}
                    searchPlaceholder="Set language…"
                    value={field.state.value}
                  />
                )}
              </form.Field>
            </div>
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>
          <div className="flex items-center justify-between border-t px-4 py-2.5">
            <Button
              className="text-destructive"
              onClick={destroy}
              size="sm"
              type="button"
              variant="ghost"
            >
              <Trash2 />
              Delete
            </Button>
            <div className="flex gap-2">
              <Button onClick={() => setOpen(false)} size="sm" type="button" variant="ghost">
                Cancel
              </Button>
              <Button disabled={mutation.isPending} size="sm" type="submit">
                {mutation.isPending ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
