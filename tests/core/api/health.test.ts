import { expect, test } from "bun:test";

import { reportLiveness } from "~/core/api/health.server";

test("the process answers without the database, and the answer is never cached", async () => {
  const response = reportLiveness();

  expect(response.status).toBe(200);
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect(await response.json()).toEqual({ status: "ok" });
});
