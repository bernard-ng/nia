import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Bell, Search, X } from "lucide-react";
import type { ReactNode } from "react";

import { AppSidebar } from "~/core/components/layout/sidebar/app-sidebar";
import { ThemeApplier, ThemeToggle } from "~/core/components/layout/sidebar/theme-toggle";
import { Button } from "~/core/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "~/core/components/ui/popover";
import { SidebarProvider, SidebarTrigger } from "~/core/components/ui/sidebar";
import { useApplicationStore } from "~/features/applications/application.store";
import type { ApplicationViewSearch } from "~/features/applications/model/application-view-model";
import { UploadDocumentDialog } from "~/features/documents/components/upload-document-dialog";
import { AddOpportunityDialog } from "~/features/opportunities/components/add-opportunity-dialog";
import { ProfileFormDialog } from "~/features/profile/components/profile-form-dialog";

const routeTitles: Array<{ match: (pathname: string) => boolean; title: string }> = [
  { match: (pathname) => pathname === "/", title: "Overview" },
  { match: (pathname) => pathname.startsWith("/applications"), title: "Applications" },
  { match: (pathname) => pathname.startsWith("/opportunities"), title: "Opportunities" },
  { match: (pathname) => pathname.startsWith("/documents"), title: "Documents" },
  { match: (pathname) => pathname.startsWith("/career"), title: "Career library" },
  { match: (pathname) => pathname.startsWith("/profile"), title: "Profiles" },
  { match: (pathname) => pathname.startsWith("/settings"), title: "Settings" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const location = useRouterState({ select: (state) => state.location });
  const pathname = location.pathname;
  const current = routeTitles.find((route) => route.match(pathname));
  const navigate = useNavigate();
  const applicationSearchOpen = useApplicationStore((state) => state.applicationSearchOpen);
  const setApplicationSearchOpen = useApplicationStore((state) => state.setApplicationSearchOpen);
  const applications = useApplicationStore((state) => state.applications);
  const isApplicationsIndex = pathname === "/applications" || pathname === "/applications/";
  const isOpportunitiesIndex = pathname === "/opportunities" || pathname === "/opportunities/";
  const isDocumentsIndex = pathname === "/documents" || pathname === "/documents/";
  const isProfilesIndex = pathname === "/profile" || pathname === "/profile/";
  const hasRouteHeader = /^\/(opportunities|applications|profile)\/[^/]+\/?$/.test(pathname);
  const applicationSearch = location.search as Partial<ApplicationViewSearch>;
  const applicationQuery =
    isApplicationsIndex && typeof applicationSearch.q === "string" ? applicationSearch.q : "";

  const updateApplicationQuery = (q: string) => {
    void navigate({
      replace: true,
      search: {
        filters: applicationSearch.filters ?? [],
        q,
        tab: applicationSearch.tab ?? "all",
        view: applicationSearch.view ?? "list",
      },
      to: "/applications",
    });
  };

  return (
    <SidebarProvider>
      <ThemeApplier />
      <AppSidebar />
      <div className="flex h-svh min-w-0 flex-1 flex-col overflow-hidden bg-background">
        <div className="flex h-full w-full flex-col overflow-hidden bg-container">
          {!hasRouteHeader && (
            <header className="flex h-14 w-full shrink-0 items-center justify-between gap-2 border-b px-4">
              <div className="flex items-center gap-2">
                <SidebarTrigger />
                <span className="text-sm font-medium">{current?.title ?? "Nia"}</span>
              </div>
              <div className="flex items-center gap-1">
                {isOpportunitiesIndex ? (
                  <AddOpportunityDialog iconOnly />
                ) : isDocumentsIndex ? (
                  <UploadDocumentDialog iconOnly />
                ) : isProfilesIndex ? (
                  <ProfileFormDialog
                    trigger={
                      <Button size="icon">
                        <span className="text-base leading-none">+</span>
                        <span className="sr-only">Add profile</span>
                      </Button>
                    }
                  />
                ) : isApplicationsIndex && applicationSearchOpen ? (
                  <div className="flex h-7 items-center gap-1.5 rounded-md border bg-background px-2 text-muted-foreground">
                    <Search className="size-3.5" />
                    <input
                      aria-label="Search applications"
                      className="w-44 bg-transparent text-xs text-foreground outline-none"
                      onChange={(event) => updateApplicationQuery(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key !== "Escape") return;
                        if (applicationQuery) updateApplicationQuery("");
                        else setApplicationSearchOpen(false);
                      }}
                      placeholder="Search applications"
                      value={applicationQuery}
                    />
                    <button
                      aria-label={applicationQuery ? "Clear search" : "Close search"}
                      onClick={() => {
                        if (applicationQuery) updateApplicationQuery("");
                        else setApplicationSearchOpen(false);
                      }}
                      type="button"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ) : (
                  <Button
                    aria-label="Search"
                    onClick={() => {
                      if (isApplicationsIndex) setApplicationSearchOpen(true);
                    }}
                    size="icon"
                    variant="ghost"
                  >
                    <Search />
                  </Button>
                )}
                {!isOpportunitiesIndex && !isDocumentsIndex && !isProfilesIndex && (
                  <Popover>
                    <PopoverTrigger
                      render={
                        <Button
                          aria-label="Notifications"
                          className="relative"
                          size="icon"
                          variant="ghost"
                        />
                      }
                    >
                      <Bell />
                      {applications.some((application) =>
                        ["preparing", "submitted", "under_review"].includes(application.status),
                      ) && (
                        <span className="absolute right-1 top-1 size-1.5 rounded-full bg-orange-500" />
                      )}
                    </PopoverTrigger>
                    <PopoverContent align="end" className="w-80 p-0">
                      <div className="border-b px-3 py-2.5">
                        <p className="text-sm font-medium">Notifications</p>
                        <p className="text-xs text-muted-foreground">
                          Deadlines and applications waiting for action
                        </p>
                      </div>
                      <div className="max-h-72 overflow-y-auto p-1">
                        {applications
                          .filter((application) =>
                            ["preparing", "submitted", "under_review"].includes(application.status),
                          )
                          .slice(0, 5)
                          .map((application) => (
                            <Link
                              className="flex items-start gap-2 rounded-md px-2 py-2 hover:bg-accent"
                              key={application.id}
                              params={{ applicationId: application.id }}
                              search={{ tab: "overview" }}
                              to="/applications/$applicationId"
                            >
                              <span
                                className="mt-1 size-2 shrink-0 rounded-full"
                                style={{ backgroundColor: application.accent }}
                              />
                              <span className="min-w-0">
                                <span className="block truncate text-xs font-medium">
                                  {application.title}
                                </span>
                                <span className="block truncate text-[11px] text-muted-foreground">
                                  {application.nextAction}
                                  {application.deadline ? ` · due ${application.deadline}` : ""}
                                </span>
                              </span>
                            </Link>
                          ))}
                        {applications.length === 0 && (
                          <p className="px-2 py-5 text-center text-xs text-muted-foreground">
                            No notifications
                          </p>
                        )}
                      </div>
                    </PopoverContent>
                  </Popover>
                )}
                <ThemeToggle />
              </div>
            </header>
          )}
          <div className="@container/main min-h-0 w-full flex-1 overflow-auto">{children}</div>
        </div>
      </div>
    </SidebarProvider>
  );
}
