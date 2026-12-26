import { useMutation } from "@tanstack/react-query";
import { Trash2Icon, TriangleAlertIcon } from "lucide-react";
import { useState } from "react";

import { CardList, CardListRow } from "~/core/ui/components/card-list";
import { Checkbox } from "~/core/ui/components/checkbox";
import { ConfirmDialog } from "~/core/ui/components/confirm-dialog";
import { EmptyNote } from "~/core/ui/components/empty-note";
import { ToolbarIconButton } from "~/core/ui/components/page-toolbar";
import { cn } from "~/core/ui/lib/utils";

import type { ApplicationDetail } from "../application.contracts";
import { deleteRequirementMutation, setRequirementCompletedMutation } from "../application.queries";

type Requirement = ApplicationDetail["requirements"][number];

type RequirementListProps = { applicationId: string; requirements: readonly Requirement[] };

/** What the application must contain. A checked box means that it is ready. */
export function RequirementList({ applicationId, requirements }: RequirementListProps) {
  const [requirementToDelete, setRequirementToDelete] = useState<Requirement>();
  const setCompleted = useMutation(setRequirementCompletedMutation());
  const deleteRequirement = useMutation(deleteRequirementMutation());

  if (requirements.length === 0) {
    return <EmptyNote>No requirement yet.</EmptyNote>;
  }

  return (
    <>
      <CardList>
        {requirements.map((requirement) => {
          const isPending =
            setCompleted.isPending && setCompleted.variables.requirementId === requirement.id;
          const isComplete = isPending ? setCompleted.variables.completed : requirement.complete;

          return (
            <CardListRow className="items-start" key={requirement.id}>
              <Checkbox
                aria-label={requirement.title}
                checked={isComplete}
                className="mt-0.5"
                disabled={isPending}
                onCheckedChange={(completed) =>
                  setCompleted.mutate({ applicationId, completed, requirementId: requirement.id })
                }
              />
              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    "font-medium text-sm",
                    isComplete && "text-muted-foreground line-through",
                  )}
                >
                  {requirement.title}
                </p>
                {requirement.detail ? <p className="type-caption">{requirement.detail}</p> : null}
                {requirement.warning ? (
                  <p className="mt-1 flex items-center gap-1 text-warning-strong text-xs">
                    <TriangleAlertIcon className="size-3" />
                    {requirement.warning}
                  </p>
                ) : null}
              </div>
              <ToolbarIconButton
                className="hover:text-danger-strong"
                label="Delete requirement"
                onClick={() => setRequirementToDelete(requirement)}
                type="button"
                variant="ghost"
              >
                <Trash2Icon />
              </ToolbarIconButton>
            </CardListRow>
          );
        })}
      </CardList>
      <ConfirmDialog
        confirmLabel="Delete"
        confirmVariant="destructive"
        description={requirementToDelete?.title}
        onConfirm={async () => {
          if (requirementToDelete) {
            await deleteRequirement.mutateAsync({
              applicationId,
              requirementId: requirementToDelete.id,
            });
          }
        }}
        onOpenChange={(open) => {
          if (!open) {
            setRequirementToDelete(undefined);
          }
        }}
        open={requirementToDelete !== undefined}
        title="Delete this requirement?"
      />
    </>
  );
}
