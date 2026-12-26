import { Link, useRouterState } from "@tanstack/react-router";

import { AppBar, type AppBarItem } from "~/core/ui/components/app-bar";
import { ThemeSelector } from "~/core/ui/components/theme-selector";
import { DeadlinesMenu } from "~/features/applications/components/deadlines-menu";

import type { RouteBreadcrumbItem } from "../routes/breadcrumbs";

export function AppHeader() {
  const breadcrumb = useRouterState({
    select: (state) =>
      [...state.matches].reverse().find((match) => match.staticData.breadcrumb)?.staticData
        .breadcrumb,
  });

  return (
    <AppBar
      actions={
        <>
          <DeadlinesMenu />
          <ThemeSelector />
        </>
      }
      items={[
        { id: "root", label: "Nia", link: <Link to="/" /> },
        ...(breadcrumb ?? []).map(appBarItem),
      ]}
    />
  );
}

function appBarItem({ label, to }: RouteBreadcrumbItem): AppBarItem {
  return {
    id: `${to ?? "current"}:${label}`,
    label,
    link: to ? <Link to={to} /> : undefined,
  };
}
