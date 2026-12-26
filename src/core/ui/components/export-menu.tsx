import { BracesIcon, FileOutputIcon, SheetIcon } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./dropdown-menu";
import { ToolbarIconButton } from "./page-toolbar";

type ExportMenuProps = {
  isExporting: boolean;
  /** What is exported, such as "Export the opportunities". */
  label: string;
  onExport: (format: "json" | "xlsx") => void;
};

/** The formats in which the records of a page can be downloaded. */
export function ExportMenu({ isExporting, label, onExport }: ExportMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <ToolbarIconButton disabled={isExporting} label={label} type="button">
            <FileOutputIcon />
          </ToolbarIconButton>
        }
      />
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem onClick={() => onExport("xlsx")}>
          <SheetIcon />
          Excel
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onExport("json")}>
          <BracesIcon />
          JSON
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
