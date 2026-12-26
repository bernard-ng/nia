import { expect, test } from "bun:test";

import { readTableFile } from "~/core/lib/files/table-file";
import { createWorkbook } from "~/core/lib/files/workbook";
import { opportunityIdentity } from "~/features/opportunities/model/opportunity-identity";
import { parseOpportunityRows } from "~/features/opportunities/model/opportunity-import";
import { opportunitiesExport } from "~/features/opportunities/model/opportunity-table";
import type { OpportunitySummary } from "~/features/opportunities/opportunity.contracts";

const opportunity: OpportunitySummary = {
  deadline: "2027-01-31",
  description: "Two years.\nIn Zürich.",
  id: "0b0f3c1e-6a53-4c0e-9d5a-1f2e3d4c5b6a",
  location: "Zürich",
  organization: "ETH",
  sourceLocale: "fr",
  status: "closed",
  title: "Research grant",
  type: "grant",
};

test("an exported Excel file can be imported", async () => {
  const workbook = await createWorkbook(opportunitiesExport([opportunity]).sheets);
  const rows = await readTableFile(new File([workbook], "opportunities.xlsx"));
  const { id: _id, ...imported } = opportunity;

  expect(parseOpportunityRows(rows)).toEqual({ opportunities: [imported], rejectedRows: [] });
});

test("columns can come in any order and in French, with the defaults of the form", () => {
  const { opportunities } = parseOpportunityRows([
    ["Lieu", "Titre", "Salaire", "Entreprise", "Date limite", "Description"],
    ["Remote", "Symfony developer", "50", "Acme", new Date("2027-02-01T00:00:00Z"), "A job."],
  ]);

  expect(opportunities).toEqual([
    {
      deadline: "2027-02-01",
      description: "A job.",
      location: "Remote",
      organization: "Acme",
      sourceLocale: "en",
      status: "open",
      title: "Symfony developer",
      type: "job",
    },
  ]);
});

test("a wrong row is reported with its number, and the others are kept", () => {
  const { opportunities, rejectedRows } = parseOpportunityRows([
    ["Title", "Organization", "Deadline", "Location", "Description", "Type"],
    ["First", "Acme", "2027-02-01", "Paris", "A job.", "Job"],
    [null, null, null, null, null, null],
    ["Second", "Acme", "01/02/2027", "Paris", "A job.", "Job"],
    ["Third", "Acme", "2027-02-01", "Paris", "A job.", "Internship"],
  ]);

  expect(opportunities.map(({ title }) => title)).toEqual(["First"]);
  expect(rejectedRows.map(({ row }) => row)).toEqual([4, 5]);
  expect(rejectedRows[0].message).toBe("Deadline: Write a day as 2027-01-31.");
  expect(rejectedRows[1].message).toStartWith("Type: Use one of: job,");
});

test("a file without the columns is refused", () => {
  expect(() => parseOpportunityRows([["Title", "Organization"]])).toThrow(
    "Missing: Deadline, Location, Description.",
  );
  expect(() => parseOpportunityRows([[""], []])).toThrow("empty");
});

test("the same offer in another case is the same opportunity, but not another year", () => {
  const identity = opportunityIdentity(opportunity);

  expect(opportunityIdentity({ ...opportunity, title: "RESEARCH GRANT" })).toBe(identity);
  expect(opportunityIdentity({ ...opportunity, deadline: "2028-01-31" })).not.toBe(identity);
});
