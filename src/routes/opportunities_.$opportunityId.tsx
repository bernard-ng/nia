import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

import { loadOpportunityDetailPage } from "~/features/opportunities/loaders/opportunity-pages.loader";
import { opportunityDetailSearchSchema } from "~/features/opportunities/model/opportunity-route.contracts";

const OpportunityDetailPage = lazyRouteComponent(
  () => import("~/features/opportunities/pages/opportunity-detail.page"),
  "OpportunityDetailPage",
);

export const Route = createFileRoute("/opportunities_/$opportunityId")({
  ssr: true,
  validateSearch: opportunityDetailSearchSchema,
  loader: loadOpportunityDetailPage,
  head: ({ loaderData }) => ({
    meta: [{ title: `${loaderData?.opportunity.title ?? "Opportunity"} · Nia` }],
  }),
  staticData: {
    breadcrumb: [{ label: "Opportunities", to: "/opportunities" }, { label: "Opportunity" }],
  },
  component: OpportunityDetailPage,
});
