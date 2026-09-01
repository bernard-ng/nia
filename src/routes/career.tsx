import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

import { PageSkeleton, RouteErrorState } from "~/core/components/ui/data-state";
import { loadCareerLibraryPage } from "~/features/career/loaders/career-library.loader";

const CareerLibraryPage = lazyRouteComponent(
  () => import("~/features/career/pages/career-library.page"),
  "CareerLibraryPage",
);

export const Route = createFileRoute("/career")({
  ssr: true,
  loader: loadCareerLibraryPage,
  pendingComponent: () => <PageSkeleton />,
  errorComponent: ({ error, reset }) => <RouteErrorState error={error} reset={reset} />,
  head: () => ({ meta: [{ title: "Career library · Nia" }] }),
  component: CareerLibraryPage,
});
