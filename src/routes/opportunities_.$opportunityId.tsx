import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute, notFound, useNavigate, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  ChevronRight,
  FileText,
  Languages,
  Link2,
  MapPin,
  PanelRight,
  Tag,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { z } from "zod";

import { Button } from "~/components/ui/button";
import { SidebarTrigger } from "~/components/ui/sidebar";
import { workspaceQueryKeys } from "~/core/integrations/tanstack-query/provider";
import { cn } from "~/core/lib/utils";
import { AddOpportunityDialog } from "~/features/opportunities/components/add-opportunity-dialog";
import { MarkdownContent } from "~/features/opportunities/components/markdown-content";
import { OpportunityStatusIcon } from "~/features/opportunities/components/opportunity-status-icon";
import type { OpportunitySummary, OpportunityType } from "~/features/workspace/domain/types";
import {
  deleteOpportunity,
  getOpportunity,
  setOpportunityStatus,
} from "~/features/workspace/server/workspace.functions";

const detailSearchSchema = z.object({
  tab: z.enum(["overview", "activity", "application"]).catch("overview").default("overview"),
});

export const Route = createFileRoute("/opportunities_/$opportunityId")({
  ssr: true,
  validateSearch: detailSearchSchema,
  loader: async ({ params }) => {
    const detail = await getOpportunity({ data: { id: params.opportunityId } });
    if (!detail) throw notFound();
    return detail;
  },
  head: ({ loaderData }) => ({
    meta: [{ title: `${loaderData?.opportunity.title ?? "Opportunity"} · Nia` }],
  }),
  component: OpportunityDetailPage,
});

const TYPE_LABELS: Record<OpportunityType, string> = {
  job: "Job",
  university: "University",
  scholarship: "Scholarship",
  fellowship: "Fellowship",
  grant: "Grant",
  conference: "Conference",
  programme: "Programme",
};
type OpportunityDetail = NonNullable<Awaited<ReturnType<typeof getOpportunity>>>;

function OpportunityDetailPage() {
  const initialDetail = Route.useLoaderData();
  const { opportunityId } = Route.useParams();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const loadOpportunity = useServerFn(getOpportunity);
  const { data: detail = initialDetail } = useQuery({
    queryKey: workspaceQueryKeys.opportunity(opportunityId),
    queryFn: async () => (await loadOpportunity({ data: { id: opportunityId } })) ?? initialDetail,
    initialData: initialDetail,
  });
  const [panelOpen, setPanelOpen] = useState(true);
  const opportunity = detail.opportunity;

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden">
      <OpportunityHeader
        onPanelToggle={() => setPanelOpen((value) => !value)}
        onTabChange={(tab) => navigate({ replace: true, search: { tab } })}
        opportunity={opportunity}
        panelOpen={panelOpen}
        tab={search.tab}
      />
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <main className="min-w-0 flex-1 overflow-y-auto">
          {search.tab === "overview" && <OpportunityOverview detail={detail} />}
          {search.tab === "activity" && <OpportunityActivity opportunity={opportunity} />}
          {search.tab === "application" && <OpportunityApplication detail={detail} />}
        </main>
        {panelOpen && <OpportunityProperties detail={detail} />}
      </div>
    </div>
  );
}

