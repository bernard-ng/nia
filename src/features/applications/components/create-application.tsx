import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { BriefcaseBusiness, Languages, Plus, UserRound } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";

import type { ContentLocale } from "~/core/api/contracts";
import { Button } from "~/core/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/core/components/ui/dialog";
import { PropertySelector } from "~/core/components/ui/property-selector";
import type { ApplicationPriority } from "~/features/applications/application.contracts";
import { createApplication } from "~/features/applications/application.functions";
import { useApplicationStore } from "~/features/applications/application.store";
import { ApplicationPriorityIcon } from "~/features/applications/components/application-priority-icon";
import { toApplicationIssue } from "~/features/applications/model/application-view-model";
import type { OpportunitySummary } from "~/features/opportunities/opportunity.contracts";
import { getOpenOpportunities } from "~/features/opportunities/opportunity.functions";
import type { ProfileSummary } from "~/features/profile/profile.contracts";
import { getProfiles } from "~/features/profile/profile.functions";

export function CreateApplicationButton() {
  const open = useApplicationStore((state) => state.createApplicationOpen);
  const setOpen = useApplicationStore((state) => state.setCreateApplicationOpen);

  return (
    <>
      <Button
        aria-label="Create application"
        className="h-8 w-8 shrink-0"
        onClick={() => setOpen(true)}
        size="icon"
        variant="secondary"
      >
        <Plus className="size-4" />
      </Button>
      <CreateApplicationDialog onOpenChange={setOpen} open={open} />
    </>
  );
}

function CreateApplicationDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const loadOpportunities = useServerFn(getOpenOpportunities);
  const loadProfiles = useServerFn(getProfiles);
  const saveApplication = useServerFn(createApplication);
  const [opportunities, setOpportunities] = useState<OpportunitySummary[]>([]);
  const [profiles, setProfiles] = useState<ProfileSummary[]>([]);
  const [opportunityId, setOpportunityId] = useState("");
  const [profileId, setProfileId] = useState("");
  const [locale, setLocale] = useState<ContentLocale>("en");
  const [priority, setPriority] = useState<ApplicationPriority>("medium");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const addApplication = useApplicationStore((state) => state.addApplication);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setError("");
    void Promise.all([loadOpportunities(), loadProfiles()])
      .then(([items, profileItems]) => {
        if (!active) return;
        setOpportunities(items);
        setProfiles(profileItems);
        setOpportunityId((current) =>
          items.some((item) => item.id === current) ? current : (items[0]?.id ?? ""),
        );
        setProfileId((current) =>
          profileItems.some((item) => item.id === current) ? current : (profileItems[0]?.id ?? ""),
        );
      })
      .catch(() => {
        if (active) setError("Could not load open opportunities.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadOpportunities, loadProfiles, open]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!opportunityId || !profileId || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const application = await saveApplication({
        data: { locale, opportunityId, priority, profileId },
      });
      addApplication(toApplicationIssue(application));
      onOpenChange(false);
      void navigate({
        search: { filters: [], q: "", tab: "all", view: "board" },
        to: "/applications",
      });
    } catch {
      setError("This opportunity is no longer available. Refresh and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="top-[30%] gap-0 p-0 sm:max-w-[750px]">
        <form onSubmit={submit}>
          <DialogHeader className="px-4 pt-4">
            <DialogTitle className="sr-only">Create application</DialogTitle>
            <DialogDescription className="sr-only">
              Start from an open opportunity and choose a focused profile.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 px-4 pb-5 pt-8">
            <h2 className="text-2xl font-medium">Start an application</h2>
            <p className="text-sm text-muted-foreground">
              Choose the opportunity and the focused profile that should ground this application.
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="grid gap-1.5 text-xs font-medium">
                <span>Open opportunity</span>
                <PropertySelector
                  disabled={loading || opportunities.length === 0}
                  onChange={setOpportunityId}
                  options={opportunities.map((opportunity) => ({
                    detail: opportunity.organization,
                    icon: <BriefcaseBusiness />,
                    label: opportunity.title,
                    value: opportunity.id,
                  }))}
                  placeholder={loading ? "Loading opportunities…" : "Select an opportunity"}
                  searchPlaceholder="Search opportunities…"
                  value={opportunityId}
                />
              </label>
              <label className="grid gap-1.5 text-xs font-medium">
                <span>Focused profile</span>
                <PropertySelector
                  disabled={loading || profiles.length === 0}
                  onChange={setProfileId}
                  options={profiles.map((profile) => ({
                    detail: profile.headline,
                    icon: <UserRound />,
                    label: profile.name,
                    value: profile.id,
                  }))}
                  placeholder="Select a profile"
                  searchPlaceholder="Search profiles…"
                  value={profileId}
                />
              </label>
            </div>
            {(opportunities.length === 0 || profiles.length === 0) && !loading && !error && (
              <p className="rounded-md bg-muted/30 px-3 py-4 text-center text-xs text-muted-foreground">
                {opportunities.length === 0
                  ? "Add an open opportunity first."
                  : "Create a profile first."}
              </p>
            )}
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1.5 text-xs font-medium">
                <span>Application language</span>
                <PropertySelector
                  onChange={setLocale}
                  options={[
                    { icon: <Languages />, label: "English", value: "en" },
                    { icon: <Languages />, label: "French", value: "fr" },
                  ]}
                  searchPlaceholder="Set language…"
                  value={locale}
                />
              </label>
              <label className="grid gap-1.5 text-xs font-medium">
                <span>Priority</span>
                <PropertySelector
                  onChange={setPriority}
                  options={(["urgent", "high", "medium", "low"] as const).map((value) => ({
                    icon: <ApplicationPriorityIcon priority={value} />,
                    label: value[0].toUpperCase() + value.slice(1),
                    value,
                  }))}
                  searchPlaceholder="Set priority…"
                  value={priority}
                />
              </label>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <ApplicationPriorityIcon className="size-4" priority={priority} />
              <span>{priority[0].toUpperCase() + priority.slice(1)} priority</span>
            </div>
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>
          <DialogFooter className="border-t px-5 py-3">
            <Button onClick={() => onOpenChange(false)} type="button" variant="ghost">
              Cancel
            </Button>
            <Button disabled={!opportunityId || !profileId || submitting} type="submit">
              {submitting ? "Creating…" : "Create application"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
