import { Columns3Icon, ListIcon } from "lucide-react";

import { ToolbarIconButton } from "~/core/ui/components/page-toolbar";

import type { ApplicationSearch } from "../application.contracts";

type ApplicationView = ApplicationSearch["view"];

type ApplicationViewToggleProps = {
  onChange: (view: ApplicationView) => void;
  value: ApplicationView;
};

/** One button that shows the other view. */
export function ApplicationViewToggle({ onChange, value }: ApplicationViewToggleProps) {
  const isList = value === "list";

  return (
    <ToolbarIconButton
      label={isList ? "Show as a board" : "Show as a list"}
      onClick={() => onChange(isList ? "board" : "list")}
      type="button"
    >
      {isList ? <Columns3Icon /> : <ListIcon />}
    </ToolbarIconButton>
  );
}
