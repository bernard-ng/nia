import { asc, inArray } from "drizzle-orm";

import { toDateOnly } from "~/core/api/repository.server";
import { getDatabase } from "~/core/lib/db/client.server";
import {
  applicationRequirements,
  applicationStatusHistory,
  applications,
} from "~/core/lib/db/schema";

import { readApplicationsForUser } from "./application.repository.server";

/** Every application of an account, with what its page shows. */
export async function readApplicationsExportForUser(userId: string) {
  const db = getDatabase();
  const summaries = await readApplicationsForUser(userId);
  const ids = summaries.map(({ id }) => id);
  const [records, requirements, history] = await Promise.all([
    db
      .select({
        createdAt: applications.createdAt,
        id: applications.id,
        notes: applications.notes,
        submittedAt: applications.submittedAt,
      })
      .from(applications)
      .where(inArray(applications.id, ids)),
    db
      .select()
      .from(applicationRequirements)
      .where(inArray(applicationRequirements.applicationId, ids))
      .orderBy(asc(applicationRequirements.position), asc(applicationRequirements.createdAt)),
    db
      .select()
      .from(applicationStatusHistory)
      .where(inArray(applicationStatusHistory.applicationId, ids))
      .orderBy(asc(applicationStatusHistory.changedAt)),
  ]);
  const recordsById = new Map(records.map((record) => [record.id, record]));

  return summaries.map((summary) => {
    const record = recordsById.get(summary.id);

    return {
      createdOn: toDateOnly(record?.createdAt ?? null),
      deadline: summary.deadline,
      id: summary.id,
      locale: summary.locale,
      nextAction: summary.nextAction,
      notes: record?.notes ?? "",
      opportunityId: summary.opportunityId,
      organization: summary.organization,
      priority: summary.priority,
      profileId: summary.profileId,
      profileName: summary.profileName,
      requirements: requirements
        .filter(({ applicationId }) => applicationId === summary.id)
        .map(({ completed, description, title }) => ({
          completed,
          description: description ?? "",
          title,
        })),
      status: summary.status,
      statusHistory: history
        .filter(({ applicationId }) => applicationId === summary.id)
        .map(({ changedAt, toStatus }) => ({
          changedOn: changedAt.toISOString().slice(0, 10),
          status: toStatus,
        })),
      submittedOn: toDateOnly(record?.submittedAt ?? null),
      title: summary.title,
      type: summary.type,
    };
  });
}
