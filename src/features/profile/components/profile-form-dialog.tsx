import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Pencil, Plus } from "lucide-react";
import { type ReactNode, useState } from "react";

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/core/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/core/components/ui/tabs";
import { workspaceQueryKeys } from "~/core/integrations/tanstack-query/provider";
import type { ContentLocale } from "~/features/workspace/domain/types";
import { getAccountLinks } from "~/features/workspace/server/controllers/account.functions";
import {
  createProfile,
  updateProfile,
} from "~/features/workspace/server/controllers/profile.functions";

type ProfileDraft = {
  id?: string;
  primaryLocale: ContentLocale;
  selectedLinkIds: string[];
  content: Record<ContentLocale, { headline: string; name: string; summary: string }>;
};

export function ProfileFormDialog({
  profile,
  trigger,
}: {
  profile?: ProfileDraft;
  trigger?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [language, setLanguage] = useState<ContentLocale>(profile?.primaryLocale ?? "en");
  const create = useServerFn(createProfile);
  const listAccountLinks = useServerFn(getAccountLinks);
  const update = useServerFn(updateProfile);
  const queryClient = useQueryClient();
  const router = useRouter();
  const navigate = useNavigate();
  const { data: accountLinks = [] } = useQuery({
    queryFn: () => listAccountLinks(),
    queryKey: ["account-links"],
  });
  const initial = {
    enHeadline: profile?.content.en.headline ?? "",
    enName: profile?.content.en.name ?? "",
    enSummary: profile?.content.en.summary ?? "",
    frHeadline: profile?.content.fr.headline ?? "",
    frName: profile?.content.fr.name ?? "",
    frSummary: profile?.content.fr.summary ?? "",
    primaryLocale: profile?.primaryLocale ?? ("en" as const),
    selectedLinkIds: profile?.selectedLinkIds ?? [],
  };
  const mutation = useMutation({
    mutationFn: async (value: typeof initial) =>
      profile?.id
        ? await update({ data: { id: profile.id, ...value } })
        : await create({ data: value }),
  });
  const form = useForm({
    defaultValues: initial,
    onSubmit: async ({ value }) => {
      setError("");
      try {
        const saved = await mutation.mutateAsync(value);
        if (!saved) throw new Error("Profile could not be saved");
        await queryClient.invalidateQueries({ queryKey: workspaceQueryKeys.profile });
        await router.invalidate();
        setOpen(false);
        if (!profile?.id)
          void navigate({ params: { profileId: saved.id }, to: "/profile/$profileId" });
      } catch {
        setError("Could not save this profile. Check the fields and try again.");
      }
    },
  });

  return (
    <Dialog
      onOpenChange={(next) => {
        setOpen(next);
        setError("");
        if (next) {
          form.reset(initial);
          setLanguage(initial.primaryLocale);
        }
      }}
      open={open}
    >
      <DialogTrigger asChild>
        {trigger ?? (
          <Button size="xs">
            {profile?.id ? <Pencil /> : <Plus />}
            {profile?.id ? "Edit profile" : "Add profile"}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="flex max-h-[calc(100vh-2rem)] w-full flex-col gap-0 overflow-hidden p-0 shadow-xl sm:max-w-[750px]">
        <DialogHeader className="shrink-0 border-b px-6 py-4 text-left">
          <DialogTitle>{profile?.id ? "Edit profile" : "Add profile"}</DialogTitle>
          <DialogDescription className="sr-only">
            Create a focused profile for a specific application context.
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
            <form.Subscribe selector={(state) => state.values.primaryLocale}>
              {(primaryLocale) => (
                <Tabs
                  className="gap-4"
                  onValueChange={(value) => setLanguage(value as ContentLocale)}
                  value={language}
                >
                  <TabsList className="w-full justify-start" variant="line">
                    <TabsTrigger className="flex-none" value="en">
                      English {primaryLocale === "en" && "(Primary)"}
                    </TabsTrigger>
                    <TabsTrigger className="flex-none" value="fr">
                      French {primaryLocale === "fr" && "(Primary)"}
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent className="space-y-5 pt-2" value="en">
                    <form.Field name="enName">
                      {(field) => (
                        <label className="grid gap-2">
                          <span className="text-sm font-medium">Profile name *</span>
                          <Input
                            autoFocus={initial.primaryLocale === "en"}
                            className="h-10"
                            onChange={(event) => field.handleChange(event.target.value)}
                            placeholder="e.g. Python backend"
                            value={field.state.value}
                          />
                        </label>
                      )}
                    </form.Field>
                    <form.Field name="enHeadline">
                      {(field) => (
                        <label className="grid gap-2">
                          <span className="text-sm font-medium">Professional headline *</span>
                          <Input
                            className="h-10"
                            onChange={(event) => field.handleChange(event.target.value)}
                            placeholder="e.g. Backend engineer"
                            value={field.state.value}
                          />
                        </label>
                      )}
                    </form.Field>
                    <form.Field name="enSummary">
                      {(field) => (
                        <label className="grid gap-2">
                          <span className="text-sm font-medium">Professional summary</span>
                          <textarea
                            className="min-h-32 w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm leading-6 shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                            onChange={(event) => field.handleChange(event.target.value)}
                            placeholder="Describe your focus, strengths, and goals…"
                            value={field.state.value}
                          />
                        </label>
                      )}
                    </form.Field>
                  </TabsContent>
                  <TabsContent className="space-y-5 pt-2" value="fr">
                    <form.Field name="frName">
                      {(field) => (
                        <label className="grid gap-2">
                          <span className="text-sm font-medium">Nom du profil *</span>
                          <Input
                            autoFocus={initial.primaryLocale === "fr"}
                            className="h-10"
                            onChange={(event) => field.handleChange(event.target.value)}
                            placeholder="p. ex. Backend Python"
                            value={field.state.value}
                          />
                        </label>
                      )}
                    </form.Field>
                    <form.Field name="frHeadline">
                      {(field) => (
                        <label className="grid gap-2">
                          <span className="text-sm font-medium">Titre professionnel *</span>
                          <Input
                            className="h-10"
                            onChange={(event) => field.handleChange(event.target.value)}
                            placeholder="p. ex. Ingénieur backend"
                            value={field.state.value}
                          />
                        </label>
                      )}
                    </form.Field>
                    <form.Field name="frSummary">
                      {(field) => (
                        <label className="grid gap-2">
                          <span className="text-sm font-medium">Résumé professionnel</span>
                          <textarea
                            className="min-h-32 w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm leading-6 shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                            onChange={(event) => field.handleChange(event.target.value)}
                            placeholder="Décrivez votre spécialité, vos forces et vos objectifs…"
                            value={field.state.value}
                          />
                        </label>
                      )}
                    </form.Field>
                  </TabsContent>
                </Tabs>
              )}
            </form.Subscribe>
            <form.Field name="primaryLocale">
              {(field) => (
                <label className="grid max-w-xs gap-2">
                  <span className="text-sm font-medium">Primary language</span>
                  <Select
                    onValueChange={(value) => {
                      const locale = value as ContentLocale;
                      field.handleChange(locale);
                      setLanguage(locale);
                    }}
                    value={field.state.value}
                  >
                    <SelectTrigger className="h-10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">English</SelectItem>
                      <SelectItem value="fr">French</SelectItem>
                    </SelectContent>
                  </Select>
                </label>
              )}
            </form.Field>
            <form.Field name="selectedLinkIds">
              {(field) => (
                <fieldset className="grid gap-3">
                  <legend className="text-sm font-medium">Links in resume header</legend>
                  {accountLinks.length ? (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {accountLinks.map((link) => (
                        <label
                          className="flex min-w-0 items-center gap-2 rounded-md border px-3 py-2"
                          key={link.id}
                        >
                          <Checkbox
                            checked={field.state.value.includes(link.id)}
                            onCheckedChange={(checked) =>
                              field.handleChange(
                                checked
                                  ? [...field.state.value, link.id]
                                  : field.state.value.filter((id) => id !== link.id),
                              )
                            }
                          />
                          <span className="min-w-0">
                            <span className="block truncate text-sm">{link.label}</span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {link.url}
                            </span>
                          </span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Add LinkedIn, GitHub, Google Scholar, or another link in Settings first.
                    </p>
                  )}
                </fieldset>
              )}
            </form.Field>
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>
          <div className="flex shrink-0 justify-end gap-2 border-t bg-background px-6 py-3">
            <Button onClick={() => setOpen(false)} size="sm" type="button" variant="ghost">
              Cancel
            </Button>
            <form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting] as const}>
              {([canSubmit, submitting]) => (
                <Button disabled={!canSubmit || submitting} size="sm" type="submit">
                  {submitting ? "Saving…" : profile?.id ? "Save changes" : "Create profile"}
                </Button>
              )}
            </form.Subscribe>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
