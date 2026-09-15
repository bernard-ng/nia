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
import { Tabs, TabsList, TabsTrigger } from "~/core/components/ui/tabs";
import { Toggle } from "~/core/components/ui/toggle";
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
      <PopoverTrigger render={<Button className="relative" variant="secondary" />}>
        <SlidersHorizontal className="size-4" />
        Display
        {(!isDefault || view === "board") && (
          <span className="absolute right-0 top-0 size-2 rounded-full bg-orange-500" />
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="p-3">
          <Tabs
            className="gap-0"
            onValueChange={(value) => onViewChange(value as ApplicationsView)}
            value={view}
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="list">
                <LayoutList />
                List
              </TabsTrigger>
              <TabsTrigger value="board">
                <LayoutGrid />
                Board
              </TabsTrigger>
            </TabsList>
          </Tabs>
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
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {GROUPINGS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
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
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ORDERINGS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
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
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="none">None</SelectItem>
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
                <Toggle
                  key={property.key}
                  onPressedChange={() => toggleDisplayProperty(property.key)}
                  pressed={displayProperties[property.key]}
                  size="sm"
                  variant="outline"
                >
                  {property.label}
                </Toggle>
              ),
            )}
          </div>
        </div>

        <div className="flex items-center border-t px-3 py-2.5">
          <Button onClick={resetDisplaySettings} size="sm" variant="ghost">
            Reset
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