function OpportunityHeader({
  opportunity,
  tab,
  panelOpen,
  onTabChange,
  onPanelToggle,
}: {
  opportunity: OpportunitySummary;
  tab: "overview" | "activity" | "application";
  panelOpen: boolean;
  onTabChange: (tab: "overview" | "activity" | "application") => void;
  onPanelToggle: () => void;
}) {
  const remove = useServerFn(deleteOpportunity);
  const navigate = useNavigate();
  const mutation = useMutation({ mutationFn: remove });
  async function destroy() {
    if (!window.confirm("Delete this opportunity?")) return;
    try {
      await mutation.mutateAsync({ data: { id: opportunity.id } });
      void navigate({
        to: "/opportunities",
        search: { tab: "all", status: [], type: [], organization: [], language: [] },
      });
    } catch {
      window.alert("This opportunity cannot be deleted while an application is linked to it.");
    }
  }
  return (
    <>
      <div className="flex h-10 w-full shrink-0 items-center justify-between border-b px-6 py-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <SidebarTrigger />
          <div className="flex min-w-0 items-center gap-1.5 text-sm">
            <Link
              className="text-muted-foreground transition-colors hover:text-foreground"
              search={{ tab: "open", status: [], type: [], organization: [], language: [] }}
              to="/opportunities"
            >
              Opportunities
            </Link>
            <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="inline-flex size-5 shrink-0 items-center justify-center rounded bg-muted/50">
              <BriefcaseBusiness className="size-3.5" />
            </span>
            <span className="truncate font-medium">{opportunity.title}</span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <AddOpportunityDialog opportunity={opportunity} />
          <Button
            className="size-7 text-muted-foreground hover:text-destructive"
            onClick={destroy}
            size="icon"
            variant="ghost"
          >
            <Trash2 className="size-4" />
          </Button>
          <Button
            aria-label="Copy opportunity link"
            className="size-7 text-muted-foreground"
            onClick={() => navigator.clipboard.writeText(window.location.href)}
            size="icon"
            variant="ghost"
          >
            <Link2 className="size-4" />
          </Button>
        </div>
      </div>
      <div className="flex h-10 w-full shrink-0 items-center justify-between border-b px-6 py-1.5">
        <div className="flex items-center gap-1">
          {(
            [
              ["overview", "Overview"],
              ["activity", "Activity"],
              ["application", "Application"],
            ] as const
          ).map(([value, label]) => (
            <button
              className={cn(
                "inline-flex h-7 items-center rounded-full border px-2.5 text-xs font-medium transition-colors",
                tab === value
                  ? "border-border bg-accent text-foreground"
                  : "border-transparent text-muted-foreground hover:bg-accent/50 hover:text-foreground",
              )}
              key={value}
              onClick={() => onTabChange(value)}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
        <Button
          aria-label="Toggle opportunity properties"
          onClick={onPanelToggle}
          size="xs"
          variant={panelOpen ? "secondary" : "ghost"}
        >
          <PanelRight className="size-4" />
        </Button>
      </div>
    </>
  );
}

function OpportunityOverview({ detail }: { detail: OpportunityDetail }) {
  const opportunity = detail.opportunity;
  const changeStatus = useServerFn(setOpportunityStatus);
  const queryClient = useQueryClient();
  const router = useRouter();
  const expired = opportunity.deadline < new Date().toISOString().slice(0, 10);
  const mutation = useMutation({
    mutationFn: changeStatus,
    onSuccess: (updated) => {
      queryClient.setQueryData<OpportunityDetail>(workspaceQueryKeys.opportunity(opportunity.id), {
        ...detail,
        opportunity: updated,
      });
      queryClient.setQueryData<OpportunitySummary[]>(
        workspaceQueryKeys.opportunities,
        (current = []) => current.map((item) => (item.id === updated.id ? updated : item)),
      );
    },
  });
  async function toggleStatus() {
    await mutation.mutateAsync({
      data: { id: opportunity.id, status: opportunity.status === "open" ? "closed" : "open" },
    });
    await router.invalidate();
  }
  return (
    <div className="mx-auto max-w-3xl px-6 py-10 lg:px-10">
      <div className="mb-4 inline-flex size-10 items-center justify-center rounded-md bg-muted/50">
        <BriefcaseBusiness className="size-6" />
      </div>
      <h1 className="text-3xl font-semibold tracking-tight">{opportunity.title}</h1>
      <p className="mt-3 leading-relaxed text-muted-foreground">
        {opportunity.organization} is accepting applications for this{" "}
        {TYPE_LABELS[opportunity.type].toLowerCase()} opportunity in {opportunity.location}.
      </p>
      <div className="mt-6 flex flex-col gap-2.5 text-sm">
        <InlineRow label="Properties">
          <span className="inline-flex items-center gap-1.5">
            <OpportunityStatusIcon status={opportunity.status} />
            {opportunity.status === "open" ? "Open" : "Closed"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Tag className="size-3.5 text-muted-foreground" />
            {TYPE_LABELS[opportunity.type]}
          </span>
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <CalendarDays className="size-3.5" />
            Recorded
            <ArrowRight className="size-3" />
            {formatDate(opportunity.deadline)}
          </span>
        </InlineRow>
        <InlineRow label="Labels">
          <span className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs">
            <span className="size-2 rounded-full bg-violet-500" />
            {TYPE_LABELS[opportunity.type]}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs">
            <span className="size-2 rounded-full bg-blue-500" />
            {opportunity.sourceLocale.toUpperCase()}
          </span>
        </InlineRow>
        {detail.application && (
          <InlineRow label="Resources">
            <Link
              className="inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors hover:bg-accent/50"
              params={{ applicationId: detail.application.id }}
              search={{ tab: "overview" }}
              to="/applications/$applicationId"
            >
              <FileText className="size-3.5 text-muted-foreground" />
              Linked application
            </Link>
          </InlineRow>
        )}
      </div>
      <Button
        className="mt-8 h-auto w-full justify-center py-4 text-sm text-muted-foreground"
        disabled={mutation.isPending || (opportunity.status === "closed" && expired)}
        onClick={toggleStatus}
        variant="outline"
      >
        <OpportunityStatusIcon status={opportunity.status} />
        {mutation.isPending
          ? "Saving…"
          : opportunity.status === "open"
            ? "Close opportunity"
            : expired
              ? "Deadline passed"
              : "Reopen opportunity"}
      </Button>
      <div className="mt-10">
        <div className="mb-2 text-sm font-medium text-muted-foreground">Description</div>
        <MarkdownContent markdown={opportunity.description} />
      </div>
    </div>
  );
}

function OpportunityActivity({ opportunity }: { opportunity: OpportunitySummary }) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-10 lg:px-10">
      <h1 className="text-xl font-semibold">Activity</h1>
      <p className="mt-1 text-sm text-muted-foreground">Lifecycle events for this opportunity.</p>
      <div className="mt-8 border-l pl-5">
        <ActivityRow
          detail={`${opportunity.organization} · ${TYPE_LABELS[opportunity.type]}`}
          title={`Opportunity is ${opportunity.status}`}
        />
        <ActivityRow detail={formatDate(opportunity.deadline)} title="Application deadline" />
      </div>
    </div>
  );
}

function OpportunityApplication({ detail }: { detail: OpportunityDetail }) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-10 lg:px-10">
      <h1 className="text-xl font-semibold">Application</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        The application connected to this opportunity.
      </p>
      {detail.application ? (
        <Link
          className="mt-6 flex items-center gap-3 rounded-md p-3 transition-colors hover:bg-accent/40"
          params={{ applicationId: detail.application.id }}
          search={{ tab: "overview" }}
          to="/applications/$applicationId"
        >
          <span className="flex size-9 items-center justify-center rounded bg-muted">
            <FileText className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">{detail.application.title}</span>
            <span className="block text-xs text-muted-foreground">
              {detail.application.status.replace("_", " ")} ·{" "}
              {detail.application.completedRequirements}/{detail.application.requirementCount}{" "}
              requirements
            </span>
          </span>
          <ChevronRight className="size-4 text-muted-foreground" />
        </Link>
      ) : (
        <div className="mt-6 rounded-md bg-muted/20 p-8 text-center">
          <p className="text-sm">No application has been created yet.</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Open opportunities can be selected from the Create application composer.
          </p>
        </div>
      )}
    </div>
  );
}

