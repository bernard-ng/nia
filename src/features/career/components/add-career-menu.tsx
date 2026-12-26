import { BriefcaseBusinessIcon, PlusIcon } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/core/ui/components/dropdown-menu";
import { ToolbarIconButton } from "~/core/ui/components/page-toolbar";

import type { ProfileItemKind } from "../career.contracts";
import {
  CAREER_SECTIONS,
  CAREER_SECTION_CATEGORIES,
  CAREER_SECTION_ORDER,
} from "../model/career-sections";

type AddCareerMenuProps = {
  onAddExperience: () => void;
  onAddItem: (kind: ProfileItemKind) => void;
};

/** Every kind of entry that the library can hold. */
export function AddCareerMenu({ onAddExperience, onAddItem }: AddCareerMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <ToolbarIconButton label="Add to the library" type="button">
            <PlusIcon />
          </ToolbarIconButton>
        }
      />
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuItem onClick={onAddExperience}>
          <BriefcaseBusinessIcon />
          Experience
        </DropdownMenuItem>
        {CAREER_SECTION_CATEGORIES.map((category) => (
          <DropdownMenuGroup key={category}>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>{category}</DropdownMenuLabel>
            {CAREER_SECTION_ORDER.filter((kind) => CAREER_SECTIONS[kind].category === category).map(
              (kind) => (
                <DropdownMenuItem key={kind} onClick={() => onAddItem(kind)}>
                  {CAREER_SECTIONS[kind].label}
                </DropdownMenuItem>
              ),
            )}
          </DropdownMenuGroup>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
