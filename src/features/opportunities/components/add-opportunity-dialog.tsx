import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Building2, CalendarDays, CheckIcon, Languages, MapPin, Plus, Tag } from "lucide-react";
import { type ReactNode, useState } from "react";

import type { ContentLocale } from "~/core/api/contracts";
import { Button } from "~/core/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "~/core/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/core/components/ui/dialog";
import { Input } from "~/core/components/ui/input";
import { Label } from "~/core/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "~/core/components/ui/popover";
import { Switch } from "~/core/components/ui/switch";
import { queryKeys } from "~/core/integrations/tanstack-query-provider";
import { OpportunityStatusIcon } from "~/features/opportunities/components/opportunity-status-icon";
import type {
  OpportunitySummary,
  OpportunityType,
} from "~/features/opportunities/opportunity.contracts";
import {
  createOpportunity,
  updateOpportunity,
} from "~/features/opportunities/opportunity.functions";

const TYPES: Array<{ value: OpportunityType; label: string }> = [
  { label: "Job", value: "job" },
  { label: "University", value: "university" },
  { label: "Scholarship", value: "scholarship" },
  { label: "Fellowship", value: "fellowship" },
  { label: "Grant", value: "grant" },
  { label: "Conference", value: "conference" },
  { label: "Programme", value: "programme" },
];

const INITIAL_FORM = {
  deadline: "2026-09-30",
  description: "",
  location: "Remote",
  organization: "",
  sourceLocale: "en" as ContentLocale,
  title: "",
  type: "job" as OpportunityType,
};

