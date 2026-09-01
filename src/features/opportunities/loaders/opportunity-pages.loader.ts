import { notFound } from "@tanstack/react-router";

import {
  getOpportunities,
  getOpportunity,
} from "~/features/workspace/server/controllers/opportunity.functions";

export const loadOpportunitiesPage = () => getOpportunities();

export async function loadOpportunityDetailPage({ params }: { params: { opportunityId: string } }) {
  const detail = await getOpportunity({ data: { id: params.opportunityId } });
  if (!detail) throw notFound();
  return detail;
}
