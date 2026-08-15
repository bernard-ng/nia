import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  BriefcaseBusiness,
  CalendarDays,
  CircleCheck,
  CircleDashed,
  MapPin,
  Search,
  UserRound,
} from "lucide-react";
import { useMemo } from "react";
import { z } from "zod";

import { CapacityRing } from "~/components/ui/capacity-ring";
import { EmptyState, PageSkeleton, RouteErrorState } from "~/components/ui/data-state";
import { Input } from "~/components/ui/input";
import { workspaceQueryKeys } from "~/core/integrations/tanstack-query/provider";
import { cn } from "~/core/lib/utils";
import { getProfiles } from "~/features/workspace/server/workspace.functions";

const profileSearchSchema = z.object({
  tab: z.enum(["all", "ready", "needs_work"]).catch("all").default("all"),
  q: z.string().catch("").default(""),
});

export const Route = createFileRoute("/profile")({
  ssr: true,
  validateSearch: profileSearchSchema,
  loader: () => getProfiles(),
  pendingComponent: () => <PageSkeleton />,
  errorComponent: ({ error, reset }) => <RouteErrorState error={error} reset={reset} />,
  head: () => ({ meta: [{ title: "Profiles · Nia" }] }),
  component: ProfilesPage,
});

const tabs = [
  { value: "all", label: "All profiles" },
  { value: "ready", label: "Ready" },
  { value: "needs_work", label: "Needs work" },
] as const;

function ProfilesPage() {
  const initialProfiles = Route.useLoaderData();
  const loadProfiles = useServerFn(getProfiles);
  const { data: profiles = initialProfiles } = useQuery({
    queryKey: workspaceQueryKeys.profile,
    queryFn: () => loadProfiles(),
    initialData: initialProfiles,
  });
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const displayed = useMemo(
    () =>
      profiles.filter((profile) => {
        if (search.tab === "ready" && profile.completeness < 80) return false;
        if (search.tab === "needs_work" && profile.completeness >= 80) return false;
        const query = search.q.trim().toLowerCase();
        return (
          !query ||
          [profile.name, profile.fullName, profile.headline, profile.physicalAddress].some(
            (value) => value.toLowerCase().includes(query),
          )
        );
      }),
    [profiles, search],
  );

  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      <div className="flex h-10 w-full shrink-0 items-center justify-between border-b px-6 py-1.5">
        <div className="flex items-center gap-1">
          {tabs.map((item) => (
            <button
              className={cn(
                "inline-flex h-7 items-center rounded-full border px-2.5 text-xs font-medium transition-colors",
                search.tab === item.value
                  ? "border-border bg-accent text-foreground"
                  : "border-transparent text-muted-foreground hover:bg-accent/50 hover:text-foreground",
              )}
              key={item.value}
              onClick={() =>
                navigate({
                  replace: true,
                  search: (previous) => ({ ...previous, tab: item.value }),
                })
              }
              type="button"
            >
              {item.label}
            </button>
          ))}
        </div>
        <label className="flex h-7 w-56 items-center gap-2 rounded-md border bg-background px-2 text-muted-foreground">
          <Search className="size-3.5" />
          <Input
            className="h-auto border-0 bg-transparent p-0 text-xs shadow-none focus-visible:ring-0"
            onChange={(event) =>
              navigate({
                replace: true,
                search: (previous) => ({ ...previous, q: event.target.value }),
              })
            }
            placeholder="Search profiles"
            value={search.q}
          />
        </label>
      </div>
      <div className="flex h-8 shrink-0 items-center gap-3 border-b px-6 text-[11px] text-muted-foreground">
        <span className="min-w-0 flex-1">Name</span>
        <span className="hidden w-56 lg:block">Focus</span>
        <span className="hidden w-28 md:block">Experience</span>
        <span className="hidden w-28 sm:block">Completeness</span>
        <span className="hidden w-44 xl:block">Address</span>
        <span className="hidden w-24 2xl:block">Updated</span>
      </div>
      <main className="min-h-0 flex-1 overflow-y-auto">
        {displayed.map((profile) => (
          <Link
            className="flex min-h-14 items-center gap-3 border-b border-border/40 px-6 py-2.5 transition-colors hover:bg-sidebar/40"
            key={profile.id}
            params={{ profileId: profile.id }}
            to="/profile/$profileId"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{profile.name}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {profile.fullName}
              </span>
            </span>
            <span className="hidden w-56 min-w-0 items-center gap-1.5 text-xs text-muted-foreground lg:flex">
              <BriefcaseBusiness className="size-3.5 shrink-0" />
              <span className="truncate">{profile.headline || "No headline"}</span>
            </span>
            <span className="hidden w-28 items-center gap-1.5 text-xs text-muted-foreground md:flex">
              <BriefcaseBusiness className="size-3.5" />
              {profile.experienceCount} {profile.experienceCount === 1 ? "role" : "roles"}
            </span>
            <span className="hidden w-28 items-center gap-1.5 text-xs text-muted-foreground sm:flex">
              <CapacityRing value={profile.completeness} />
              {profile.completeness}%
            </span>
            <span className="hidden w-44 min-w-0 items-center gap-1.5 text-xs text-muted-foreground xl:flex">
              <MapPin className="size-3.5 shrink-0" />
              <span className="truncate">{profile.physicalAddress || "No address"}</span>
            </span>
            <span className="hidden w-24 items-center gap-1.5 text-xs text-muted-foreground 2xl:flex">
              <CalendarDays className="size-3.5" />
              {formatDate(profile.updatedAt)}
            </span>
          </Link>
        ))}
        {displayed.length === 0 && (
          <EmptyState
            className="min-h-72"
            description={
              profiles.length === 0
                ? "Create a focused profile for each role, language, research area, or industry you want to target."
                : "Change the selected tab or search query to see more profiles."
            }
            icon={
              profiles.length === 0 ? (
                <UserRound />
              ) : search.tab === "ready" ? (
                <CircleCheck />
              ) : (
                <CircleDashed />
              )
            }
            title={profiles.length === 0 ? "No profiles yet" : "No matching profiles"}
          />
        )}
      </main>
    </div>
  );
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en", { month: "short", day: "numeric" });
}
