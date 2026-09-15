import { Await, Link, getRouteApi } from "@tanstack/react-router";
import {
  ArrowRight,
  BriefcaseBusiness,
  Calendar,
  CalendarClock,
  Check,
  CircleAlert,
  CircleDashed,
  Clock3,
} from "lucide-react";
import { Suspense } from "react";

import { CapacityRing } from "~/core/components/ui/capacity-ring";
import { MetricCard } from "~/core/components/ui/metric-card";
import { ApplicationPriorityIcon } from "~/features/applications/components/application-priority-icon";
import { AddOpportunityDialog } from "~/features/opportunities/components/add-opportunity-dialog";

const routeApi = getRouteApi("/");

const statusLabels = {
  accepted: "Accepted",
  interview: "Interview",
  offer: "Offer",
  preparing: "Preparing",
  rejected: "Rejected",
  submitted: "Submitted",
  under_review: "Under review",
  withdrawn: "Withdrawn",
};

export function DashboardPage() {
  const { dashboard, recentActivity } = routeApi.useLoaderData();
  const displayName = dashboard.user.name.trim().split(/\s+/)[0] || "there";
  const today = new Intl.DateTimeFormat("en", { dateStyle: "full" }).format(new Date());
  const metrics = [
    {
      detail: "Across your pipeline",
      icon: BriefcaseBusiness,
      label: "Active applications",
      tone: "neutral",
      value: dashboard.metrics.active,
    },
    {
      detail: "Missing application items",
      icon: CircleAlert,
      label: "Needs action",
      tone: "warning",
      value: dashboard.metrics.needsAction,
    },
    {
      detail: "Submitted or in review",
      icon: Clock3,
      label: "Waiting",
      tone: "healthy",
      value: dashboard.metrics.waiting,
    },
    {
      detail: "Within 14 days",
      icon: CalendarClock,
      label: "Upcoming deadlines",
      tone: "danger",
      value: dashboard.metrics.upcoming,
    },
  ] as const;

  return (
    <div className="flex min-h-full w-full flex-col p-6 lg:p-8">
      <header className="flex items-start justify-between gap-6">
        <div>
          <p className="text-xs text-muted-foreground">{today}</p>
          <h1 className="mt-0.5 text-2xl font-semibold tracking-tight">
            Welcome back, {displayName}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Here’s what needs your attention across your applications.
          </p>
        </div>
        <AddOpportunityDialog />
      </header>
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <MetricCard key={metric.label} {...metric} />
        ))}
      </div>
      <main className="mt-10 min-w-0 space-y-10">
        <section>
          <SectionHeader
            detail="Applications due within the next 14 days"
            href="/applications"
            title="Upcoming deadlines"
          />
          <div className="mt-3 space-y-1">
            {dashboard.deadlines.map((application) => {
              const date = new Date(`${application.deadline}T12:00:00`);
              return (
                <Link
                  className="-mx-2 flex items-center gap-3 rounded-md px-2 py-2.5 transition-colors hover:bg-sidebar/50"
                  key={application.id}
                  params={{ applicationId: application.id }}
                  search={{ tab: "overview" }}
                  to="/applications/$applicationId"
                >
                  <div className="flex size-9 shrink-0 flex-col items-center justify-center rounded-md bg-muted/50 text-[10px] leading-none text-muted-foreground">
                    <span className="uppercase">
                      {date.toLocaleDateString("en", { month: "short" })}
                    </span>
                    <strong className="mt-1 text-sm text-foreground">{date.getDate()}</strong>
                  </div>
                  <ApplicationPriorityIcon
                    className="size-4 text-muted-foreground"
                    priority={application.priority}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{application.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {application.organization} · {application.nextAction}
                    </p>
                  </div>
                  <span className="text-xs capitalize text-muted-foreground">
                    {application.priority}
                  </span>
                </Link>
              );
            })}
            {dashboard.deadlines.length === 0 && (
              <p className="py-3 text-sm text-muted-foreground">
                No deadlines in the next two weeks.
              </p>
            )}
          </div>
        </section>
        <section>
          <SectionHeader
            detail="Your active application pipeline"
            href="/applications"
            title="Recent applications"
          />
          <div className="mt-3 space-y-1">
            {dashboard.applications.map((application) => {
              const percent = Math.round(
                (application.completedRequirements / application.requirementCount) * 100,
              );
              return (
                <Link
                  className="-mx-2 flex items-center gap-3 rounded-md px-2 py-2.5 text-sm transition-colors hover:bg-sidebar/50"
                  key={application.id}
                  params={{ applicationId: application.id }}
                  search={{ tab: "overview" }}
                  to="/applications/$applicationId"
                >
                  <span
                    className="flex size-8 shrink-0 items-center justify-center rounded bg-muted/50 text-xs font-semibold"
                    style={{ color: application.accent }}
                  >
                    {application.organization[0]}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{application.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {application.organization} · {application.type}
                    </span>
                  </span>
                  <span className="hidden w-28 items-center gap-1.5 text-xs md:flex">
                    <CircleDashed className="size-4 text-violet-500" />
                    {statusLabels[application.status]}
                  </span>
                  <span className="hidden w-16 items-center gap-1.5 text-xs text-muted-foreground sm:flex">
                    <CapacityRing value={percent} />
                    {percent}%
                  </span>
                  <span className="hidden w-20 items-center gap-1 text-xs text-muted-foreground lg:flex">
                    <Calendar className="size-3" />
                    {application.deadline
                      ? new Date(`${application.deadline}T12:00:00`).toLocaleDateString("en", {
                          day: "numeric",
                          month: "short",
                        })
                      : "—"}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
        <section>
          <div>
            <h2 className="text-xl font-semibold">Recent activity</h2>
            <p className="mt-1 text-xs text-muted-foreground">Your latest updates</p>
          </div>
          <Suspense fallback={<ActivitySkeleton />}>
            <Await promise={recentActivity}>
              {(items) => (
                <div className="mt-3 space-y-1">
                  {items.map((item) => (
                    <div
                      className="-mx-2 flex items-start gap-3 rounded-md px-2 py-2.5 hover:bg-sidebar/50"
                      key={item.id}
                    >
                      <span
                        className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ${item.tone === "green" ? "bg-green-500/10 text-green-500" : "bg-blue-500/10 text-blue-500"}`}
                      >
                        {item.tone === "green" ? (
                          <Check className="size-3.5" />
                        ) : (
                          <Clock3 className="size-3.5" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{item.title}</p>
                        <p className="truncate text-xs text-muted-foreground">{item.detail}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">{item.timestamp}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Await>
          </Suspense>
        </section>
      </main>
    </div>
  );
}

function SectionHeader({
  title,
  detail,
  href,
}: {
  title: string;
  detail: string;
  href: "/applications";
}) {
  return (
    <div className="flex items-end justify-between">
      <div>
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
      </div>
      <Link
        className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        search={{ filters: [], q: "", tab: "all", view: "list" }}
        to={href}
      >
        View all
        <ArrowRight className="size-3" />
      </Link>
    </div>
  );
}

function ActivitySkeleton() {
  return (
    <div className="mt-3 space-y-2">
      {[1, 2, 3, 4, 5].map((item) => (
        <div className="flex animate-pulse items-center gap-3 py-2" key={item}>
          <span className="size-6 rounded-full bg-muted" />
          <span className="flex-1 space-y-2">
            <span className="block h-3 w-1/2 rounded bg-muted" />
            <span className="block h-2 w-4/5 rounded bg-muted" />
          </span>
        </div>
      ))}
    </div>
  );
}
