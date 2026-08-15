import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { BriefcaseBusiness, CalendarDays, LibraryBig, Link2, MapPin, Trash2 } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "~/components/ui/button";
import { EmptyState, PageSkeleton, RouteErrorState } from "~/components/ui/data-state";
import { workspaceQueryKeys } from "~/core/integrations/tanstack-query/provider";
import {
  CareerEntryDialog,
  CareerExperienceDialog,
} from "~/features/career/components/career-dialogs";
import {
  PROFILE_SECTION_CONFIG,
  PROFILE_SECTION_ORDER,
} from "~/features/profile/model/profile-sections";
import {
  deleteCareerExperience,
  deleteCareerItem,
  getCareerLibrary,
} from "~/features/workspace/server/workspace.functions";

type CareerLibrary = Awaited<ReturnType<typeof getCareerLibrary>>;
type CareerExperience = CareerLibrary["experiences"][number];
type CareerItem = CareerLibrary["items"][number];

export const Route = createFileRoute("/career")({
  ssr: true,
  loader: () => getCareerLibrary(),
  pendingComponent: () => <PageSkeleton />,
  errorComponent: ({ error, reset }) => <RouteErrorState error={error} reset={reset} />,
  head: () => ({ meta: [{ title: "Career library · Nia" }] }),
  component: CareerLibraryPage,
});

function CareerLibraryPage() {
  const initialData = Route.useLoaderData();
  const loadCareerLibrary = useServerFn(getCareerLibrary);
  const { data = initialData } = useQuery({
    queryKey: workspaceQueryKeys.career,
    queryFn: () => loadCareerLibrary(),
    initialData,
  });

  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      <header className="flex shrink-0 items-center justify-end gap-2 border-b px-6 py-2">
        <div className="flex shrink-0 items-center gap-2">
          <CareerEntryDialog />
          <CareerExperienceDialog />
        </div>
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto max-w-5xl space-y-8">
          <CareerSection
            description="Roles are account-level records. Select them from any profile without duplicating the entry."
            title="Experience"
          >
            {data.experiences.map((experience) => (
              <ExperienceRow experience={experience} key={experience.id} />
            ))}
            {data.experiences.length === 0 && (
              <SectionEmpty description="No experience has been added to your career library." />
            )}
          </CareerSection>

          {PROFILE_SECTION_ORDER.map((kind) => {
            const entries = data.items.filter((item) => item.kind === kind);
            if (entries.length === 0) return null;
            return (
              <CareerSection
                description={`Reusable ${PROFILE_SECTION_CONFIG[kind].label.toLowerCase()} available to every profile.`}
                key={kind}
                title={PROFILE_SECTION_CONFIG[kind].label}
              >
                {entries.map((item) => (
                  <CareerItemRow item={item} key={item.id} />
                ))}
              </CareerSection>
            );
          })}

          {data.experiences.length === 0 && data.items.length === 0 && (
            <EmptyState
              className="min-h-80 rounded-lg border bg-container"
              description="Add your experience, education, skills, certifications, projects, and other career facts here. Profiles will only select from this library."
              icon={<LibraryBig />}
              title="Your career library is empty"
            />
          )}
        </div>
      </main>
    </div>
  );
}

function CareerSection({
  children,
  description,
  title,
}: {
  children: ReactNode;
  description: string;
  title: string;
}) {
  return (
    <section>
      <div className="mb-3">
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
      </div>
      <div className="overflow-hidden rounded-lg border bg-container divide-y divide-border/60">
        {children}
      </div>
    </section>
  );
}

function ExperienceRow({ experience }: { experience: CareerExperience }) {
  const title = experience.en.title || experience.fr.title || "Untitled role";
  const details = [experience.employmentType, experience.locationType].filter(Boolean).join(" · ");
  return (
    <CareerRow
      deleteKind="experience"
      editor={<CareerExperienceDialog experience={experience} />}
      id={experience.id}
      linkedProfileCount={experience.linkedProfileCount}
      meta={
        <>
          {details && <span>{details}</span>}
          {experience.location && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3" />
              {experience.location}
            </span>
          )}
          {experience.startDate && (
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3" />
              {formatRange(experience.startDate, experience.endDate, experience.current)}
            </span>
          )}
        </>
      }
      subtitle={experience.organization}
      title={title}
    />
  );
}

function CareerItemRow({ item }: { item: CareerItem }) {
  const title = item.en.title || item.fr.title || "Untitled entry";
  const subtitle = [item.organization, item.en.subtitle || item.fr.subtitle]
    .filter(Boolean)
    .join(" · ");
  return (
    <CareerRow
      deleteKind="item"
      editor={<CareerEntryDialog item={item} />}
      id={item.id}
      linkedProfileCount={item.linkedProfileCount}
      meta={
        <>
          {item.startDate && (
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3" />
              {formatRange(item.startDate, item.endDate, item.current)}
            </span>
          )}
          {item.skills && <span>{item.skills}</span>}
        </>
      }
      subtitle={subtitle}
      title={title}
    />
  );
}

function CareerRow({
  deleteKind,
  editor,
  id,
  linkedProfileCount,
  meta,
  subtitle,
  title,
}: {
  deleteKind: "experience" | "item";
  editor: ReactNode;
  id: string;
  linkedProfileCount: number;
  meta: ReactNode;
  subtitle: string;
  title: string;
}) {
  const queryClient = useQueryClient();
  const removeExperience = useServerFn(deleteCareerExperience);
  const removeItem = useServerFn(deleteCareerItem);
  const mutation = useMutation({
    mutationFn: () =>
      deleteKind === "experience"
        ? removeExperience({ data: { id } })
        : removeItem({ data: { id } }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: workspaceQueryKeys.career }),
        queryClient.invalidateQueries({ queryKey: workspaceQueryKeys.profile }),
      ]);
    },
  });
  const remove = () => {
    const linkedWarning =
      linkedProfileCount > 0
        ? ` This will also remove it from ${linkedProfileCount} linked ${linkedProfileCount === 1 ? "profile" : "profiles"}.`
        : "";
    if (window.confirm(`Delete “${title}” from your career library?${linkedWarning}`)) {
      mutation.mutate();
    }
  };

  return (
    <div className="flex min-h-16 items-center gap-4 px-4 py-3">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
        <BriefcaseBusiness className="size-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{title}</p>
        {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
          {meta}
        </div>
      </div>
      <span className="hidden shrink-0 items-center gap-1.5 text-xs text-muted-foreground sm:inline-flex">
        <Link2 className="size-3.5" />
        {linkedProfileCount === 0
          ? "Not used"
          : `${linkedProfileCount} ${linkedProfileCount === 1 ? "profile" : "profiles"}`}
      </span>
      {editor}
      <Button
        aria-label={`Delete ${title}`}
        className="size-8"
        disabled={mutation.isPending}
        onClick={remove}
        size="icon"
        type="button"
        variant="ghost"
      >
        <Trash2 />
      </Button>
    </div>
  );
}

function SectionEmpty({ description }: { description: string }) {
  return <p className="px-4 py-6 text-center text-xs text-muted-foreground">{description}</p>;
}

function formatRange(start: string, end: string, current: boolean) {
  const format = (value: string) =>
    new Date(`${value}T00:00:00`).toLocaleDateString("en", { month: "short", year: "numeric" });
  return `${format(start)} – ${current || !end ? "Present" : format(end)}`;
}
