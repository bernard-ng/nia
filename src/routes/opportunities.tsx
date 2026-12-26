import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

import { loadOpportunitiesPage } from "~/features/opportunities/loaders/opportunity-pages.loader";
import { opportunitySearchSchema } from "~/features/opportunities/model/opportunity-route.contracts";

const OpportunitiesPage = lazyRouteComponent(
  () => import("~/features/opportunities/pages/opportunities.page"),
  "OpportunitiesPage",
);

export const Route = createFileRoute("/opportunities")({
  ssr: true,
  validateSearch: opportunitySearchSchema,
  loader: loadOpportunitiesPage,
  head: () => ({ meta: [{ title: "Opportunities · Nia" }] }),
  staticData: { breadcrumb: [{ label: "Opportunities" }] },
  component: OpportunitiesPage,
});
