import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronRight,
  Circle,
  FileCheck2,
  FileText,
  Languages,
  Link2,
  ListChecks,
  PanelRight,
  Plus,
  Trash2,
} from "lucide-react";
import { type FormEvent, type ReactNode, useState } from "react";
import { z } from "zod";

import { Button } from "~/components/ui/button";
import { CapacityRing } from "~/components/ui/capacity-ring";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";
import { SidebarTrigger } from "~/components/ui/sidebar";
import { workspaceQueryKeys } from "~/core/integrations/tanstack-query/provider";
import { cn } from "~/core/lib/utils";
import { ApplicationEditDialog } from "~/features/applications/components/application-edit-dialog";
import { ApplicationPriorityIcon } from "~/features/applications/components/application-priority-icon";
import {
  createRequirement,
  deleteRequirement,
  getApplication,
  getProfiles,
  setRequirementCompleted,
} from "~/features/workspace/server/workspace.functions";

const detailSearchSchema = z.object({
  tab: z.enum(["overview", "activity", "requirements"]).catch("overview").default("overview"),
});

export const Route = createFileRoute("/applications/$applicationId")({
  ssr: true,
  validateSearch: detailSearchSchema,
  loader: async ({ params }) => {
    const [application, profiles] = await Promise.all([
      getApplication({ data: { id: params.applicationId } }),
      getProfiles(),
    ]);
    if (!application) throw notFound();
    return { application, profiles };
  },
  head: ({ loaderData }) => ({
    meta: [{ title: `${loaderData?.application.title ?? "Application"} · Nia` }],
  }),
  component: ApplicationDetailPage,
});

type Application = NonNullable<Awaited<ReturnType<typeof getApplication>>>;

function ApplicationDetailPage() {
  const initialDetail = Route.useLoaderData();
  const initialApplication = initialDetail.application;
  const { applicationId } = Route.useParams();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const loadApplication = useServerFn(getApplication);
  const { data: application = initialApplication } = useQuery({
    queryKey: workspaceQueryKeys.application(applicationId),
    queryFn: async () =>
      (await loadApplication({ data: { id: applicationId } })) ?? initialApplication,
    initialData: initialApplication,
  });
  const [panelOpen, setPanelOpen] = useState(true);

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden">
      <ApplicationHeader
        application={application}
        onPanelToggle={() => setPanelOpen((value) => !value)}
        onTabChange={(tab) => navigate({ replace: true, search: { tab } })}
        panelOpen={panelOpen}
        profiles={initialDetail.profiles}
        tab={search.tab}
      />
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <main className="min-w-0 flex-1 overflow-y-auto">
          {search.tab === "overview" && (
            <ApplicationOverview
              application={application}
              onOpenRequirements={() => navigate({ search: { tab: "requirements" } })}
            />
          )}
          {search.tab === "activity" && <ApplicationActivity application={application} />}
          {search.tab === "requirements" && <ApplicationRequirements application={application} />}
        </main>
        {panelOpen && <ApplicationProperties application={application} />}
      </div>
    </div>
  );
}

