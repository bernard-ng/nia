import { Combobox as ComboboxPrimitive } from "@base-ui/react";
import type { ReactNode } from "react";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "./combobox";
import { PropertyPill, usePropertyPillField } from "./property-pill";

type SearchPillProps<Item> = {
  icon?: ReactNode;
  /** Sizes the menu, for options longer than a name. */
  contentClassName?: string;
  emptyText: ReactNode;
  getKey: (item: Item) => string;
  getLabel: (item: Item) => string;
  items: readonly Item[];
  onChange: (item: Item | null) => void;
  onOpenChange?: (open: boolean) => void;
  /** Set when the server searches: the pill then shows the items as they come. */
  onQueryChange?: (query: string) => void;
  renderItem?: (item: Item) => ReactNode;
  searchPlaceholder: string;
  value: Item | null;
};

/** A property chosen from a list that the reader searches. */
export function SearchPill<Item>({
  contentClassName = "w-52 min-w-52",
  emptyText,
  getKey,
  getLabel,
  icon,
  items,
  onChange,
  onOpenChange,
  onQueryChange,
  renderItem = getLabel,
  searchPlaceholder,
  value,
}: SearchPillProps<Item>) {
  const { disabled } = usePropertyPillField();

  return (
    <Combobox
      autoHighlight
      disabled={disabled}
      filter={onQueryChange ? null : undefined}
      isItemEqualToValue={(item, selected) => getKey(item) === getKey(selected)}
      items={items}
      itemToStringLabel={getLabel}
      onInputValueChange={onQueryChange}
      onOpenChange={onOpenChange}
      onValueChange={onChange}
      value={value}
    >
      <ComboboxPrimitive.Trigger
        render={<PropertyPill icon={icon} value={value ? getLabel(value) : undefined} />}
      />
      <ComboboxContent className={contentClassName}>
        <ComboboxInput
          aria-label={searchPlaceholder}
          placeholder={searchPlaceholder}
          showTrigger={false}
        />
        <ComboboxEmpty>{emptyText}</ComboboxEmpty>
        <ComboboxList>
          {(item: Item) => (
            <ComboboxItem key={getKey(item)} value={item}>
              {renderItem(item)}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
