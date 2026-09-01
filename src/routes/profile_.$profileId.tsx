import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute, notFound, useNavigate, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  BriefcaseBusiness,
  ChevronRight,
  Download,
  LibraryBig,
  Mail,
  MapPin,
  Phone,
  Plus,
  Trash2,
  UserRound,
} from "lucide-react";
import { type ReactNode, useState } from "react";

import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import { PageSkeleton, RouteErrorState } from "~/components/ui/data-state";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";
import { SidebarTrigger } from "~/components/ui/sidebar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { workspaceQueryKeys } from "~/core/integrations/tanstack-query/provider";
import { ProfileFormDialog } from "~/features/profile/components/profile-form-dialog";
import { ProfileItemDialog } from "~/features/profile/components/profile-item-dialog";
import {
  PROFILE_SECTION_CONFIG,
  PROFILE_SECTION_ORDER,
} from "~/features/profile/model/profile-sections";
import type { ContentLocale, ResumeSectionKey } from "~/features/workspace/domain/types";
import {
  deleteProfile,
  exportProfileResume,
  getProfile,
  removeProfileExperience,
  removeProfileItem,
  reuseProfileExperience,
} from "~/features/workspace/server/workspace.functions";

export const Route = createFileRoute("/profile_/$profileId")({
  ssr: true,
  loader: async ({ params }) => {
    const profile = await getProfile({ data: { id: params.profileId } });
    if (!profile) throw notFound();
    return profile;
  },
  pendingComponent: () => <PageSkeleton />,
  errorComponent: ({ error, reset }) => <RouteErrorState error={error} reset={reset} />,
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.name ?? "Profile"} · Nia` }] }),
  component: ProfileDetailPage,
});

type Profile = NonNullable<Awaited<ReturnType<typeof getProfile>>>;

function ProfileDetailPage() {
  const initial = Route.useLoaderData();
  const [locale, setLocale] = useState<ContentLocale>(initial.primaryLocale);
  const { profileId } = Route.useParams();
  const loadProfile = useServerFn(getProfile);
  const exportResume = useServerFn(exportProfileResume);
  const removeProfile = useServerFn(deleteProfile);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: profile = initial } = useQuery({
    queryKey: [...workspaceQueryKeys.profile, profileId],
    queryFn: async () => (await loadProfile({ data: { id: profileId } })) ?? initial,
    initialData: initial,
  });
  const [error, setError] = useState("");
  const exportMutation = useMutation({ mutationFn: exportResume });
  const deleteMutation = useMutation({ mutationFn: removeProfile });

  async function downloadResume(
    downloadLocale: ContentLocale,
    selection: {
      includedExperienceIds: string[];
      includedItemIds: string[];
      includedSections: ResumeSectionKey[];
    },
  ) {
    setError("");
    try {
      const result = await exportMutation.mutateAsync({
        data: { id: profile.id, locale: downloadLocale, ...selection },
      });
      const bytes = Uint8Array.from(atob(result.base64), (character) => character.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: result.contentType }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = result.fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
    } catch {
      setError("Could not render this profile as a PDF.");
    }
  }

  async function destroy() {
    if (
      !window.confirm(
        `Delete “${profile.content[locale].name || profile.name}”? Applications using it will keep working but become unassigned.`,
      )
    )
      return;
    await deleteMutation.mutateAsync({ data: { id: profile.id } });
    await queryClient.invalidateQueries({ queryKey: workspaceQueryKeys.profile });
    void navigate({ to: "/profile" });
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex h-10 shrink-0 items-center justify-between border-b px-6">
        <div className="flex min-w-0 items-center gap-2">
          <SidebarTrigger />
          <Link className="text-sm text-muted-foreground" to="/profile">
            Profiles
          </Link>
          <ChevronRight className="size-3.5 text-muted-foreground" />
          <span className="truncate text-sm font-medium">
            {profile.content[locale].name || profile.name}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <ResumeExportDialog
            onDownload={downloadResume}
            pending={exportMutation.isPending}
            profile={profile}
          />
          <ProfileFormDialog
            profile={{
              id: profile.id,
              primaryLocale: profile.primaryLocale,
              selectedLinkIds: profile.identity.links.map((link) => link.id),
              content: profile.content,
            }}
          />
          <Button
            className="size-7 text-muted-foreground hover:text-destructive"
            onClick={destroy}
            size="icon"
            variant="ghost"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto px-6 py-10 lg:px-10">
        <div className="mx-auto max-w-3xl">
          <span className="flex size-10 items-center justify-center rounded-md bg-muted/50">
            <UserRound className="size-5 text-violet-500" />
          </span>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight">
            {profile.content[locale].name || profile.name}
          </h1>
          <Tabs
            className="mt-5 gap-5"
            onValueChange={(value) => setLocale(value as ContentLocale)}
            value={locale}
          >
            <TabsList variant="line">
              <TabsTrigger value="en">
                English {profile.primaryLocale === "en" && "(Primary)"}
              </TabsTrigger>
              <TabsTrigger value="fr">
                French {profile.primaryLocale === "fr" && "(Primary)"}
              </TabsTrigger>
            </TabsList>
            {(["en", "fr"] as const).map((contentLocale) => (
              <TabsContent key={contentLocale} value={contentLocale}>
                <p className="text-sm text-muted-foreground">
                  {profile.identity.fullName}
                  {profile.content[contentLocale].headline &&
                    ` · ${profile.content[contentLocale].headline}`}
                </p>
                <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="size-3.5" />
                    {profile.identity.physicalAddress || "No address"}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="size-3.5" />
                    {profile.identity.email}
                  </span>
                  {profile.identity.phoneNumber && (
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="size-3.5" />
                      {profile.identity.phoneNumber}
                    </span>
                  )}
                </div>
                {profile.identity.links.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                    {profile.identity.links.map((link) => (
                      <a
                        className="underline underline-offset-2"
                        href={link.url}
                        key={link.id}
                        rel="noreferrer"
                        target="_blank"
                      >
                        {link.label}
                      </a>
                    ))}
                  </div>
                )}
                <section className="mt-10">
                  <h2 className="text-sm font-medium text-muted-foreground">
                    {contentLocale === "en" ? "Professional summary" : "Résumé professionnel"}
                  </h2>
                  <p className="mt-2 whitespace-pre-wrap text-[15px] leading-7">
                    {profile.content[contentLocale].summary ||
                      (contentLocale === "en"
                        ? "No English summary yet. Edit this profile to add one."
                        : "Aucun résumé en français. Modifiez ce profil pour en ajouter un.")}
                  </p>
                </section>
              </TabsContent>
            ))}
          </Tabs>
          <section className="mt-10">
            <div className="mb-3 flex items-end justify-between">
              <div>
                <h2 className="text-sm font-medium text-muted-foreground">Experience</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Roles included in this focused resume.
                </p>
              </div>
              <ExperienceDialog profile={profile} />
            </div>
            {profile.experience.length === 0 ? (
              <div className="rounded-md bg-muted/20 px-4 py-8 text-center text-xs text-muted-foreground">
                No experience entries yet.
              </div>
            ) : (
              <div className="space-y-1">
                {profile.experience.map((experience) => (
                  <ExperienceRow
                    experience={experience}
                    key={experience.id}
                    locale={locale}
                    profile={profile}
                  />
                ))}
              </div>
            )}
          </section>
          <section className="mt-10">
            <div className="mb-4 flex items-end justify-between">
              <div>
                <h2 className="text-sm font-medium text-muted-foreground">Resume sections</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Education, skills, certifications, projects, and additional achievements.
                </p>
              </div>
              <ProfileItemDialog
                availableItems={profile.availableItems}
                primaryLocale={profile.primaryLocale}
                profileId={profile.id}
              />
            </div>
            {profile.items.length === 0 ? (
              <div className="rounded-md bg-muted/20 px-4 py-8 text-center text-xs text-muted-foreground">
                No additional sections yet.
              </div>
            ) : (
              <div className="space-y-8">
                {PROFILE_SECTION_ORDER.filter((kind) =>
                  profile.items.some((item) => item.kind === kind),
                ).map((kind) => (
                  <div key={kind}>
                    <h3 className="mb-2 text-sm font-semibold">
                      {PROFILE_SECTION_CONFIG[kind].label}
                    </h3>
                    <div className="space-y-1">
                      {profile.items
                        .filter((item) => item.kind === kind)
                        .map((item) => (
                          <ProfileItemRow
                            item={item}
                            key={item.id}
                            locale={locale}
                            profile={profile}
                          />
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
          {error && <p className="mt-6 text-xs text-destructive">{error}</p>}
        </div>
      </main>
    </div>
  );
}

function ResumeExportDialog({
  onDownload,
  pending,
  profile,
}: {
  onDownload: (
    locale: ContentLocale,
    selection: {
      includedExperienceIds: string[];
      includedItemIds: string[];
      includedSections: ResumeSectionKey[];
    },
  ) => Promise<void>;
  pending: boolean;
  profile: Profile;
}) {
  const [open, setOpen] = useState(false);
  const [locale, setLocale] = useState<ContentLocale>(profile.primaryLocale);
  const defaultSections: ResumeSectionKey[] = [
    "summary",
    "experience",
    ...PROFILE_SECTION_ORDER.filter((kind) => profile.items.some((item) => item.kind === kind)),
  ];
  const [sections, setSections] = useState<ResumeSectionKey[]>(defaultSections);
  const [experienceIds, setExperienceIds] = useState(profile.experience.map((item) => item.id));
  const [itemIds, setItemIds] = useState(profile.items.map((item) => item.id));

  function toggle<T extends string>(values: T[], value: T, checked: boolean) {
    return checked ? [...new Set([...values, value])] : values.filter((item) => item !== value);
  }

  return (
    <Dialog
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setLocale(profile.primaryLocale);
          setSections(defaultSections);
          setExperienceIds(profile.experience.map((item) => item.id));
          setItemIds(profile.items.map((item) => item.id));
        }
      }}
      open={open}
    >
      <DialogTrigger asChild>
        <Button disabled={pending} size="xs" variant="ghost">
          <Download />
          {pending ? "Rendering…" : "Resume PDF"}
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[calc(100vh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[680px]">
        <DialogHeader className="shrink-0 border-b px-6 py-4 text-left">
          <DialogTitle>Generate resume</DialogTitle>
          <DialogDescription>
            Choose the language, sections, and entries to include in this version.
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
          <div>
            <p className="mb-2 text-sm font-medium">Language</p>
            <Tabs onValueChange={(value) => setLocale(value as ContentLocale)} value={locale}>
              <TabsList variant="line">
                <TabsTrigger value="en">English</TabsTrigger>
                <TabsTrigger value="fr">French</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium">Sections</p>
            <div className="overflow-hidden rounded-md border">
              <ResumeSectionChoice
                checked={sections.includes("summary")}
                label="Summary"
                onCheckedChange={(checked) =>
                  setSections((current) => toggle(current, "summary", checked))
                }
              />
              <ResumeSectionChoice
                checked={sections.includes("experience")}
                label={`Experience (${experienceIds.length}/${profile.experience.length})`}
                onCheckedChange={(checked) =>
                  setSections((current) => toggle(current, "experience", checked))
                }
              >
                {profile.experience.map((experience) => (
                  <EntryChoice
                    checked={experienceIds.includes(experience.id)}
                    key={experience.id}
                    label={`${experience[locale].title || experience.en.title} - ${experience.organization}`}
                    onCheckedChange={(checked) =>
                      setExperienceIds((current) => toggle(current, experience.id, checked))
                    }
                  />
                ))}
              </ResumeSectionChoice>
              {PROFILE_SECTION_ORDER.filter((kind) =>
                profile.items.some((item) => item.kind === kind),
              ).map((kind) => {
                const entries = profile.items.filter((item) => item.kind === kind);
                return (
                  <ResumeSectionChoice
                    checked={sections.includes(kind)}
                    key={kind}
                    label={`${PROFILE_SECTION_CONFIG[kind].label} (${entries.filter((item) => itemIds.includes(item.id)).length}/${entries.length})`}
                    onCheckedChange={(checked) =>
                      setSections((current) => toggle(current, kind, checked))
                    }
                  >
                    {entries.map((item) => (
                      <EntryChoice
                        checked={itemIds.includes(item.id)}
                        key={item.id}
                        label={item[locale].title || item.en.title || item.fr.title}
                        onCheckedChange={(checked) =>
                          setItemIds((current) => toggle(current, item.id, checked))
                        }
                      />
                    ))}
                  </ResumeSectionChoice>
                );
              })}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 justify-end gap-2 border-t bg-background px-6 py-3">
          <Button onClick={() => setOpen(false)} size="sm" type="button" variant="ghost">
            Cancel
          </Button>
          <Button
            disabled={pending || sections.length === 0}
            onClick={() =>
              void onDownload(locale, {
                includedExperienceIds: experienceIds,
                includedItemIds: itemIds,
                includedSections: sections,
              }).then(() => setOpen(false))
            }
            size="sm"
            type="button"
          >
            <Download />
            {pending ? "Generating…" : "Generate PDF"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ResumeSectionChoice({
  checked,
  children,
  label,
  onCheckedChange,
}: {
  checked: boolean;
  children?: ReactNode;
  label: string;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="border-b last:border-b-0">
      <label className="flex items-center gap-3 px-4 py-3 text-sm font-medium">
        <Checkbox checked={checked} onCheckedChange={(value) => onCheckedChange(Boolean(value))} />
        {label}
      </label>
      {checked && children && <div className="border-t bg-muted/15 px-4 py-2">{children}</div>}
    </div>
  );
}

function EntryChoice({
  checked,
  label,
  onCheckedChange,
}: {
  checked: boolean;
  label: string;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 py-1.5 text-xs text-muted-foreground">
      <Checkbox checked={checked} onCheckedChange={(value) => onCheckedChange(Boolean(value))} />
      <span className="truncate">{label}</span>
    </label>
  );
}

function ProfileItemRow({
  item,
  locale,
  profile,
}: {
  item: Profile["items"][number];
  locale: ContentLocale;
  profile: Profile;
}) {
  const remove = useServerFn(removeProfileItem);
  const queryClient = useQueryClient();
  const router = useRouter();
  const mutation = useMutation({ mutationFn: remove });
  const content = item[locale];
  const meta = [
    item.organization,
    content.subtitle,
    item.proficiency,
    item.score && `${item.kind === "education" ? "Grade" : "Score"}: ${item.score}`,
    item.startDate && formatItemPeriod(item, locale),
  ].filter(Boolean);
  async function destroy() {
    await mutation.mutateAsync({ data: { itemId: item.id, profileId: profile.id } });
    await queryClient.invalidateQueries({ queryKey: [...workspaceQueryKeys.profile, profile.id] });
    await router.invalidate();
  }
  return (
    <div className="group flex items-start gap-3 rounded-md px-2 py-3 hover:bg-sidebar/50">
      <span className="mt-1 size-2 rounded-full bg-muted-foreground/50" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{content.title || item.en.title || item.fr.title}</p>
        {meta.length > 0 && <p className="text-xs text-muted-foreground">{meta.join(" · ")}</p>}
        {content.description && (
          <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-muted-foreground">
            {content.description}
          </p>
        )}
        {item.url && (
          <a
            className="mt-1 block truncate text-xs underline underline-offset-2"
            href={item.url}
            rel="noreferrer"
            target="_blank"
          >
            {item.url}
          </a>
        )}
      </div>
      <Button
        aria-label="Remove from this profile"
        className="size-7 opacity-0 group-hover:opacity-100"
        onClick={() => void destroy()}
        size="icon"
        title="Remove from this profile"
        variant="ghost"
      >
        <Trash2 className="size-3.5" />
      </Button>
    </div>
  );
}

function formatItemPeriod(
  item: { current: boolean; endDate: string; startDate: string },
  locale: ContentLocale,
) {
  const format = (value: string) =>
    new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC", year: "numeric" }).format(
      new Date(`${value.slice(0, 7)}-01T00:00:00Z`),
    );
  const end = item.current
    ? locale === "en"
      ? "Present"
      : "Aujourd’hui"
    : item.endDate
      ? format(item.endDate)
      : "";
  return [format(item.startDate), end].filter(Boolean).join(" – ");
}

function ExperienceRow({
  profile,
  experience,
  locale,
}: {
  profile: Profile;
  experience: Profile["experience"][number];
  locale: ContentLocale;
}) {
  const remove = useServerFn(removeProfileExperience);
  const queryClient = useQueryClient();
  const router = useRouter();
  const mutation = useMutation({ mutationFn: remove });
  async function destroy() {
    await mutation.mutateAsync({ data: { profileId: profile.id, experienceId: experience.id } });
    await queryClient.invalidateQueries({ queryKey: [...workspaceQueryKeys.profile, profile.id] });
    await router.invalidate();
  }
  const content = experience[locale];
  return (
    <div className="group flex items-start gap-3 rounded-md px-2 py-3 hover:bg-sidebar/50">
      <span className="flex size-8 items-center justify-center rounded bg-muted/50">
        <BriefcaseBusiness className="size-4 text-muted-foreground" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">
          {content.title ||
            (locale === "en" ? "English translation missing" : "Traduction manquante")}
        </p>
        <p className="text-xs text-muted-foreground">
          {[
            experience.organization,
            experience.employmentType,
            experience.location,
            experience.locationType,
            formatExperiencePeriod(experience, locale),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
          {content.summary}
        </p>
      </div>
      <Button
        aria-label="Remove from this profile"
        className="size-7 opacity-0 group-hover:opacity-100"
        onClick={destroy}
        size="icon"
        title="Remove from this profile"
        variant="ghost"
      >
        <Trash2 className="size-3.5" />
      </Button>
    </div>
  );
}

function ExperienceDialog({ profile }: { profile: Profile }) {
  const [open, setOpen] = useState(false);
  const reuse = useServerFn(reuseProfileExperience);
  const queryClient = useQueryClient();
  const router = useRouter();
  const mutation = useMutation({ mutationFn: reuse });
  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger asChild>
        <Button size="xs" variant="ghost">
          <Plus />
          Choose experience
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[calc(100vh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[700px]">
        <DialogHeader className="shrink-0 border-b px-6 py-4 text-left">
          <DialogTitle>Choose experience</DialogTitle>
          <DialogDescription>
            Select an existing role from your Career library. Experiences cannot be created from a
            profile.
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          {profile.availableExperience.length > 0 ? (
            <div className="overflow-hidden rounded-md border bg-container">
              {profile.availableExperience.map((experience) => (
                <div
                  className="flex items-center justify-between gap-4 border-b px-4 py-3 last:border-b-0"
                  key={experience.id}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {(profile.primaryLocale === "en" ? experience.enTitle : experience.frTitle) ||
                        experience.enTitle ||
                        experience.frTitle}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {[experience.organization, experience.period].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <Button
                    disabled={mutation.isPending}
                    onClick={async () => {
                      await mutation.mutateAsync({
                        data: { experienceId: experience.id, profileId: profile.id },
                      });
                      await queryClient.invalidateQueries({
                        queryKey: [...workspaceQueryKeys.profile, profile.id],
                      });
                      await router.invalidate();
                      setOpen(false);
                    }}
                    size="xs"
                    type="button"
                    variant="outline"
                  >
                    Add
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-md border border-dashed px-5 py-10 text-center">
              <p className="text-sm font-medium">No available experiences</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Create a role once in your Career library, then return here to select it.
              </p>
            </div>
          )}
          <Button asChild className="mt-4" size="sm" variant="outline">
            <Link to="/career">
              <LibraryBig />
              Manage Career library
            </Link>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function formatExperiencePeriod(
  experience: { current: boolean; endDate: string; startDate: string },
  locale: ContentLocale,
) {
  const formatter = new Intl.DateTimeFormat(locale, { month: "short", year: "numeric" });
  const date = (value: string) => (value ? formatter.format(new Date(`${value}T12:00:00`)) : "—");
  return `${date(experience.startDate)} — ${
    experience.current ? (locale === "en" ? "Present" : "Aujourd’hui") : date(experience.endDate)
  }`;
}
