import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Pencil, Plus } from "lucide-react";
import { type ReactNode, useState } from "react";

import type { ContentLocale } from "~/core/api/contracts";
import { Button } from "~/core/components/ui/button";
import { Checkbox } from "~/core/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/core/components/ui/dialog";
import { Input } from "~/core/components/ui/input";
import { Switch } from "~/core/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/core/components/ui/tabs";
import { queryKeys } from "~/core/integrations/tanstack-query-provider";
import type { ProfileItemKind } from "~/features/career/career.contracts";
import {
  createCareerExperience,
  createCareerItem,
  type getCareerLibrary,
  updateCareerExperience,
  updateCareerItem,
} from "~/features/career/career.functions";
import {
  PROFILE_SECTION_CONFIG,
  PROFILE_SECTION_ORDER,
} from "~/features/profile/model/profile-sections";

type CareerLibraryData = Awaited<ReturnType<typeof getCareerLibrary>>;
type CareerExperience = CareerLibraryData["experiences"][number];
type CareerItem = CareerLibraryData["items"][number];

export function CareerExperienceDialog({ experience }: { experience?: CareerExperience }) {
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState<ContentLocale>("en");
  const [error, setError] = useState("");
  const create = useServerFn(createCareerExperience);
  const update = useServerFn(updateCareerExperience);
  const queryClient = useQueryClient();
  const createMutation = useMutation({ mutationFn: create });
  const updateMutation = useMutation({ mutationFn: update });
  const form = useForm({
    defaultValues: {
      current: experience?.current ?? false,
      employmentType: experience?.employmentType ?? "",
      endDate: experience?.endDate ?? "",
      enSummary: experience?.en.summary ?? "",
      enTitle: experience?.en.title ?? "",
      frSummary: experience?.fr.summary ?? "",
      frTitle: experience?.fr.title ?? "",
      location: experience?.location ?? "",
      locationType: experience?.locationType ?? "",
      organization: experience?.organization ?? "",
      skills: experience?.skills.join(", ") ?? "",
      startDate: experience?.startDate ?? "",
    },
    onSubmit: async ({ value }) => {
      setError("");
      try {
        const data = {
          ...value,
          endDate: value.current || !value.endDate ? null : value.endDate,
        };
        if (experience)
          await updateMutation.mutateAsync({ data: { id: experience.id, value: data } });
        else await createMutation.mutateAsync({ data });
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: queryKeys.career }),
          queryClient.invalidateQueries({ queryKey: queryKeys.profile }),
        ]);
        form.reset();
        setOpen(false);
      } catch {
        setError("Could not save this experience. Check the required fields.");
      }
    },
  });

  return (
    <Dialog
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setLanguage("en");
      }}
      open={open}
    >
      {experience ? (
        <DialogTrigger
          render={
            <Button aria-label="Edit experience" className="size-8" size="icon" variant="ghost" />
          }
        >
          <Pencil />
        </DialogTrigger>
      ) : (
        <DialogTrigger render={<Button size="sm" />}>
          <Plus />
          Add experience
        </DialogTrigger>
      )}
      <DialogContent className="flex max-h-[calc(100vh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[750px]">
        <DialogHeader className="shrink-0 border-b px-6 py-4 text-left">
          <DialogTitle>{experience ? "Edit experience" : "Add experience"}</DialogTitle>
          <DialogDescription>
            {experience
              ? "Changes appear in every profile that uses this role."
              : "Save this role once, then include it in any number of profiles."}
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
        >
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-6">
            <Tabs
              className="gap-4"
              onValueChange={(value) => setLanguage(value as ContentLocale)}
              value={language}
            >
              <TabsList className="w-full justify-start" variant="line">
                <TabsTrigger className="flex-none" value="en">
                  English
                </TabsTrigger>
                <TabsTrigger className="flex-none" value="fr">
                  French
                </TabsTrigger>
              </TabsList>
              <TabsContent className="space-y-5 pt-2" value="en">
                <form.Field name="enTitle">
                  {(field) => (
                    <Field label="Role title *">
                      <Input
                        autoFocus
                        onChange={(event) => field.handleChange(event.target.value)}
                        placeholder="e.g. Software engineer"
                        value={field.state.value}
                      />
                    </Field>
                  )}
                </form.Field>
                <form.Field name="enSummary">
                  {(field) => (
                    <Field label="Highlights">
                      <TextArea
                        onChange={(value) => field.handleChange(value)}
                        placeholder="Describe your impact and responsibilities…"
                        value={field.state.value}
                      />
                    </Field>
                  )}
                </form.Field>
              </TabsContent>
              <TabsContent className="space-y-5 pt-2" value="fr">
                <form.Field name="frTitle">
                  {(field) => (
                    <Field label="Titre du rôle">
                      <Input
                        onChange={(event) => field.handleChange(event.target.value)}
                        placeholder="p. ex. Ingénieur logiciel"
                        value={field.state.value}
                      />
                    </Field>
                  )}
                </form.Field>
                <form.Field name="frSummary">
                  {(field) => (
                    <Field label="Points forts">
                      <TextArea
                        onChange={(value) => field.handleChange(value)}
                        placeholder="Décrivez votre impact et vos responsabilités…"
                        value={field.state.value}
                      />
                    </Field>
                  )}
                </form.Field>
              </TabsContent>
            </Tabs>
            <div className="grid gap-5 sm:grid-cols-2">
              <form.Field name="organization">
                {(field) => (
                  <Field className="sm:col-span-2" label="Organization *">
                    <Input
                      onChange={(event) => field.handleChange(event.target.value)}
                      placeholder="Organization name"
                      value={field.state.value}
                    />
                  </Field>
                )}
              </form.Field>
              <form.Field name="employmentType">
                {(field) => (
                  <Field label="Employment type">
                    <Input
                      onChange={(event) => field.handleChange(event.target.value)}
                      placeholder="e.g. Full-time, contract, internship"
                      value={field.state.value}
                    />
                  </Field>
                )}
              </form.Field>
              <form.Field name="locationType">
                {(field) => (
                  <Field label="Location type">
                    <Input
                      onChange={(event) => field.handleChange(event.target.value)}
                      placeholder="e.g. On-site, hybrid, remote"
                      value={field.state.value}
                    />
                  </Field>
                )}
              </form.Field>
              <form.Field name="location">
                {(field) => (
                  <Field className="sm:col-span-2" label="Location">
                    <Input
                      onChange={(event) => field.handleChange(event.target.value)}
                      placeholder="City, region, country"
                      value={field.state.value}
                    />
                  </Field>
                )}
              </form.Field>
              <form.Field name="skills">
                {(field) => (
                  <Field className="sm:col-span-2" label="Skills">
                    <Input
                      onChange={(event) => field.handleChange(event.target.value)}
                      placeholder="Separate skills with commas"
                      value={field.state.value}
                    />
                  </Field>
                )}
              </form.Field>
              <form.Field name="startDate">
                {(field) => (
                  <Field label="Start date *">
                    <Input
                      onChange={(event) => field.handleChange(event.target.value)}
                      type="date"
                      value={field.state.value}
                    />
                  </Field>
                )}
              </form.Field>
              <form.Field name="endDate">
                {(field) => (
                  <Field label="End date">
                    <Input
                      disabled={form.getFieldValue("current")}
                      onChange={(event) => field.handleChange(event.target.value)}
                      type="date"
                      value={field.state.value}
                    />
                  </Field>
                )}
              </form.Field>
            </div>
            <form.Field name="current">
              {(field) => (
                <label className="flex items-center gap-2 text-sm">
                  <Switch checked={field.state.value} onCheckedChange={field.handleChange} />I
                  currently work here
                </label>
              )}
            </form.Field>
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>
          <DialogFooter
            onCancel={() => setOpen(false)}
            pending={createMutation.isPending || updateMutation.isPending}
            submitLabel={experience ? "Save changes" : "Save experience"}
          />
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function CareerEntryDialog({ item }: { item?: CareerItem }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<ProfileItemKind | null>(item?.kind ?? null);
  return (
    <Dialog
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setKind(item?.kind ?? null);
      }}
      open={open}
    >
      {item ? (
        <DialogTrigger
          render={
            <Button aria-label="Edit career entry" className="size-8" size="icon" variant="ghost" />
          }
        >
          <Pencil />
        </DialogTrigger>
      ) : (
        <DialogTrigger render={<Button size="sm" variant="outline" />}>
          <Plus />
          Add career entry
        </DialogTrigger>
      )}
      <DialogContent className="flex max-h-[calc(100vh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[700px]">
        <DialogHeader className="shrink-0 border-b px-6 py-4 text-left">
          <div className="flex items-center gap-2">
            {kind && !item && (
              <Button onClick={() => setKind(null)} size="icon" type="button" variant="ghost">
                <ArrowLeft />
              </Button>
            )}
            <DialogTitle>
              {item
                ? `Edit ${PROFILE_SECTION_CONFIG[item.kind].label.toLowerCase()}`
                : kind
                  ? `Add ${PROFILE_SECTION_CONFIG[kind].label.toLowerCase()}`
                  : "Add career data"}
            </DialogTitle>
          </div>
          <DialogDescription>
            {item
              ? "Changes appear in every profile that uses this entry."
              : "This entry will be available to every profile you create."}
          </DialogDescription>
        </DialogHeader>
        {kind ? (
          <CareerItemForm
            item={item}
            kind={kind}
            onSaved={() => {
              setOpen(false);
              setKind(item?.kind ?? null);
            }}
          />
        ) : (
          <CareerKindPicker onSelect={setKind} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function CareerKindPicker({ onSelect }: { onSelect: (kind: ProfileItemKind) => void }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
      {(["Core", "Recommended", "Additional"] as const).map((category) => (
        <section className="mb-6" key={category}>
          <h3 className="mb-2 text-sm font-semibold">{category}</h3>
          <div className="overflow-hidden rounded-md border bg-container">
            {PROFILE_SECTION_ORDER.filter(
              (kind) => PROFILE_SECTION_CONFIG[kind].category === category,
            ).map((kind) => (
              <button
                className="flex w-full items-center border-b px-4 py-3 text-left text-sm last:border-b-0 hover:bg-accent/50"
                key={kind}
                onClick={() => onSelect(kind)}
                type="button"
              >
                {PROFILE_SECTION_CONFIG[kind].label}
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function CareerItemForm({
  item,
  kind,
  onSaved,
}: {
  item?: CareerItem;
  kind: ProfileItemKind;
  onSaved: () => void;
}) {
  const config = PROFILE_SECTION_CONFIG[kind];
  const [language, setLanguage] = useState<ContentLocale>("en");
  const [error, setError] = useState("");
  const create = useServerFn(createCareerItem);
  const update = useServerFn(updateCareerItem);
  const queryClient = useQueryClient();
  const createMutation = useMutation({ mutationFn: create });
  const updateMutation = useMutation({ mutationFn: update });
  const form = useForm({
    defaultValues: {
      associatedWith: item?.associatedWith ?? "",
      cause: item?.cause ?? "",
      contributors: item?.contributors.join(", ") ?? "",
      credentialId: item?.credentialId ?? "",
      current: item?.current ?? false,
      enDescription: item?.en.description ?? "",
      enDetails: item?.en.details ?? "",
      endDate: item?.endDate ?? "",
      enSubtitle: item?.en.subtitle ?? "",
      enTitle: item?.en.title ?? "",
      frDescription: item?.fr.description ?? "",
      frDetails: item?.fr.details ?? "",
      frSubtitle: item?.fr.subtitle ?? "",
      frTitle: item?.fr.title ?? "",
      mediaUrls: item?.mediaUrls.join("\n") ?? "",
      organization: item?.organization ?? "",
      proficiency: item?.proficiency ?? "",
      score: item?.score ?? "",
      skills: item?.skills.join(", ") ?? "",
      startDate: item?.startDate ?? "",
      url: item?.url ?? "",
    },
    onSubmit: async ({ value }) => {
      setError("");
      try {
        const data = {
          ...value,
          endDate: value.current || !value.endDate ? null : value.endDate,
          kind,
          startDate: value.startDate || null,
        };
        if (item) await updateMutation.mutateAsync({ data: { id: item.id, value: data } });
        else await createMutation.mutateAsync({ data });
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: queryKeys.career }),
          queryClient.invalidateQueries({ queryKey: queryKeys.profile }),
        ]);
        onSaved();
      } catch {
        setError("Could not save this career entry. Check the required fields and URL.");
      }
    },
  });

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
        {config.organizationLabel && (
          <form.Field name="organization">
            {(field) => (
              <Field label={config.organizationLabel ?? "Organization"}>
                <Input
                  onChange={(event) => field.handleChange(event.target.value)}
                  value={field.state.value}
                />
              </Field>
            )}
          </form.Field>
        )}
        <Tabs onValueChange={(value) => setLanguage(value as ContentLocale)} value={language}>
          <TabsList className="w-full justify-start" variant="line">
            <TabsTrigger className="flex-none" value="en">
              English
            </TabsTrigger>
            <TabsTrigger className="flex-none" value="fr">
              French
            </TabsTrigger>
          </TabsList>
          {(["en", "fr"] as const).map((locale) => (
            <TabsContent className="space-y-4 pt-4" key={locale} value={locale}>
              <form.Field name={`${locale}Title`}>
                {(field) => (
                  <Field label={`${config.titleLabel}${locale === "en" ? " *" : ""}`}>
                    <Input
                      autoFocus={locale === "en"}
                      onChange={(event) => field.handleChange(event.target.value)}
                      value={field.state.value}
                    />
                  </Field>
                )}
              </form.Field>
              {config.subtitleLabel && (
                <form.Field name={`${locale}Subtitle`}>
                  {(field) => (
                    <Field label={config.subtitleLabel ?? "Details"}>
                      <Input
                        onChange={(event) => field.handleChange(event.target.value)}
                        value={field.state.value}
                      />
                    </Field>
                  )}
                </form.Field>
              )}
              {config.detailsLabel && (
                <form.Field name={`${locale}Details`}>
                  {(field) => (
                    <Field label={config.detailsLabel ?? "Details"}>
                      <TextArea
                        compact
                        onChange={(value) => field.handleChange(value)}
                        value={field.state.value}
                      />
                    </Field>
                  )}
                </form.Field>
              )}
              <form.Field name={`${locale}Description`}>
                {(field) => (
                  <Field label="Description">
                    <TextArea
                      onChange={(value) => field.handleChange(value)}
                      value={field.state.value}
                    />
                  </Field>
                )}
              </form.Field>
            </TabsContent>
          ))}
        </Tabs>
        {config.proficiency && (
          <form.Field name="proficiency">
            {(field) => (
              <Field label="Proficiency">
                <Input
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder="e.g. Native, professional working proficiency"
                  value={field.state.value}
                />
              </Field>
            )}
          </form.Field>
        )}
        {config.cause && (
          <form.Field name="cause">
            {(field) => (
              <Field label="Cause">
                <Input
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder="e.g. Education, civil rights, health"
                  value={field.state.value}
                />
              </Field>
            )}
          </form.Field>
        )}
        {config.contributors && (
          <form.Field name="contributors">
            {(field) => (
              <Field label="Authors or contributors">
                <Input
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder="Separate names with commas"
                  value={field.state.value}
                />
              </Field>
            )}
          </form.Field>
        )}
        {config.skills && (
          <form.Field name="skills">
            {(field) => (
              <Field label="Skills">
                <Input
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder="Separate skills with commas"
                  value={field.state.value}
                />
              </Field>
            )}
          </form.Field>
        )}
        {config.score && (
          <form.Field name="score">
            {(field) => (
              <Field label={config.scoreLabel ?? "Score"}>
                <Input
                  onChange={(event) => field.handleChange(event.target.value)}
                  value={field.state.value}
                />
              </Field>
            )}
          </form.Field>
        )}
        {config.associatedWith && (
          <form.Field name="associatedWith">
            {(field) => (
              <Field label="Associated with">
                <Input
                  onChange={(event) => field.handleChange(event.target.value)}
                  value={field.state.value}
                />
              </Field>
            )}
          </form.Field>
        )}
        {config.credential && (
          <form.Field name="credentialId">
            {(field) => (
              <Field label={kind === "course" ? "Course number" : "Credential ID or patent number"}>
                <Input
                  onChange={(event) => field.handleChange(event.target.value)}
                  value={field.state.value}
                />
              </Field>
            )}
          </form.Field>
        )}
        {config.dates && (
          <div className="grid gap-4 sm:grid-cols-2">
            <form.Field name="startDate">
              {(field) => (
                <Field label="Start or issue date">
                  <Input
                    onChange={(event) => field.handleChange(event.target.value)}
                    type="date"
                    value={field.state.value}
                  />
                </Field>
              )}
            </form.Field>
            <form.Field name="endDate">
              {(field) => (
                <Field label="End or expiration date">
                  <Input
                    disabled={form.getFieldValue("current")}
                    onChange={(event) => field.handleChange(event.target.value)}
                    type="date"
                    value={field.state.value}
                  />
                </Field>
              )}
            </form.Field>
            <form.Field name="current">
              {(field) => (
                <label className="flex items-center gap-2 text-sm sm:col-span-2">
                  <Checkbox
                    checked={field.state.value}
                    onCheckedChange={(checked) => field.handleChange(Boolean(checked))}
                  />
                  This is current or does not expire
                </label>
              )}
            </form.Field>
          </div>
        )}
        {config.url && (
          <form.Field name="url">
            {(field) => (
              <Field label="URL">
                <Input
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder="https://..."
                  type="url"
                  value={field.state.value}
                />
              </Field>
            )}
          </form.Field>
        )}
        {config.media && (
          <form.Field name="mediaUrls">
            {(field) => (
              <Field label="Media links">
                <TextArea
                  compact
                  onChange={(value) => field.handleChange(value)}
                  placeholder="One image, document, site, or presentation URL per line"
                  value={field.state.value}
                />
              </Field>
            )}
          </form.Field>
        )}
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>
      <DialogFooter
        onCancel={onSaved}
        pending={createMutation.isPending || updateMutation.isPending}
        submitLabel={item ? "Save changes" : "Save entry"}
      />
    </form>
  );
}

function DialogFooter({
  onCancel,
  pending,
  submitLabel,
}: {
  onCancel: () => void;
  pending: boolean;
  submitLabel: string;
}) {
  return (
    <div className="flex shrink-0 justify-end gap-2 border-t bg-container px-6 py-3">
      <Button onClick={onCancel} size="sm" type="button" variant="ghost">
        Cancel
      </Button>
      <Button disabled={pending} size="sm" type="submit">
        {pending ? "Saving…" : submitLabel}
      </Button>
    </div>
  );
}

function Field({
  children,
  className,
  label,
}: {
  children: ReactNode;
  className?: string;
  label: string;
}) {
  return (
    <label className={`grid gap-2 ${className ?? ""}`}>
      <span className="text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}

function TextArea({
  compact,
  onChange,
  placeholder,
  value,
}: {
  compact?: boolean;
  onChange: (value: string) => void;
  placeholder?: string;
  value: string;
}) {
  return (
    <textarea
      className={`${compact ? "min-h-20" : "min-h-28"} w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm leading-6 shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50`}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      value={value}
    />
  );
}
