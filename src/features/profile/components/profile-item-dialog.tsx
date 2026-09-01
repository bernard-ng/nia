import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, LibraryBig, Plus } from "lucide-react";
import { useState } from "react";

import type { ContentLocale } from "~/core/api/contracts";
import { Button } from "~/core/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/core/components/ui/dialog";
import { queryKeys } from "~/core/integrations/tanstack-query-provider";
import type { ProfileItemKind } from "~/features/career/career.contracts";
import {
  PROFILE_SECTION_CONFIG,
  PROFILE_SECTION_ORDER,
} from "~/features/profile/model/profile-sections";
import { reuseProfileItem } from "~/features/profile/profile.functions";

type AvailableItem = {
  enTitle: string;
  frTitle: string;
  id: string;
  kind: ProfileItemKind;
  organization: string;
};

export function ProfileItemDialog({
  availableItems,
  primaryLocale,
  profileId,
}: {
  availableItems: AvailableItem[];
  primaryLocale: ContentLocale;
  profileId: string;
}) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<ProfileItemKind | null>(null);
  return (
    <Dialog
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setKind(null);
      }}
      open={open}
    >
      <DialogTrigger asChild>
        <Button size="xs" variant="ghost">
          <Plus />
          Choose entries
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[calc(100vh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[700px]">
        <DialogHeader className="shrink-0 border-b px-6 py-4 text-left">
          <div className="flex items-center gap-2">
            {kind && (
              <Button onClick={() => setKind(null)} size="icon" type="button" variant="ghost">
                <ArrowLeft />
              </Button>
            )}
            <DialogTitle>
              {kind
                ? `Choose ${PROFILE_SECTION_CONFIG[kind].label.toLowerCase()}`
                : "Add to profile"}
            </DialogTitle>
          </div>
          <DialogDescription>
            Select reusable entries from your Career library. Career data cannot be created here.
          </DialogDescription>
        </DialogHeader>
        {kind ? (
          <ItemPicker
            items={availableItems.filter((item) => item.kind === kind)}
            kind={kind}
            onSaved={() => {
              setOpen(false);
              setKind(null);
            }}
            primaryLocale={primaryLocale}
            profileId={profileId}
          />
        ) : (
          <SectionPicker availableItems={availableItems} onSelect={setKind} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function SectionPicker({
  availableItems,
  onSelect,
}: {
  availableItems: AvailableItem[];
  onSelect: (kind: ProfileItemKind) => void;
}) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
      {(["Core", "Recommended", "Additional"] as const).map((category) => (
        <section className="mb-6" key={category}>
          <h3 className="mb-2 text-sm font-semibold">{category}</h3>
          <div className="overflow-hidden rounded-md border bg-container">
            {PROFILE_SECTION_ORDER.filter(
              (kind) => PROFILE_SECTION_CONFIG[kind].category === category,
            ).map((kind) => {
              const count = availableItems.filter((item) => item.kind === kind).length;
              return (
                <button
                  className="flex w-full items-center justify-between border-b px-4 py-3 text-left text-sm last:border-b-0 hover:bg-accent/50 disabled:cursor-not-allowed disabled:text-muted-foreground"
                  disabled={count === 0}
                  key={kind}
                  onClick={() => onSelect(kind)}
                  type="button"
                >
                  <span>{PROFILE_SECTION_CONFIG[kind].label}</span>
                  <span className="text-xs text-muted-foreground">{count} available</span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
      <CareerLibraryLink />
    </div>
  );
}

function ItemPicker({
  items,
  kind,
  onSaved,
  primaryLocale,
  profileId,
}: {
  items: AvailableItem[];
  kind: ProfileItemKind;
  onSaved: () => void;
  primaryLocale: ContentLocale;
  profileId: string;
}) {
  const reuse = useServerFn(reuseProfileItem);
  const queryClient = useQueryClient();
  const router = useRouter();
  const mutation = useMutation({ mutationFn: reuse });

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
      {items.length > 0 ? (
        <div className="overflow-hidden rounded-md border bg-container">
          {items.map((item) => (
            <div
              className="flex items-center justify-between gap-4 border-b px-4 py-3 last:border-b-0"
              key={item.id}
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {(primaryLocale === "en" ? item.enTitle : item.frTitle) ||
                    item.enTitle ||
                    item.frTitle}
                </p>
                {item.organization && (
                  <p className="truncate text-xs text-muted-foreground">{item.organization}</p>
                )}
              </div>
              <Button
                disabled={mutation.isPending}
                onClick={async () => {
                  await mutation.mutateAsync({ data: { itemId: item.id, profileId } });
                  await queryClient.invalidateQueries({
                    queryKey: [...queryKeys.profile, profileId],
                  });
                  await router.invalidate();
                  onSaved();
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
          <p className="text-sm font-medium">
            No available {PROFILE_SECTION_CONFIG[kind].label.toLowerCase()}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Create the entry once in your Career library, then return here to select it.
          </p>
        </div>
      )}
      <CareerLibraryLink />
    </div>
  );
}

function CareerLibraryLink() {
  return (
    <Button asChild className="mt-4" size="sm" variant="outline">
      <Link to="/career">
        <LibraryBig />
        Manage Career library
      </Link>
    </Button>
  );
}
