import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/core/ui/components/dialog";

import type { ProfileItemKind } from "../career.contracts";
import type { CareerItem } from "../career.queries";
import { CAREER_SECTIONS } from "../model/career-sections";
import { CareerItemForm } from "./career-item-form";

type CareerItemDialogProps = {
  /** The entry to edit. Without it, the form adds one. */
  item?: CareerItem;
  kind: ProfileItemKind;
  onOpenChange: (open: boolean) => void;
  open: boolean;
};

export function CareerItemDialog({ item, kind, onOpenChange, open }: CareerItemDialogProps) {
  const { label } = CAREER_SECTIONS[kind];

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {item ? "Edit" : "Add"}: {label}
          </DialogTitle>
          <DialogDescription>
            {item
              ? "Every profile that uses this entry changes with it."
              : "Save the entry once, then use it in any profile."}
          </DialogDescription>
        </DialogHeader>
        <CareerItemForm item={item} kind={kind} onSaved={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
