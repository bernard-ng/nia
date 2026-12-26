import type { ImportedOpportunity } from "../opportunity.contracts";

/** Two opportunities are the same when title, organization and deadline match. A yearly grant has a new deadline each year. */
export function opportunityIdentity({
  deadline,
  organization,
  title,
}: Pick<ImportedOpportunity, "deadline" | "organization" | "title">) {
  return JSON.stringify([title, organization, deadline].map((value) => value.toLowerCase().trim()));
}
