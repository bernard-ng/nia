import { Link, useRouterState } from "@tanstack/react-router";

import { BrandMark } from "~/core/components/brand-mark";
import { AppSidebar } from "~/core/ui/components/app-shell";
import { SidebarContent, SidebarFooter, SidebarHeader } from "~/core/ui/components/sidebar";
import { SidebarBrand, SidebarLink, SidebarSection } from "~/core/ui/components/sidebar-navigation";

import { isCurrentPage, navigationGroups } from "../navigation";
import { AccountMenu } from "./account-menu";
import { SearchDialog } from "./search-dialog";

export function AppNavigation() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <AppSidebar>
      <SidebarHeader className="flex-row items-center justify-between gap-1 px-3 pt-4 pb-3">
        <SidebarBrand icon={<BrandMark />} name="Nia" render={<Link to="/" />} />
        <SearchDialog />
      </SidebarHeader>
      <SidebarContent className="gap-4 px-3 pt-1 pb-3">
        {navigationGroups.map((group) => (
          <SidebarSection isCollapsible key={group.title} title={group.title}>
            {group.items.map((item) => (
              <SidebarLink
                icon={item.icon}
                isActive={isCurrentPage(item.to, pathname)}
                key={item.to}
                render={<Link to={item.to} />}
                title={item.title}
              />
            ))}
          </SidebarSection>
        ))}
      </SidebarContent>
      <SidebarFooter className="px-3 pt-1 pb-3">
        <AccountMenu />
      </SidebarFooter>
    </AppSidebar>
  );
}
