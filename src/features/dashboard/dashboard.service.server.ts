import { type Actor, READ_PERMISSION, runAction } from "~/core/api/actor.server";
import { readUserById } from "~/features/account/account.repository.server";
import { readApplicationsForUser } from "~/features/applications/application.repository.server";
import { readOpportunitiesForUser } from "~/features/opportunities/opportunity.repository.server";
import { readProfilesForUser } from "~/features/profile/profile-read.repository.server";

import { readActivity } from "./dashboard.repository.server";

const TERMINAL_APPLICATION_STATUSES = new Set(["accepted", "rejected", "withdrawn"]);

export function createDashboardService(actor: Actor) {
  return {
    get: () =>
      runAction(actor, READ_PERMISSION, async () => {
        const [applications, opportunities, profiles, user] = await Promise.all([
          readApplicationsForUser(actor.userId),
          readOpportunitiesForUser(actor.userId),
          readProfilesForUser(actor.userId),
          readUserById(actor.userId),
        ]);
        const active = applications.filter(
          (application) => !TERMINAL_APPLICATION_STATUSES.has(application.status),
        );
        const today = new Date().toISOString().slice(0, 10);
        const twoWeeks = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
        const deadlines = active.filter(
          (application) =>
            application.deadline &&
            application.deadline >= today &&
            application.deadline <= twoWeeks,
        );
        const nextDeadline =
          active
            .filter((application) => application.deadline && application.deadline >= today)
            .sort((a, b) => (a.deadline ?? "").localeCompare(b.deadline ?? ""))[0] ?? null;
        return {
          applications: active.slice(0, 4),
          counts: {
            activeApplications: active.length,
            applications: applications.length,
            openOpportunities: opportunities.filter((opportunity) => opportunity.status === "open")
              .length,
            opportunities: opportunities.length,
            profiles: profiles.length,
          },
          deadlines,
          metrics: {
            active: active.length,
            needsAction: active.filter(
              (application) => application.completedRequirements < application.requirementCount,
            ).length,
            upcoming: deadlines.length,
            waiting: active.filter((application) =>
              ["submitted", "under_review"].includes(application.status),
            ).length,
          },
          nextDeadline,
          user: {
            id: user.id,
            initials: user.name
              .split(/\s+/)
              .map((part) => part[0])
              .join("")
              .slice(0, 2)
              .toUpperCase(),
            name: user.name,
          },
        };
      }),
    listRecentActivity: () => runAction(actor, READ_PERMISSION, () => readActivity()),
  };
}