function OpportunityProperties({ detail }: { detail: OpportunityDetail }) {
  const opportunity = detail.opportunity;
  return (
    <aside className="hidden h-full w-[380px] shrink-0 overflow-y-auto border-l bg-container xl:block">
      <div className="border-b px-5 pb-4 pt-4">
        <h2 className="mb-2.5 text-sm font-medium">Properties</h2>
        <div className="flex flex-col gap-1">
          <PropertyRow label="Status">
            <OpportunityStatusIcon status={opportunity.status} />
            {opportunity.status === "open" ? "Open" : "Closed"}
          </PropertyRow>
          <PropertyRow label="Type">
            <Tag className="size-3.5 text-muted-foreground" />
            {TYPE_LABELS[opportunity.type]}
          </PropertyRow>
          <PropertyRow label="Organization">
            <BriefcaseBusiness className="size-3.5 text-muted-foreground" />
            <span className="max-w-48 truncate">{opportunity.organization}</span>
          </PropertyRow>
          <PropertyRow label="Deadline">
            <CalendarDays className="size-3.5 text-muted-foreground" />
            {formatDate(opportunity.deadline)}
          </PropertyRow>
          <PropertyRow label="Language">
            <Languages className="size-3.5 text-muted-foreground" />
            {opportunity.sourceLocale === "en" ? "English" : "French"}
          </PropertyRow>
          <PropertyRow label="Location">
            <MapPin className="size-3.5 text-muted-foreground" />
            <span className="max-w-48 truncate">{opportunity.location}</span>
          </PropertyRow>
        </div>
      </div>
      <div className="px-5 py-4">
        <h2 className="mb-3 text-sm font-medium">Application</h2>
        {detail.application ? (
          <div className="flex items-center justify-between text-sm">
            <span>{detail.application.status.replace("_", " ")}</span>
            <span className="text-muted-foreground">
              {Math.round(
                (detail.application.completedRequirements / detail.application.requirementCount) *
                  100,
              )}
              %
            </span>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">No linked application.</p>
        )}
      </div>
    </aside>
  );
}

function InlineRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-24 shrink-0 text-muted-foreground">{label}</span>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}
function PropertyRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-7 items-center justify-between gap-4">
      <span className="shrink-0 text-sm text-muted-foreground">{label}</span>
      <div className="flex min-w-0 items-center gap-1.5 text-sm capitalize">{children}</div>
    </div>
  );
}
function ActivityRow({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="relative border-b py-4 last:border-b-0">
      <span className="absolute -left-[25px] top-5 size-2 rounded-full bg-violet-500 ring-4 ring-background" />
      <p className="text-sm font-medium capitalize">{title}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{detail}</p>
    </div>
  );
}
function formatDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
