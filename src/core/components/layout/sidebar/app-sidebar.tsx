import { RiGithubLine } from "@remixicon/react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  BriefcaseBusiness,
  ChevronLeft,
  ChevronsUpDown,
  CircleHelp,
  ExternalLink,
  FileStack,
  GraduationCap,
  Home,
  Keyboard,
  LibraryBig,
  Search,
  UserRound,
} from "lucide-react";

import { Button } from "~/core/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "~/core/components/ui/dropdown-menu";
import { Input } from "~/core/components/ui/input";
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
} from "~/core/components/ui/sidebar";
import { useApplicationStore } from "~/core/store/application-store";
import { authClient } from "~/features/auth/client/auth-client";

import { CreateApplicationButton } from "./create-application";
import { ThemeToggle } from "./theme-toggle";

const personalNav = [{ icon: Home, label: "Overview", to: "/" }] as const;

const workspaceNav: Array<{
  to: "/applications" | "/opportunities" | "/documents" | "/career" | "/profile";
  label: string;
  icon: typeof Home;
}> = [
  { icon: BriefcaseBusiness, label: "Applications", to: "/applications" },
  { icon: GraduationCap, label: "Opportunities", to: "/opportunities" },
  { icon: FileStack, label: "Documents", to: "/documents" },
  { icon: LibraryBig, label: "Career library", to: "/career" },
  { icon: UserRound, label: "Profiles", to: "/profile" },
];

export function AppSidebar() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isSettings = pathname.startsWith("/settings");

  return (
    <Sidebar collapsible="offcanvas">
      <SidebarHeader>{isSettings ? <BackToApp /> : <WorkspaceSwitcher />}</SidebarHeader>
      <SidebarContent>
        {isSettings ? (
          <SettingsNavigation pathname={pathname} />
        ) : (
          <>
            <PersonalNavigation />
            <WorkspaceNavigation />
          </>
        )}
      </SidebarContent>
      <SidebarFooter>
        <CircleFooter />
      </SidebarFooter>
    </Sidebar>
  );
}

function WorkspaceSwitcher() {
  const open = useApplicationStore((state) => state.workspaceMenuOpen);
  const setOpen = useApplicationStore((state) => state.setWorkspaceMenuOpen);
  const { data: session } = authClient.useSession();

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu onOpenChange={setOpen} open={open}>
          <div className="w-full flex gap-1 items-center pt-2">
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton
                className="h-8 p-1 data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                size="lg"
              >
                <div className="flex aspect-square size-6 items-center justify-center rounded bg-orange-500 text-sidebar-primary-foreground text-[10px] font-semibold">
                  NI
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">Nia</span>
                </div>
                <ChevronsUpDown className="ml-auto" />
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <ThemeToggle />
            <CreateApplicationButton />
          </div>
          <DropdownMenuContent
            align="end"
            className="w-[--radix-dropdown-menu-trigger-width] min-w-60 rounded-lg"
            side="bottom"
            sideOffset={4}
          >
            <DropdownMenuGroup>
              <DropdownMenuItem asChild>
                <Link to="/settings">
                  Settings<DropdownMenuShortcut>G then S</DropdownMenuShortcut>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem>Invite and manage members</DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem>Download desktop app</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>Switch Workspace</DropdownMenuSubTrigger>
              <DropdownMenuPortal>
                <DropdownMenuSubContent>
                  <DropdownMenuLabel className="max-w-56 truncate">
                    {session?.user.email ?? "Signed in"}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem>
                    <div className="flex aspect-square size-6 items-center justify-center rounded bg-orange-500 text-sidebar-primary-foreground text-[10px] font-semibold">
                      NI
                    </div>
                    Nia
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem>Create or join workspace</DropdownMenuItem>
                  <DropdownMenuItem>Add an account</DropdownMenuItem>
                </DropdownMenuSubContent>
              </DropdownMenuPortal>
            </DropdownMenuSub>
            <DropdownMenuItem
              onSelect={() => {
                void authClient.signOut().then(() => window.location.assign("/login"));
              }}
            >
              Log out<DropdownMenuShortcut>⌥⇧Q</DropdownMenuShortcut>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

function PersonalNavigation() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  return (
    <SidebarGroup>
      <SidebarMenu>
        {personalNav.map((item) => (
          <SidebarMenuItem key={item.to}>
            <SidebarMenuButton asChild isActive={pathname === item.to}>
              <Link to={item.to}>
                <item.icon />
                <span>{item.label}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}

function WorkspaceNavigation() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Workspace</SidebarGroupLabel>
      <SidebarMenu>
        {workspaceNav.map((item) => (
          <SidebarMenuItem key={item.to}>
            <SidebarMenuButton asChild isActive={pathname.startsWith(item.to)}>
              <Link to={item.to}>
                <item.icon />
                <span>{item.label}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}

function SettingsNavigation({ pathname }: { pathname: string }) {
  return (
    <>
      <SidebarGroup>
        <SidebarGroupLabel>Personal</SidebarGroupLabel>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={pathname === "/settings"}>
              <Link to="/settings">
                <UserRound />
                <span>Profile</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroup>
      <SidebarGroup>
        <SidebarGroupLabel>Workspace</SidebarGroupLabel>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link to="/career">
                <LibraryBig />
                <span>Career library</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link to="/profile">
                <UserRound />
                <span>Profiles</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link to="/applications">
                <BriefcaseBusiness />
                <span>Applications</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link to="/documents">
                <FileStack />
                <span>Documents</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroup>
    </>
  );
}

function BackToApp() {
  return (
    <div className="w-full flex items-center justify-between gap-2">
      <Button asChild className="w-fit" size="xs" variant="outline">
        <Link to="/applications">
          <ChevronLeft className="size-4" />
          Back to app
        </Link>
      </Button>
      <ThemeToggle />
    </div>
  );
}

function CircleFooter() {
  const helpOpen = useApplicationStore((state) => state.helpMenuOpen);
  const setHelpOpen = useApplicationStore((state) => state.setHelpMenuOpen);

  return (
    <div className="w-full flex flex-col gap-2">
      <div className="w-full flex items-center justify-between">
        <DropdownMenu onOpenChange={setHelpOpen} open={helpOpen}>
          <DropdownMenuTrigger asChild>
            <Button size="icon" variant="outline">
              <CircleHelp className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <div className="p-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input className="pl-8" placeholder="Search for help..." type="search" />
              </div>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Shortcuts</DropdownMenuLabel>
            <DropdownMenuItem>
              <Keyboard className="mr-2 h-4 w-4" />
              <span>Toggle sidebar</span>
              <span className="ml-auto text-xs text-muted-foreground">⌘B</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <a href="https://github.com/bernard-ng/nia" rel="noreferrer" target="_blank">
                <ExternalLink className="size-4" />
                <span>Nia on GitHub</span>
              </a>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button asChild size="icon" variant="secondary">
          <a href="https://github.com/bernard-ng/nia" rel="noreferrer" target="_blank">
            <RiGithubLine className="size-4" />
          </a>
        </Button>
      </div>
    </div>
  );
}
