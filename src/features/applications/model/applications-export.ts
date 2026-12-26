import { createSheet } from "~/core/lib/files/workbook";
import { LOCALE_LABELS } from "~/core/lib/locales";
import { OPPORTUNITY_TYPE_LABELS } from "~/features/opportunities/model/opportunity-labels";

import type { exportApplications } from "../application.functions";
import { APPLICATION_PRIORITY_LABELS, APPLICATION_STATUS_LABELS } from "./application-labels";

export type ExportedApplication = Awaited<ReturnType<typeof exportApplications>>[number];

export function applicationsExport(applications: readonly ExportedApplication[]) {
  return {
    json: { applications, version: 1 },
    name: "nia-applications",
    sheets: [
      createSheet("Applications", applications, [
        { title: "Title", value: ({ title }) => title, width: 40 },
        { title: "Organization", value: ({ organization }) => organization, width: 28 },
        { title: "Type", value: ({ type }) => OPPORTUNITY_TYPE_LABELS[type], width: 14 },
        { title: "Status", value: ({ status }) => APPLICATION_STATUS_LABELS[status], width: 14 },
        {
          title: "Priority",
          value: ({ priority }) => APPLICATION_PRIORITY_LABELS[priority],
          width: 10,
        },
        { title: "Deadline", value: ({ deadline }) => deadline, width: 12 },
        { title: "Submitted", value: ({ submittedOn }) => submittedOn, width: 12 },
        { title: "Language", value: ({ locale }) => LOCALE_LABELS[locale], width: 12 },
        { title: "Profile", value: ({ profileName }) => profileName, width: 28 },
        {
          title: "Requirements done",
          value: ({ requirements }) => requirements.filter(({ completed }) => completed).length,
          width: 18,
        },
        { title: "Requirements", value: ({ requirements }) => requirements.length, width: 14 },
        { title: "Next action", value: ({ nextAction }) => nextAction, width: 36 },
        { title: "Notes", value: ({ notes }) => notes, width: 80 },
      ]),
      createSheet(
        "Requirements",
        applications.flatMap((application) =>
          application.requirements.map((requirement) => ({ application, requirement })),
        ),
        [
          { title: "Application", value: ({ application }) => application.title, width: 40 },
          {
            title: "Organization",
            value: ({ application }) => application.organization,
            width: 28,
          },
          { title: "Requirement", value: ({ requirement }) => requirement.title, width: 32 },
          { title: "Done", value: ({ requirement }) => (requirement.completed ? "Yes" : "No") },
          { title: "Detail", value: ({ requirement }) => requirement.description, width: 60 },
        ],
      ),
      createSheet(
        "Status history",
        applications.flatMap((application) =>
          application.statusHistory.map((change) => ({ application, change })),
        ),
        [
          { title: "Application", value: ({ application }) => application.title, width: 40 },
          {
            title: "Organization",
            value: ({ application }) => application.organization,
            width: 28,
          },
          { title: "Status", value: ({ change }) => APPLICATION_STATUS_LABELS[change.status] },
          { title: "Date", value: ({ change }) => change.changedOn, width: 12 },
        ],
      ),
    ],
  };
}
