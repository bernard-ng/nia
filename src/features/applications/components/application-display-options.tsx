import {
  DisplayOptions,
  DisplayOptionsGroup,
  DisplayProperties,
  DisplaySelect,
  DisplaySwitch,
} from "~/core/ui/components/display-options";

import {
  type ApplicationDisplayProperty,
  defaultApplicationDisplay,
  useApplicationDisplay,
} from "../application.store";
import type { ApplicationGrouping, ApplicationOrdering } from "../model/application-view-model";

const groupings: readonly { label: string; value: ApplicationGrouping }[] = [
  { label: "Status", value: "status" },
  { label: "Priority", value: "priority" },
  { label: "Organization", value: "organization" },
  { label: "Type", value: "type" },
  { label: "Language", value: "locale" },
  { label: "None", value: "none" },
];

const orderings: readonly { label: string; value: ApplicationOrdering }[] = [
  { label: "Priority", value: "priority" },
  { label: "Deadline", value: "deadline" },
  { label: "Title", value: "title" },
  { label: "Progress", value: "progress" },
];

const properties: readonly { key: ApplicationDisplayProperty; label: string }[] = [
  { key: "id", label: "ID" },
  { key: "status", label: "Status" },
  { key: "priority", label: "Priority" },
  { key: "organization", label: "Organization" },
  { key: "type", label: "Type" },
  { key: "locale", label: "Language" },
  { key: "deadline", label: "Deadline" },
  { key: "progress", label: "Progress" },
  { key: "nextAction", label: "Next action" },
];

export function ApplicationDisplayOptions() {
  const display = useApplicationDisplay();
  const isCustomized =
    display.grouping !== defaultApplicationDisplay.grouping ||
    display.ordering !== defaultApplicationDisplay.ordering ||
    display.showClosed !== defaultApplicationDisplay.showClosed ||
    display.showEmptyGroups !== defaultApplicationDisplay.showEmptyGroups ||
    properties.some(
      ({ key }) => display.properties[key] !== defaultApplicationDisplay.properties[key],
    );

  return (
    <DisplayOptions isCustomized={isCustomized} onReset={display.reset}>
      <DisplayOptionsGroup>
        <DisplaySelect
          label="Group"
          onChange={(grouping) => display.change({ grouping })}
          options={groupings}
          value={display.grouping}
        />
        <DisplaySelect
          label="Sort"
          onChange={(ordering) => display.change({ ordering })}
          options={orderings}
          value={display.ordering}
        />
        <DisplaySwitch
          checked={display.showClosed}
          label="Show closed applications"
          onChange={(showClosed) => display.change({ showClosed })}
        />
        <DisplaySwitch
          checked={display.showEmptyGroups}
          label="Show empty groups"
          onChange={(showEmptyGroups) => display.change({ showEmptyGroups })}
        />
      </DisplayOptionsGroup>
      <DisplayOptionsGroup>
        <DisplayProperties
          label="Visible properties"
          onToggle={display.toggleProperty}
          options={properties}
          visible={display.properties}
        />
      </DisplayOptionsGroup>
    </DisplayOptions>
  );
}
