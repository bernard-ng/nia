import { Link, useRouterState } from "@tanstack/react-router";
import { BriefcaseBusinessIcon, ChevronsUpDownIcon, LogOutIcon, SettingsIcon } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "~/core/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/core/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSubButton,
} from "~/core/components/ui/sidebar";
import { authClient } from "~/features/auth/client/auth-client";

const navigationGroups = [
  {
    items: [{ title: "Overview", url: "/" }],
    title: "Workspace",
  },
  {
    items: [
      { title: "Applications", url: "/applications" },
      { title: "Opportunities", url: "/opportunities" },
    ],
    title: "Pipeline",
  },
  {
    items: [
      { title: "Documents", url: "/documents" },
      { title: "Career library", url: "/career" },
      { title: "Profiles", url: "/profile" },
    ],
    title: "Career",
  },
] as const;

export function AppSidebar() {
  return (
    <Sidebar collapsible="offcanvas">
      <SidebarHeader>
        <AppSidebarInfo />
      </SidebarHeader>
      <SidebarContent>
        <AppSidebarNavigation />
      </SidebarContent>
      <SidebarFooter>
        <AppSidebarUser />
      </SidebarFooter>
    </Sidebar>
  );
}

function AppSidebarInfo() {
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton render={<Link to="/" />} size="lg">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <BriefcaseBusinessIcon aria-hidden="true" className="size-4" />
          </span>
          <span className="grid flex-1 text-left text-sm leading-tight">
            <span className="truncate font-medium">Nia</span>
            <span className="truncate text-xs">Career workspace</span>
          </span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

function AppSidebarNavigation() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return navigationGroups.map((group) => (
    <SidebarGroup key={group.title}>
      <SidebarGroupLabel>{group.title}</SidebarGroupLabel>
      <SidebarMenu>
        {group.items.map((item) => (
          <SidebarMenuItem key={item.url}>
            <SidebarMenuSubButton
              isActive={
                item.url === "/"
                  ? pathname === item.url
                  : pathname === item.url || pathname.startsWith(`${item.url}/`)
              }
              render={<Link to={item.url} />}
            >
              <span>{item.title}</span>
            </SidebarMenuSubButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  ));
}

function AppSidebarUser() {
  const { data: session } = authClient.useSession();
  const name = session?.user.name?.trim() || "Nia user";
  const email = session?.user.email ?? "Signed in";
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                size="lg"
              />
            }
          >
            <Avatar className="size-8 rounded-lg">
              <AvatarImage alt={name} src={session?.user.image ?? undefined} />
              <AvatarFallback className="rounded-lg">{initials || "NI"}</AvatarFallback>
            </Avatar>
            <span className="grid min-w-0 flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">{name}</span>
              <span className="truncate text-xs">{email}</span>
            </span>
            <ChevronsUpDownIcon className="ml-auto size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-56 rounded-lg" side="right">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                  <Avatar className="size-8 rounded-lg">
                    <AvatarImage alt={name} src={session?.user.image ?? undefined} />
                    <AvatarFallback className="rounded-lg">{initials || "NI"}</AvatarFallback>
                  </Avatar>
                  <div className="grid min-w-0 flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-medium">{name}</span>
                    <span className="truncate text-xs">{email}</span>
                  </div>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem render={<Link to="/settings" />}>
                <SettingsIcon />
                Settings
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  void authClient.signOut().then(() => window.location.assign("/login"));
                }}
              >
                <LogOutIcon />
                Log out
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
