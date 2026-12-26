import { expect, test } from "bun:test";

import { resolveBaseUrl, resolveTrustedOrigins } from "~/features/auth/server/trusted-origins";

const baseUrl = "https://nia.test";

test("only the listed sites are trusted in production", () => {
  expect(
    resolveTrustedOrigins({
      baseUrl,
      extraOrigins: "https://other.test, https://nia.test,",
      isDevelopment: false,
    }),
  ).toEqual([baseUrl, "https://other.test"]);
});

test("any port of this machine is trusted in development", () => {
  expect(
    resolveTrustedOrigins({ baseUrl, extraOrigins: undefined, isDevelopment: true }),
  ).toContain("http://localhost:*");
});

test("emailed links have a fixed address in production only", () => {
  expect(resolveBaseUrl({ baseUrl, isDevelopment: false })).toBe(baseUrl);
  expect(resolveBaseUrl({ baseUrl, isDevelopment: true })).toMatchObject({ fallback: baseUrl });
});