function ApplicationHeader({
  application,
  profiles,
  tab,
  panelOpen,
  onTabChange,
  onPanelToggle,
}: {
  application: Application;
  profiles: Awaited<ReturnType<typeof getProfiles>>;
  tab: "overview" | "activity" | "requirements";
  panelOpen: boolean;
  onTabChange: (tab: "overview" | "activity" | "requirements") => void;
  onPanelToggle: () => void;
}) {
  return (
    <>
      <div className="flex h-10 w-full shrink-0 items-center justify-between border-b px-6 py-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <SidebarTrigger />
          <div className="flex min-w-0 items-center gap-1.5 text-sm">
            <Link
              className="text-muted-foreground transition-colors hover:text-foreground"
              search={{ q: "", tab: "all", view: "list", filters: [] }}
              to="/applications"
            >
              Applications
            </Link>
            <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
            <span
              className="inline-flex size-5 shrink-0 items-center justify-center rounded bg-muted/50 text-xs font-semibold"
              style={{ color: application.accent }}
            >
              {application.organization[0]}
            </span>
            <span className="truncate font-medium">{application.title}</span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <ApplicationEditDialog application={application} profiles={profiles} />
          <Button
            aria-label="Copy application link"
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
              ["requirements", "Requirements"],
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
          aria-label="Toggle application properties"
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

function ApplicationOverview({
  application,
  onOpenRequirements,
}: {
  application: Application;
  onOpenRequirements: () => void;
}) {
  const percent = completion(application);
  return (
    <div className="mx-auto max-w-3xl px-6 py-10 lg:px-10">
      <div
        className="mb-4 inline-flex size-10 items-center justify-center rounded-md bg-muted/50 text-base font-semibold"
        style={{ color: application.accent }}
      >
        {application.organization[0]}
      </div>
      <h1 className="text-3xl font-semibold tracking-tight">{application.title}</h1>
      <p className="mt-3 leading-relaxed text-muted-foreground">
        {application.organization} · {application.nextAction}
      </p>
      <div className="mt-6 flex flex-col gap-2.5 text-sm">
        <InlineRow label="Properties">
          <span className="inline-flex items-center gap-1.5">
            <ApplicationStatus status={application.status} />
            {statusLabel(application.status)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ApplicationPriorityIcon
              className="size-3.5 text-muted-foreground"
              priority={application.priority}
            />
            <span className="capitalize">{application.priority}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <CalendarDays className="size-3.5" />
            Created
            <ArrowRight className="size-3" />
            {formatDate(application.deadline)}
          </span>
        </InlineRow>
        <InlineRow label="Opportunity">
          <Link
            className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
            params={{ opportunityId: application.opportunityId }}
            search={{ tab: "overview" }}
            to="/opportunities/$opportunityId"
          >
            <FileCheck2 className="size-3.5 text-muted-foreground" />
            {application.organization} opportunity
          </Link>
        </InlineRow>
        <InlineRow label="Labels">
          <span className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs">
            <span className="size-2 rounded-full bg-violet-500" />
            {application.type}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs">
            <span className="size-2 rounded-full bg-blue-500" />
            {application.locale.toUpperCase()}
          </span>
        </InlineRow>
        <InlineRow label="Resources">
          <Link
            className="inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors hover:bg-accent/50"
            search={{
              tab: "all",
              category: [],
              language: [],
              rendition: [],
              certification: [],
              sort: "name-asc",
            }}
            to="/documents"
          >
            <FileText className="size-3.5 text-muted-foreground" />
            Documents
          </Link>
        </InlineRow>
      </div>
      <Button
        className="mt-8 h-auto w-full justify-center py-4 text-sm text-muted-foreground"
        onClick={onOpenRequirements}
        type="button"
        variant="outline"
      >
        <ListChecks className="size-4" />
        Review application requirements
      </Button>
      <section className="mt-10">
        <h2 className="mb-2 text-sm font-medium text-muted-foreground">Description</h2>
        <p className="text-[15px] leading-relaxed">{application.notes}</p>
      </section>
      <section className="mt-10">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-medium text-muted-foreground">Requirements</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {application.completedRequirements} of {application.requirementCount} complete
            </p>
          </div>
          <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <CapacityRing value={percent} />
            {percent}%
          </span>
        </div>
        <div className="space-y-1">
          {application.requirements.slice(0, 4).map((requirement) => (
            <RequirementRow
              compact
              key={requirement.id}
              onClick={onOpenRequirements}
              requirement={requirement}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

function ApplicationActivity({ application }: { application: Application }) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-10 lg:px-10">
      <h1 className="text-xl font-semibold">Activity</h1>
      <p className="mt-1 text-sm text-muted-foreground">Application events and status history.</p>
      <div className="mt-8 border-l pl-5">
        {application.timeline.map((item) => (
          <div className="relative py-4" key={item.id}>
            <span className="absolute -left-[25px] top-5 size-2 rounded-full bg-violet-500 ring-4 ring-background" />
            <p className="text-sm font-medium">{item.title}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {item.detail} · {item.date}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ApplicationRequirements({ application }: { application: Application }) {
  const setCompleted = useServerFn(setRequirementCompleted);
  const remove = useServerFn(deleteRequirement);
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: setCompleted,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: workspaceQueryKeys.application(application.id) }),
  });
  const removeMutation = useMutation({
    mutationFn: remove,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: workspaceQueryKeys.application(application.id) }),
  });
  return (
    <div className="mx-auto max-w-3xl px-6 py-10 lg:px-10">
      <div className="mb-7 flex items-end justify-between">
        <div>
          <h1 className="text-xl font-semibold">Requirements</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Documents and answers needed for submission.
          </p>
        </div>
        <RequirementDialog applicationId={application.id} />
      </div>
      <div className="space-y-1">
        {application.requirements.map((requirement) => (
          <div className="group flex items-center" key={requirement.id}>
            <button
              className="min-w-0 flex-1"
              onClick={() =>
                mutation.mutate({
                  data: {
                    applicationId: application.id,
                    requirementId: requirement.id,
                    completed: !requirement.complete,
                  },
                })
              }
              type="button"
            >
              <RequirementRow requirement={requirement} />
            </button>
            <Button
              className="size-7 opacity-0 group-hover:opacity-100"
              onClick={() =>
                removeMutation.mutate({
                  data: { applicationId: application.id, requirementId: requirement.id },
                })
              }
              size="icon"
              variant="ghost"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        ))}
        {application.requirements.length === 0 && (
          <p className="rounded-md bg-muted/20 py-10 text-center text-xs text-muted-foreground">
            No requirements yet.
          </p>
        )}
      </div>
    </div>
  );
}

function RequirementDialog({ applicationId }: { applicationId: string }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const create = useServerFn(createRequirement);
  const queryClient = useQueryClient();
  const mutation = useMutation({ mutationFn: create });
  async function submit(event: FormEvent) {
    event.preventDefault();
    await mutation.mutateAsync({ data: { applicationId, title, description } });
    await queryClient.invalidateQueries({
      queryKey: workspaceQueryKeys.application(applicationId),
    });
    setTitle("");
    setDescription("");
    setOpen(false);
  }
  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger asChild>
        <Button size="xs" variant="ghost">
          <Plus />
          Add requirement
        </Button>
      </DialogTrigger>
      <DialogContent className="top-[30%] gap-0 p-0 sm:max-w-[750px]">
        <DialogHeader>
          <DialogTitle className="sr-only">Add requirement</DialogTitle>
          <DialogDescription className="sr-only">Add an application requirement.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit}>
          <div className="space-y-3 px-4 pb-5 pt-8">
            <input
              autoFocus
              className="w-full bg-transparent text-2xl font-medium outline-none"
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Requirement title"
              value={title}
            />
            <textarea
              className="min-h-20 w-full resize-none bg-transparent text-sm leading-6 outline-none"
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Add details…"
              value={description}
            />
          </div>
          <div className="flex justify-end gap-2 border-t px-4 py-2.5">
            <Button onClick={() => setOpen(false)} size="sm" type="button" variant="ghost">
              Cancel
            </Button>
            <Button disabled={!title.trim() || mutation.isPending} size="sm" type="submit">
              {mutation.isPending ? "Adding…" : "Add requirement"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RequirementRow({
  requirement,
  compact = false,
  onClick,
}: {
  requirement: Application["requirements"][number];
  compact?: boolean;
  onClick?: () => void;
}) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      {...(onClick ? { type: "button" as const, onClick } : {})}
      className="flex w-full items-start gap-3 rounded-md px-2 py-3 text-left transition-colors hover:bg-accent/40"
    >
      <span
        className={cn(
          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border border-border text-transparent",
          requirement.complete && "border-violet-500 bg-violet-500 text-white",
        )}
      >
        {requirement.complete && <Check className="size-3.5" strokeWidth={2.5} />}
      </span>
      <span className={cn("min-w-0 flex-1", requirement.complete && "text-muted-foreground")}>
        <span
          className={cn(
            "block text-sm font-medium",
            requirement.complete && "line-through decoration-muted-foreground/70",
          )}
        >
          {requirement.title}
        </span>
        <span
          className={cn(
            "block text-xs text-muted-foreground",
            requirement.complete && "line-through decoration-muted-foreground/60",
          )}
        >
          {requirement.detail}
        </span>
        {!compact && requirement.warning && (
          <span className="mt-1 flex items-center gap-1 text-xs text-yellow-500">
            <AlertTriangle className="size-3" />
            {requirement.warning}
          </span>
        )}
      </span>
      <span className="text-xs text-muted-foreground">
        {requirement.complete ? "Complete" : "Open"}
      </span>
    </Tag>
  );
}

function ApplicationProperties({ application }: { application: Application }) {
  const percent = completion(application);
  return (
    <aside className="hidden h-full w-[380px] shrink-0 overflow-y-auto border-l bg-container xl:block">
      <section className="border-b px-5 pb-4 pt-4">
        <h2 className="mb-2.5 text-sm font-medium">Properties</h2>
        <div className="flex flex-col gap-1">
          <PropertyRow label="Status">
            <ApplicationStatus status={application.status} />
            {statusLabel(application.status)}
          </PropertyRow>
          <PropertyRow label="Priority">
            <ApplicationPriorityIcon
              className="size-3.5 text-muted-foreground"
              priority={application.priority}
            />
            <span className="capitalize">{application.priority}</span>
          </PropertyRow>
          <PropertyRow label="Progress">
            <CapacityRing value={percent} />
            {percent}%
          </PropertyRow>
          <PropertyRow label="Deadline">
            <CalendarDays className="size-3.5 text-muted-foreground" />
            {formatDate(application.deadline)}
          </PropertyRow>
          <PropertyRow label="Language">
            <Languages className="size-3.5 text-muted-foreground" />
            {application.locale === "en" ? "English" : "French"}
          </PropertyRow>
        </div>
      </section>
      <section className="px-5 py-4">
        <h2 className="mb-3 text-sm font-medium">Next action</h2>
        <p className="text-sm">{application.nextAction}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {application.requirementCount - application.completedRequirements} requirements remaining
        </p>
      </section>
    </aside>
  );
}

function ApplicationStatus({ status }: { status: Application["status"] }) {
  const color =
    status === "preparing"
      ? "text-yellow-500"
      : status === "submitted" || status === "under_review"
        ? "text-blue-500"
        : status === "accepted" || status === "offer"
          ? "text-green-500"
          : "text-muted-foreground";
  return <Circle className={cn("size-3.5", color)} />;
}
function InlineRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-24 shrink-0 text-muted-foreground">{label}</span>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}
function PropertyRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-7 items-center justify-between gap-4">
      <span className="shrink-0 text-sm text-muted-foreground">{label}</span>
      <div className="flex min-w-0 items-center gap-1.5 text-sm">{children}</div>
    </div>
  );
}
function completion(application: Application) {
  return application.requirementCount
    ? Math.round((application.completedRequirements / application.requirementCount) * 100)
    : 0;
}
function statusLabel(status: Application["status"]) {
  return status.replace("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}
function formatDate(value: string | null) {
  return value
    ? new Date(`${value}T12:00:00`).toLocaleDateString("en", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "No deadline";
}
