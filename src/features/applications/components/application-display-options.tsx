import {
  ArrowUpDown,
  ArrowUpNarrowWide,
  LayoutGrid,
  LayoutList,
  SlidersHorizontal,
} from "lucide-react";

import { Button } from "~/core/components/ui/button";
import { Label } from "~/core/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "~/core/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/core/components/ui/select";
import { Switch } from "~/core/components/ui/switch";
import { cn } from "~/core/lib/utils";
import { useApplicationStore } from "~/features/applications/application.store";
import type {
  ApplicationDisplayProperty,
  ApplicationGrouping,
  ApplicationOrdering,
  ApplicationView,
} from "~/features/applications/model/application-view-model";
import { APPLICATION_DISPLAY_PROPERTIES } from "~/features/applications/model/application-view-model";

export type ApplicationsView = ApplicationView;

export type ApplicationDisplayOptionsProps = {
  view: ApplicationsView;
  onViewChange: (view: ApplicationsView) => void;
};

const GROUPINGS: Array<{ value: ApplicationGrouping; label: string }> = [
  { label: "Status", value: "status" },
  { label: "Priority", value: "priority" },
  { label: "Organization", value: "organization" },
  { label: "Type", value: "type" },
  { label: "Language", value: "locale" },
  { label: "No grouping", value: "none" },
];

const ORDERINGS: Array<{ value: ApplicationOrdering; label: string }> = [
  { label: "Priority", value: "priority" },
  { label: "Deadline", value: "deadline" },
  { label: "Title", value: "title" },
  { label: "Progress", value: "progress" },
];

/** Circle's issue Display popover, adapted to application-backed properties. */
export function ApplicationDisplayOptions({ view, onViewChange }: ApplicationDisplayOptionsProps) {
  const grouping = useApplicationStore((state) => state.grouping);
  const ordering = useApplicationStore((state) => state.ordering);
  const completedApplications = useApplicationStore((state) => state.completedApplications);
  const showEmptyGroups = useApplicationStore((state) => state.showEmptyGroups);
  const displayProperties = useApplicationStore((state) => state.displayProperties);
  const setGrouping = useApplicationStore((state) => state.setGrouping);
  const setOrdering = useApplicationStore((state) => state.setOrdering);
  const setCompletedApplications = useApplicationStore((state) => state.setCompletedApplications);
  const setShowEmptyGroups = useApplicationStore((state) => state.setShowEmptyGroups);
  const toggleDisplayProperty = useApplicationStore((state) => state.toggleDisplayProperty);
  const resetDisplaySettings = useApplicationStore((state) => state.resetDisplaySettings);

  const isDefault =
    grouping === "status" &&
    ordering === "priority" &&
    completedApplications === "all" &&
    !showEmptyGroups;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button className="relative" size="xs" variant="secondary">
          <SlidersHorizontal className="mr-1 size-4" />
          Display
          {(!isDefault || view === "board") && (
            <span className="absolute right-0 top-0 size-2 rounded-full bg-orange-500" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="p-3">
          <div className="grid grid-cols-2 gap-1 rounded-md bg-accent/50 p-1">
            <button
              className={cn(
                "flex h-8 items-center justify-center gap-1.5 rounded text-xs font-medium transition-colors",
                view === "list" ? "bg-background shadow-sm" : "text-muted-foreground",
              )}
              onClick={() => onViewChange("list")}
              type="button"
            >
              <LayoutList className="size-3.5" />
              List
            </button>
            <button
              className={cn(
                "flex h-8 items-center justify-center gap-1.5 rounded text-xs font-medium transition-colors",
                view === "board" ? "bg-background shadow-sm" : "text-muted-foreground",
              )}
              onClick={() => onViewChange("board")}
              type="button"
            >
              <LayoutGrid className="size-3.5" />
              Board
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 px-3 pb-3">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <ArrowUpDown className="size-3.5" />
              Grouping
            </span>
            <Select
              onValueChange={(value) => setGrouping(value as ApplicationGrouping)}
              value={grouping}
            >
              <SelectTrigger className="h-7 w-36 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {GROUPINGS.map((option) => (
                  <SelectItem className="text-xs" key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <ArrowUpNarrowWide className="size-3.5" />
              Ordering
            </span>
            <Select
              onValueChange={(value) => setOrdering(value as ApplicationOrdering)}
              value={ordering}
            >
              <SelectTrigger className="h-7 w-36 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ORDERINGS.map((option) => (
                  <SelectItem className="text-xs" key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 border-t px-3 py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">Completed applications</span>
            <Select
              onValueChange={(value) => setCompletedApplications(value as "all" | "none")}
              value={completedApplications}
            >
              <SelectTrigger className="h-7 w-36 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem className="text-xs" value="all">
                  All
                </SelectItem>
                <SelectItem className="text-xs" value="none">
                  None
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 border-t px-3 py-3">
          <span className="text-xs font-medium">List options</span>
          <div className="flex items-center justify-between">
            <Label
              className="text-xs font-normal text-muted-foreground"
              htmlFor="show-empty-application-groups"
            >
              Show empty groups
            </Label>
            <Switch
              checked={showEmptyGroups}
              id="show-empty-application-groups"
              onCheckedChange={setShowEmptyGroups}
            />
          </div>

          <span className="mt-1 text-xs text-muted-foreground">Display properties</span>
          <div className="flex flex-wrap gap-1.5">
            {APPLICATION_DISPLAY_PROPERTIES.map(
              (property: { key: ApplicationDisplayProperty; label: string }) => (
                <button
                  className={cn(
                    "h-6 rounded-md border px-2 text-xs transition-colors",
                    displayProperties[property.key]
                      ? "border-border bg-accent text-foreground"
                      : "border-transparent bg-accent/40 text-muted-foreground hover:text-foreground",
                  )}
                  key={property.key}
                  onClick={() => toggleDisplayProperty(property.key)}
                  type="button"
                >
                  {property.label}
                </button>
              ),
            )}
          </div>
        </div>

        <div className="flex items-center border-t px-3 py-2.5">
          <button
            className="text-xs text-muted-foreground hover:text-foreground"
            onClick={resetDisplaySettings}
            type="button"
          >
            Reset
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