export function AddOpportunityDialog({
  iconOnly = false,
  opportunity,
}: {
  iconOnly?: boolean;
  opportunity?: OpportunitySummary;
}) {
  const [open, setOpen] = useState(false);
  const [createMore, setCreateMore] = useState(false);
  const [error, setError] = useState("");
  const saveOpportunity = useServerFn(createOpportunity);
  const saveExistingOpportunity = useServerFn(updateOpportunity);
  const queryClient = useQueryClient();
  const router = useRouter();
  const mutation = useMutation({
    mutationFn: async ({ data }: Parameters<typeof saveOpportunity>[0]) =>
      opportunity
        ? await saveExistingOpportunity({
            data: { id: opportunity.id, ...data, status: opportunity.status },
          })
        : await saveOpportunity({ data }),
    onSuccess: (created) => {
      queryClient.setQueryData<OpportunitySummary[]>(queryKeys.opportunities, (current = []) => [
        created,
        ...current.filter((item) => item.id !== created.id),
      ]);
    },
  });
  const form = useForm({
    defaultValues: opportunity
      ? {
          deadline: opportunity.deadline,
          description: opportunity.description,
          location: opportunity.location,
          organization: opportunity.organization,
          sourceLocale: opportunity.sourceLocale,
          title: opportunity.title,
          type: opportunity.type,
        }
      : INITIAL_FORM,
    onSubmit: async ({ value }) => {
      if (!value.title.trim() || !value.organization.trim() || !value.description.trim()) {
        setError("Title, organization, and description are required.");
        return;
      }
      setError("");
      try {
        await mutation.mutateAsync({ data: value });
        await queryClient.invalidateQueries({ queryKey: queryKeys.opportunities });
        await router.invalidate();
        form.reset();
        if (!createMore) setOpen(false);
      } catch {
        setError("Could not create the opportunity. Check the fields and try again.");
      }
    },
  });

  return (
    <Dialog
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setError("");
      }}
      open={open}
    >
      <DialogTrigger
        render={
          <Button
            aria-label={iconOnly ? "Add opportunity" : undefined}
            size={iconOnly ? "icon" : "default"}
            variant={opportunity || iconOnly ? "ghost" : "default"}
          />
        }
      >
        {!opportunity && <Plus />}
        {opportunity ? "Edit" : !iconOnly && "Add opportunity"}
      </DialogTrigger>
      <DialogContent className="top-[30%] w-full gap-0 p-0 shadow-xl sm:max-w-[750px]">
        <DialogHeader>
          <DialogTitle className="sr-only">Add opportunity</DialogTitle>
          <DialogDescription className="sr-only">
            Record a new opportunity and its source details.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
        >
          <div className="w-full space-y-3 px-4 pb-5 pt-8">
            <form.Field name="title">
              {(field) => (
                <Input
                  autoFocus
                  className="h-auto w-full border-none px-0 text-2xl font-medium shadow-none outline-none focus-visible:ring-0 md:text-2xl"
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder="Opportunity title"
                  value={field.state.value}
                />
              )}
            </form.Field>
            <form.Field name="description">
              {(field) => (
                <textarea
                  className="min-h-28 w-full resize-none border-none bg-transparent px-0 text-sm leading-6 text-foreground outline-none placeholder:text-muted-foreground"
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder="Add description… Markdown supported"
                  value={field.state.value}
                />
              )}
            </form.Field>

            <div className="flex w-full flex-wrap items-center justify-start gap-1.5">
              <Button size="xs" type="button" variant="secondary">
                <OpportunityStatusIcon status="open" />
                Open
              </Button>
              <form.Field name="type">
                {(field) => (
                  <OptionChip
                    icon={<Tag className="size-4 text-muted-foreground" />}
                    label={TYPES.find((item) => item.value === field.state.value)?.label ?? "Type"}
                    onChange={(type) => field.handleChange(type as OpportunityType)}
                    options={TYPES}
                    searchLabel="Set type…"
                    value={field.state.value}
                  />
                )}
              </form.Field>
              <form.Field name="organization">
                {(field) => (
                  <TextChip
                    icon={<Building2 className="size-4 text-muted-foreground" />}
                    label={field.state.value || "Organization"}
                    onChange={field.handleChange}
                    placeholder="Organization"
                    value={field.state.value}
                  />
                )}
              </form.Field>
              <form.Field name="sourceLocale">
                {(field) => (
                  <OptionChip
                    icon={<Languages className="size-4 text-muted-foreground" />}
                    label={field.state.value === "en" ? "English" : "French"}
                    onChange={(sourceLocale) => field.handleChange(sourceLocale as ContentLocale)}
                    options={[
                      { label: "English", value: "en" },
                      { label: "French", value: "fr" },
                    ]}
                    searchLabel="Set language…"
                    value={field.state.value}
                  />
                )}
              </form.Field>
              <form.Field name="deadline">
                {(field) => <DateChip onChange={field.handleChange} value={field.state.value} />}
              </form.Field>
              <form.Field name="location">
                {(field) => (
                  <TextChip
                    icon={<MapPin className="size-4 text-muted-foreground" />}
                    label={field.state.value || "Location"}
                    onChange={field.handleChange}
                    placeholder="Location"
                    value={field.state.value}
                  />
                )}
              </form.Field>
            </div>
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>

          <div className="flex w-full items-center justify-between border-t px-4 py-2.5">
            <div>
              {!opportunity && (
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={createMore}
                    id="create-more-opportunities"
                    onCheckedChange={setCreateMore}
                  />
                  <Label htmlFor="create-more-opportunities">Create more</Label>
                </div>
              )}
            </div>
            <form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting] as const}>
              {([canSubmit, isSubmitting]) => (
                <Button disabled={!canSubmit || isSubmitting} size="sm" type="submit">
                  {isSubmitting ? "Saving…" : opportunity ? "Save changes" : "Create opportunity"}
                </Button>
              )}
            </form.Subscribe>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function OptionChip({
  icon,
  label,
  searchLabel,
  options,
  value,
  onChange,
}: {
  icon: ReactNode;
  label: string;
  searchLabel: string;
  options: Array<{ value: string; label: string }>;
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger
        render={
          <Button
            aria-expanded={open}
            role="combobox"
            size="xs"
            type="button"
            variant="secondary"
          />
        }
      >
        {icon}
        {label}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-52 p-0">
        <Command>
          <CommandInput placeholder={searchLabel} />
          <CommandList>
            <CommandEmpty>No results.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  onSelect={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  value={option.label}
                >
                  {option.label}
                  {value === option.value && <CheckIcon className="ml-auto size-4" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function TextChip({
  icon,
  label,
  placeholder,
  value,
  onChange,
}: {
  icon: ReactNode;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  return (
    <Popover
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setDraft(value);
      }}
      open={open}
    >
      <PopoverTrigger
        render={<Button className="max-w-52" size="xs" type="button" variant="secondary" />}
      >
        {icon}
        <span className="truncate">{label}</span>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-2">
        <form
          className="flex gap-1.5"
          onSubmit={(event) => {
            event.preventDefault();
            onChange(draft.trim());
            setOpen(false);
          }}
        >
          <Input
            autoFocus
            className="h-8"
            onChange={(event) => setDraft(event.target.value)}
            placeholder={placeholder}
            value={draft}
          />
          <Button size="sm" type="submit">
            Set
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}

function DateChip({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  return (
    <Popover
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setDraft(value);
      }}
      open={open}
    >
      <PopoverTrigger render={<Button size="xs" type="button" variant="secondary" />}>
        <CalendarDays className="size-4 text-muted-foreground" />
        {new Date(`${value}T12:00:00`).toLocaleDateString("en", {
          day: "numeric",
          month: "short",
        })}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-56 p-2">
        <form
          className="flex gap-1.5"
          onSubmit={(event) => {
            event.preventDefault();
            if (draft) onChange(draft);
            setOpen(false);
          }}
        >
          <Input
            autoFocus
            className="h-8"
            onChange={(event) => setDraft(event.target.value)}
            type="date"
            value={draft}
          />
          <Button size="sm" type="submit">
            Set
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}
