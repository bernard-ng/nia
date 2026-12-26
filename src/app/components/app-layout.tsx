import type { ReactNode } from "react";

import { AppShell, AppShellContent } from "~/core/ui/components/app-shell";

import { AppHeader } from "./app-header";
import { AppNavigation } from "./app-navigation";

type AppLayoutProps = { children: ReactNode };

/** The sidebar and the panel of a signed-in page. */
export function AppLayout({ children }: AppLayoutProps) {
  return (
    <AppShell>
      <AppNavigation />
      <AppShellContent className="gap-4 p-4" header={<AppHeader />}>
        {children}
      </AppShellContent>
    </AppShell>
  );
}
