import { expect, test } from "bun:test";

import {
  fromColumnFilters,
  toColumnFilters,
} from "~/features/opportunities/model/opportunity-filters";
import { opportunitySearchSchema } from "~/features/opportunities/model/opportunity-route.contracts";

test("the filters of the table and its address say the same", () => {
  const search = opportunitySearchSchema.parse({ organization: ["ETH"], tab: "open" });
  const restored = opportunitySearchSchema.parse({
    ...search,
    ...fromColumnFilters(toColumnFilters(search)),
  });

  expect(restored).toEqual(search);
  expect(toColumnFilters(opportunitySearchSchema.parse({ tab: "all" }))).toEqual([]);
});
