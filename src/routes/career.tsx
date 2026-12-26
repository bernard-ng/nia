import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

import { loadCareerLibraryPage } from "~/features/career/loaders/career-library.loader";

const CareerLibraryPage = lazyRouteComponent(
  () => import("~/features/career/pages/career-library.page"),
  "CareerLibraryPage",
);

export const Route = createFileRoute("/career")({
  ssr: true,
  loader: loadCareerLibraryPage,
  head: () => ({ meta: [{ title: "Career library · Nia" }] }),
  staticData: { breadcrumb: [{ label: "Career library" }] },
  component: CareerLibraryPage,
});
