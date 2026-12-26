import { expect, test } from "bun:test";

import { safeRedirect } from "~/features/auth/model/safe-redirect";

test("a redirect stays inside the application", () => {
  expect(safeRedirect("/applications?tab=all")).toBe("/applications?tab=all");
  expect(safeRedirect("/")).toBe("/");

  for (const target of [undefined, "", "https://evil.test", "//evil.test", "/\\evil.test"]) {
    expect(safeRedirect(target), String(target)).toBe("/");
  }
});
