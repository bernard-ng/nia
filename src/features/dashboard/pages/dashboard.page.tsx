import { Await, Link, getRouteApi } from "@tanstack/react-router";
import { PlusIcon } from "lucide-react";
import { Suspense, useState } from "react";

import { formatShortDay } from "~/core/lib/dates";
import { Button } from "~/core/ui/components/button";
import { EmptyNote } from "~/core/ui/components/empty-note";
import { ListPage } from "~/core/ui/components/list-page";
import { MetricStrip, MetricStripItem } from "~/core/ui/components/metric-strip";
import { PageHeader } from "~/core/ui/components/page-header";
import {
  PageToolbar,
  PageToolbarActions,
  ToolbarIconButton,
} from "~/core/ui/components/page-toolbar";
import { RecordLink, RecordList, RecordListRow } from "~/core/ui/components/record-list";
import { formatNumber } from "~/core/ui/lib/format";
import { ApplicationPriorityLabel } from "~/features/applications/components/application-priority-label";
import { ApplicationStatusDot } from "~/features/applications/components/application-status-dot";
import { applicationCompletion } from "~/features/applications/model/application-list-item";
import { OpportunityDialog } from "~/features/opportunities/components/opportunity-dialog";

import { DashboardCard } from "../components/dashboard-card";
import { RecentActivity, RecentActivitySkeleton } from "../components/recent-activity";

const routeApi = getRouteApi("/");

export function DashboardPage() {
  const { dashboard, recentActivity } = routeApi.useLoaderData();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const { applications, deadlines, metrics, user } = dashboard;
  const firstName = user.name.trim().split(/\s+/)[0];
  const allApplications = (
    <Button nativeButton={false} render={<Link to="/applications" />} size="sm" variant="ghost">
      View all
    </Button>
  );

  return (
    <ListPage>
      <PageToolbar>
        <PageToolbarActions>
          <ToolbarIconButton
            label="Add an opportunity"
            onClick={() => setIsAddOpen(true)}
            type="button"
          >
            <PlusIcon />
          </ToolbarIconButton>
        </PageToolbarActions>
      </PageToolbar>
      <PageHeader
        description="What needs your attention across your applications."
        title={firstName ? `Welcome back, ${firstName}` : "Welcome back"}
      />
      <MetricStrip columns={4}>
        <MetricStripItem
          description="Not closed yet"
          title="Active applications"
          value={formatNumber(metrics.active)}
        />
        <MetricStripItem
          description="With requirements to complete"
          title="Needs action"
          value={formatNumber(metrics.needsAction)}
        />
        <MetricStripItem
          description="Submitted or under review"
          title="Waiting"
          value={formatNumber(metrics.waiting)}
        />
        <MetricStripItem
          description="In the next 14 days"
          title="Deadlines"
          value={formatNumber(metrics.upcoming)}
        />
      </MetricStrip>
      <div className="grid items-start gap-3 @4xl/main:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-3 @4xl/main:col-span-2">
          <DashboardCard action={allApplications} title="Upcoming deadlines">
            {deadlines.length > 0 ? (
              <RecordList>
                {deadlines.map((application) => (
                  <RecordListRow
                    caption={application.nextAction || application.organization}
                    details={
                      <>
                        <ApplicationPriorityLabel priority={application.priority} />
                        <span className="w-14 text-right tabular-nums">
                          {application.deadline ? formatShortDay(application.deadline) : null}
                        </span>
                      </>
                    }
                    key={application.id}
                  >
                    <ApplicationLink id={application.id} title={application.title} />
                  </RecordListRow>
                ))}
              </RecordList>
            ) : (
              <EmptyNote>No deadline in the next two weeks.</EmptyNote>
            )}
          </DashboardCard>
          <DashboardCard action={allApplications} title="Recent applications">
            {applications.length > 0 ? (
              <RecordList>
                {applications.map((application) => (
                  <RecordListRow
                    caption={application.organization}
                    details={
                      <>
                        <ApplicationStatusDot status={application.status} />
                        <span className="w-14 text-right tabular-nums">
                          {applicationCompletion(application)}%
                        </span>
                      </>
                    }
                    key={application.id}
                  >
                    <ApplicationLink id={application.id} title={application.title} />
                  </RecordListRow>
                ))}
              </RecordList>
            ) : (
              <EmptyNote>No active application.</EmptyNote>
            )}
          </DashboardCard>
        </div>
        <DashboardCard title="Recent activity">
          <Suspense fallback={<RecentActivitySkeleton />}>
            <Await promise={recentActivity}>{(events) => <RecentActivity events={events} />}</Await>
          </Suspense>
        </DashboardCard>
      </div>

      <OpportunityDialog onOpenChange={setIsAddOpen} open={isAddOpen} />
    </ListPage>
  );
}

type ApplicationLinkProps = { id: string; title: string };

function ApplicationLink({ id, title }: ApplicationLinkProps) {
  return (
    <RecordLink render={<Link params={{ applicationId: id }} to="/applications/$applicationId" />}>
      {title}
    </RecordLink>
  );
}
