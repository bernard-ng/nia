import { describe, expect, test } from "bun:test";

import { addDays, formatDay, formatPeriod } from "~/core/lib/dates";

describe("dates", () => {
  test("a stored day never moves to the day before", () => {
    expect(formatDay("2026-01-01")).toBe("1 Jan 2026");
    expect(formatDay("2026-01-01T00:00:00.000Z")).toBe("1 Jan 2026");
  });

  test("adding days crosses months and years", () => {
    expect(addDays("2026-12-25", 14)).toBe("2027-01-08");
  });

  test("a period shows only the dates it has", () => {
    expect(formatPeriod({ current: true, endDate: "", startDate: "2024-01-15" })).toBe(
      "Jan 2024 – Present",
    );
    expect(formatPeriod({ current: false, endDate: "2025-03-01", startDate: "" })).toBe("Mar 2025");
    expect(formatPeriod({ current: false, endDate: "", startDate: "" })).toBe("");
  });
});
