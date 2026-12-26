import { expect, test } from "bun:test";

import { matchKeywords } from "~/core/ui/lib/command-filter";

test("a search looks in the keywords, never in the id", () => {
  const keywords = ["PhD in Machine Learning", "ETH Zürich"];

  expect(matchKeywords("application:1", "phd zurich", keywords)).toBe(1);
  expect(matchKeywords("application:1", "application", keywords)).toBe(0);
  expect(matchKeywords("application:1", "pmz", keywords)).toBe(0);
});
