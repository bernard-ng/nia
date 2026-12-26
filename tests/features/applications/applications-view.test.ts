import { describe, expect, test } from "bun:test";

import {
  type ApplicationSummary,
  applicationSearchSchema,
} from "~/features/applications/application.contracts";
import {
  breakdownFilter,
  countByDimension,
} from "~/features/applications/model/application-breakdown";
import {
  applyApplicationFilters,
  replaceFilter,
  toggleOption,
  withOperator,
} from "~/features/applications/model/application-filters";
import {
  applicationCompletion,
  toApplicationListItem,
} from "~/features/applications/model/application-list-item";
import { createApplicationsView } from "~/features/applications/model/application-view-model";
import { upcomingDeadlines } from "~/features/applications/model/upcoming-deadlines";

function application(values: Partial<ApplicationSummary>): ApplicationSummary {
  return {
    accent: "",
    completedRequirements: 0,
    deadline: null,
    id: "application",
    locale: "en",
    nextAction: "",
    opportunityId: "opportunity",
    organization: "ETH",
    priority: "medium",
    profileId: null,
    profileName: null,
    requirementCount: 0,
    status: "preparing",
    title: "Doctorate",
    type: "job",
    ...values,
  };
}

const applications = [
  application({ deadline: "2026-05-02", id: "late", title: "Late" }),
  application({
    completedRequirements: 1,
    deadline: "2026-05-01",
    id: "soon",
    priority: "urgent",
    requirementCount: 2,
    title: "Soon",
  }),
  application({
    completedRequirements: 2,
    id: "sent",
    organization: "UNILU",
    requirementCount: 2,
    status: "submitted",
    title: "Sent",
  }),
  application({ deadline: "2026-05-01", id: "closed", status: "rejected", title: "Closed" }),
];

const display = {
  grouping: "status",
  ordering: "deadline",
  showClosed: false,
  showEmptyGroups: false,
} as const;

const titles = (list: readonly { title: string }[]) => list.map(({ title }) => title);

describe("applications view", () => {
  test("no requirement means no progress, not a division by zero", () => {
    expect(applicationCompletion({ completedRequirements: 0, requirementCount: 0 })).toBe(0);
    expect(applicationCompletion({ completedRequirements: 1, requirementCount: 3 })).toBe(33);
  });

  test("groups the open applications and orders each group", () => {
    const view = createApplicationsView(applications, applicationSearchSchema.parse({}), display);

    expect(view.groups.map(({ id }) => id)).toEqual(["preparing", "submitted"]);
    expect(titles(view.groups[0].applications)).toEqual(["Soon", "Late"]);
    expect(view.hiddenCount).toBe(0);
  });

  test("the search and the filters count what they hide", () => {
    const search = applicationSearchSchema.parse({ q: "unilu" });
    const view = createApplicationsView(applications, search, display);

    expect(titles(view.visible)).toEqual(["Sent"]);
    expect(view.hiddenCount).toBe(2);
  });

  test("an invalid address falls back to the whole list", () => {
    expect(
      applicationSearchSchema.parse({ filters: "x", q: 4, tab: "unknown", view: "map" }),
    ).toEqual({ filters: [], q: "", tab: "all", view: "list" });
  });

  test("deadlines keep both bounds and leave closed applications out", () => {
    expect(titles(upcomingDeadlines(applications, "2026-05-01", "2026-05-02"))).toEqual([
      "Soon",
      "Late",
    ]);
  });
});

describe("application filters", () => {
  const items = applications.map(toApplicationListItem);

  test("an option is added, then removed with its filter", () => {
    const added = toggleOption([], "status", "preparing");

    expect(titles(applyApplicationFilters(items, added))).toEqual(["Late", "Soon"]);
    expect(toggleOption(added, "status", "preparing")).toEqual([]);
  });

  test("an excluding filter keeps its direction when a value is added", () => {
    const [filter] = toggleOption([], "status", "preparing");
    const excluding = [withOperator(filter, "is none of")];
    const next = toggleOption(excluding, "status", "rejected");

    expect(titles(applyApplicationFilters(items, next))).toEqual(["Sent"]);
  });

  test("a range gets its second bound", () => {
    const filter = breakdownFilter("progress", "complete");

    expect(withOperator(filter, "is between")).toMatchObject({ values: [100, 100] });
  });

  test("a column has one filter", () => {
    const filter = breakdownFilter("priority", "urgent");

    expect(replaceFilter([filter], breakdownFilter("priority", "low"))).toHaveLength(1);
  });

  test("a row of the breakdown opens the applications it counts", () => {
    for (const dimension of ["progress", "priority", "organization"] as const) {
      for (const { count, key } of countByDimension(items, dimension)) {
        expect(
          applyApplicationFilters(items, [breakdownFilter(dimension, key)]),
          `${dimension} ${key}`,
        ).toHaveLength(count);
      }
    }
  });
});
