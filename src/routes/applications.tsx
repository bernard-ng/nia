import { Outlet, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/applications")({
  component: ApplicationsLayout,
});

function ApplicationsLayout() {
  return <Outlet />;
}
