import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { BadgeCheck, FileText, Languages, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";

import { Button } from "~/core/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/core/components/ui/dialog";
import { PropertySelector } from "~/core/components/ui/property-selector";
import { workspaceQueryKeys } from "~/core/integrations/tanstack-query/provider";
import type { DocumentRendition, DocumentSummary } from "~/features/workspace/domain/types";
import {
  deleteDocument,
  updateDocument,
} from "~/features/workspace/server/controllers/document.functions";

export function DocumentEditDialog({ document }: { document: DocumentSummary }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const save = useServerFn(updateDocument);
  const remove = useServerFn(deleteDocument);
  const queryClient = useQueryClient();
  const router = useRouter();
  const navigate = useNavigate();
  const mutation = useMutation({ mutationFn: save });
  const form = useForm({
    defaultValues: {
      certified: document.certified,
      language: document.language,
      name: document.name,
      rendition: document.rendition,
    },
    onSubmit: async ({ value }) => {
      setError("");
      try {
        await mutation.mutateAsync({
          data: { category: document.category, id: document.id, ...value },
        });
        await queryClient.invalidateQueries({ queryKey: workspaceQueryKeys.documents });
        await router.invalidate();
        setOpen(false);
      } catch {
        setError("Could not update this document.");
      }
    },
  });

  async function destroy() {
    if (!window.confirm(`Delete “${document.name}”?`)) return;
    await remove({ data: { category: document.category, id: document.id } });
    await queryClient.invalidateQueries({ queryKey: workspaceQueryKeys.documents });
    void navigate({
      search: {
        category: [],
        certification: [],
        language: [],
        rendition: [],
        sort: "name-asc",
        tab: "all",
      },
      to: "/documents",
    });
  }

  const renditions: DocumentRendition[] =
    document.category === "Evidence"
      ? ["Original", "Certified translation"]
      : ["Resume", "Motivation letter"];

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger asChild>
        <Button size="xs" variant="ghost">
          <Pencil />
          Edit
        </Button>
      </DialogTrigger>
      <DialogContent className="top-[30%] gap-0 p-0 sm:max-w-[750px]">
        <DialogHeader>
          <DialogTitle className="sr-only">Edit document</DialogTitle>
          <DialogDescription className="sr-only">Update document metadata.</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
        >
          <div className="space-y-4 px-4 pb-5 pt-8">
            <form.Field name="name">
              {(field) => (
                <input
                  autoFocus
                  className="w-full bg-transparent text-2xl font-medium outline-none"
                  onChange={(event) => field.handleChange(event.target.value)}
                  value={field.state.value}
                />
              )}
            </form.Field>
            <div className="flex flex-wrap gap-2">
              <form.Field name="language">
                {(field) => (
                  <PropertySelector
                    className="w-auto min-w-32"
                    onChange={field.handleChange}
                    options={[
                      { icon: <Languages />, label: "English", value: "EN" },
                      { icon: <Languages />, label: "French", value: "FR" },
                    ]}
                    searchPlaceholder="Set language…"
                    value={field.state.value}
                  />
                )}
              </form.Field>
              <form.Field name="rendition">
                {(field) => (
                  <PropertySelector
                    className="w-auto min-w-48"
                    onChange={field.handleChange}
                    options={renditions.map((value) => ({
                      icon: <FileText />,
                      label: value,
                      value,
                    }))}
                    searchPlaceholder="Set rendition…"
                    value={field.state.value}
                  />
                )}
              </form.Field>
              <form.Field name="certified">
                {(field) => (
                  <Button
                    className="h-9"
                    onClick={() => field.handleChange(!field.state.value)}
                    size="sm"
                    type="button"
                    variant={field.state.value ? "secondary" : "outline"}
                  >
                    <BadgeCheck
                      className={field.state.value ? "text-green-500" : "text-muted-foreground"}
                    />
                    {field.state.value ? "Certified" : "Not certified"}
                  </Button>
                )}
              </form.Field>
            </div>
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>
          <div className="flex items-center justify-between border-t px-4 py-2.5">
            <Button
              className="text-destructive"
              onClick={destroy}
              size="sm"
              type="button"
              variant="ghost"
            >
              <Trash2 />
              Delete
            </Button>
            <div className="flex gap-2">
              <Button onClick={() => setOpen(false)} size="sm" type="button" variant="ghost">
                Cancel
              </Button>
              <Button disabled={mutation.isPending} size="sm" type="submit">
                {mutation.isPending ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
