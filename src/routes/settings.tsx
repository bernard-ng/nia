import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Trash2 } from "lucide-react";
import { type ReactNode, useState } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import { Button } from "~/components/ui/button";
import { PageSkeleton, RouteErrorState } from "~/components/ui/data-state";
import { Input } from "~/components/ui/input";
import {
  deleteAccountLink,
  getAccountLinks,
  getAccountSettings,
  saveAccountLink,
  updateAccountSettings,
} from "~/features/workspace/server/workspace.functions";

export const Route = createFileRoute("/settings")({
  ssr: true,
  loader: async () => {
    const [account, links] = await Promise.all([getAccountSettings(), getAccountLinks()]);
    return { account, links };
  },
  pendingComponent: () => <PageSkeleton />,
  errorComponent: ({ error, reset }) => <RouteErrorState error={error} reset={reset} />,
  head: () => ({ meta: [{ title: "Profile settings · Nia" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const initial = Route.useLoaderData();
  const saveSettings = useServerFn(updateAccountSettings);
  const router = useRouter();
  const [message, setMessage] = useState("");
  const mutation = useMutation({ mutationFn: saveSettings });
  const form = useForm({
    defaultValues: initial.account,
    onSubmit: async ({ value }) => {
      setMessage("");
      try {
        const saved = await mutation.mutateAsync({ data: value });
        form.reset(saved);
        await router.invalidate();
        setMessage("Profile details saved.");
      } catch {
        setMessage("Could not save these profile details. Check the email and try again.");
      }
    },
  });
  const initials = initial.account.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <SettingsShell title="Profile">
      <SettingsSection>
        <form
          className="overflow-hidden rounded-lg border bg-container divide-y divide-border/60"
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
        >
          <SettingsRow
            description="Used across your account"
            title="Profile picture"
            trailing={
              <Avatar className="size-9">
                <AvatarImage alt={initial.account.name} src={initial.account.image ?? undefined} />
                <AvatarFallback>{initials || "NI"}</AvatarFallback>
              </Avatar>
            }
          />
          <form.Field name="email">
            {(field) => (
              <SettingsRow
                description="Your account email and default resume contact"
                title="Email"
                trailing={
                  <Input
                    aria-label="Email address"
                    autoComplete="email"
                    className="h-8 w-full sm:w-72"
                    onChange={(event) => field.handleChange(event.target.value)}
                    type="email"
                    value={field.state.value}
                  />
                }
              />
            )}
          </form.Field>
          <form.Field name="name">
            {(field) => (
              <SettingsRow
                description="Used as the default name on every profile and resume"
                title="Full name"
                trailing={
                  <Input
                    aria-label="Full name"
                    autoComplete="name"
                    className="h-8 w-full sm:w-72"
                    onChange={(event) => field.handleChange(event.target.value)}
                    value={field.state.value}
                  />
                }
              />
            )}
          </form.Field>
          <form.Field name="phoneNumber">
            {(field) => (
              <SettingsRow
                description="Shown only when included in a generated resume"
                title="Phone number"
                trailing={
                  <Input
                    aria-label="Phone number"
                    autoComplete="tel"
                    className="h-8 w-full sm:w-72"
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder="e.g. +243 000 000 000"
                    type="tel"
                    value={field.state.value}
                  />
                }
              />
            )}
          </form.Field>
          <form.Field name="physicalAddress">
            {(field) => (
              <SettingsRow
                description="Your account-wide city, region, and country"
                title="Physical address"
                trailing={
                  <Input
                    aria-label="Physical address"
                    autoComplete="street-address"
                    className="h-8 w-full sm:w-72"
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder="City, region, country"
                    value={field.state.value}
                  />
                }
              />
            )}
          </form.Field>
          <div className="flex min-h-14 items-center justify-between gap-4 bg-container px-4 py-3">
            <StatusMessage message={message} />
            <form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting] as const}>
              {([canSubmit, submitting]) => (
                <Button disabled={!canSubmit || submitting} size="sm" type="submit">
                  {submitting ? "Saving…" : "Save changes"}
                </Button>
              )}
            </form.Subscribe>
          </div>
        </form>
      </SettingsSection>

      <AccountLinksSettings initialLinks={initial.links} />
    </SettingsShell>
  );
}

function SettingsShell({ children, title }: { children: ReactNode; title: string }) {
  return (
    <div className="h-full w-full overflow-y-auto">
      <div className="mx-auto max-w-2xl px-6 py-10 pb-20">
        <h1 className="text-2xl font-medium">{title}</h1>
        <div className="mt-10 flex flex-col gap-10">{children}</div>
      </div>
    </div>
  );
}

function SettingsSection({
  children,
  description,
  title,
}: {
  children: ReactNode;
  description?: ReactNode;
  title?: string;
}) {
  return (
    <section>
      {title && (
        <div className="mb-3">
          <h2 className="text-base font-medium">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

function SettingsRow({
  description,
  title,
  trailing,
}: {
  description?: ReactNode;
  title: ReactNode;
  trailing: ReactNode;
}) {
  return (
    <div className="flex min-h-14 w-full flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium">{title}</div>
        {description && <div className="mt-0.5 text-xs text-muted-foreground">{description}</div>}
      </div>
      <div className="flex w-full shrink-0 items-center gap-2 text-sm text-muted-foreground sm:w-auto">
        {trailing}
      </div>
    </div>
  );
}

function StatusMessage({ message }: { message: string }) {
  return (
    <p
      aria-live="polite"
      className={
        message.startsWith("Could not") || message.startsWith("Enter")
          ? "text-xs text-destructive"
          : "text-xs text-muted-foreground"
      }
    >
      {message}
    </p>
  );
}

type AccountLink = Awaited<ReturnType<typeof getAccountLinks>>[number];

function AccountLinksSettings({ initialLinks }: { initialLinks: AccountLink[] }) {
  const saveLink = useServerFn(saveAccountLink);
  const removeLink = useServerFn(deleteAccountLink);
  const [links, setLinks] = useState(initialLinks);
  const [draft, setDraft] = useState({ label: "", url: "" });
  const [message, setMessage] = useState("");

  async function save(link: { id?: string; label: string; url: string }) {
    setMessage("");
    try {
      const saved = await saveLink({ data: link });
      setLinks((current) =>
        link.id
          ? current.map((item) => (item.id === saved.id ? saved : item))
          : [...current, saved],
      );
      if (!link.id) setDraft({ label: "", url: "" });
      setMessage("Links saved.");
    } catch {
      setMessage("Enter a label and a complete URL, including https://.");
    }
  }

  async function remove(id: string) {
    await removeLink({ data: { id } });
    setLinks((current) => current.filter((link) => link.id !== id));
    setMessage("Link removed from your account and profile headers.");
  }

  return (
    <SettingsSection
      description="Add LinkedIn, GitHub, Google Scholar, portfolios, or other public links."
      title="Associated links"
    >
      <div className="overflow-hidden rounded-lg border bg-container divide-y divide-border/60">
        {links.map((link) => (
          <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center" key={link.id}>
            <Input
              aria-label="Link label"
              className="h-8 sm:w-36"
              onChange={(event) =>
                setLinks((current) =>
                  current.map((item) =>
                    item.id === link.id ? { ...item, label: event.target.value } : item,
                  ),
                )
              }
              placeholder="LinkedIn"
              value={link.label}
            />
            <Input
              aria-label="Link URL"
              className="h-8 min-w-0 flex-1"
              onChange={(event) =>
                setLinks((current) =>
                  current.map((item) =>
                    item.id === link.id ? { ...item, url: event.target.value } : item,
                  ),
                )
              }
              placeholder="https://linkedin.com/in/..."
              type="url"
              value={link.url}
            />
            <div className="flex shrink-0 gap-1">
              <Button onClick={() => void save(link)} size="sm" type="button" variant="outline">
                Save
              </Button>
              <Button
                aria-label={`Delete ${link.label}`}
                onClick={() => void remove(link.id)}
                size="icon"
                type="button"
                variant="ghost"
              >
                <Trash2 />
              </Button>
            </div>
          </div>
        ))}
        <div className="px-4 py-3">
          <p className="mb-2 text-sm font-medium">Add a link</p>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input
              aria-label="New link label"
              className="h-8 sm:w-36"
              onChange={(event) =>
                setDraft((current) => ({ ...current, label: event.target.value }))
              }
              placeholder="LinkedIn"
              value={draft.label}
            />
            <Input
              aria-label="New link URL"
              className="h-8 min-w-0 flex-1"
              onChange={(event) => setDraft((current) => ({ ...current, url: event.target.value }))}
              placeholder="https://linkedin.com/in/..."
              type="url"
              value={draft.url}
            />
            <Button onClick={() => void save(draft)} size="sm" type="button" variant="outline">
              <Plus />
              Add
            </Button>
          </div>
        </div>
        {message && (
          <div className="bg-container px-4 py-3">
            <StatusMessage message={message} />
          </div>
        )}
      </div>
    </SettingsSection>
  );
}
