import { expect, test } from "bun:test";

import { fullResumeSelection, toggleValue } from "~/features/profile/model/resume-selection";

test("a resume starts with the whole profile", () => {
  expect(
    fullResumeSelection({
      experience: [{ id: "role" }],
      items: [{ id: "degree", kind: "education" }],
    }),
  ).toEqual({
    includedExperienceIds: ["role"],
    includedItemIds: ["degree"],
    includedSections: ["summary", "experience", "education"],
  });
});

test("a value is left out, then put back", () => {
  expect(toggleValue(["a", "b"], "a")).toEqual(["b"]);
  expect(toggleValue(["b"], "a")).toEqual(["b", "a"]);
});
