import { useEffect, useEffectEvent, useRef, useState } from "react";

import { TableSearch } from "./table-toolbar/table-search";
import { useTableShortcuts } from "./table-toolbar/use-table-shortcuts";

type PageSearchProps = {
  onChange: (value: string) => void;
  /** Opens the filters of the page with "F". */
  onOpenFilters?: () => void;
  placeholder: string;
  value: string;
};

const pauseBeforeSearch = 250;

/** The search of a page that is not a table. The input changes at once, the page after a pause. */
export function PageSearch({ onChange, onOpenFilters, placeholder, value }: PageSearchProps) {
  const searchRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<string>();
  const applyDraft = useEffectEvent((nextValue: string) => {
    onChange(nextValue);
    setDraft(undefined);
  });

  useEffect(() => {
    if (draft === undefined) {
      return;
    }

    const timeout = setTimeout(() => applyDraft(draft), pauseBeforeSearch);

    return () => clearTimeout(timeout);
  }, [draft]);

  useTableShortcuts({
    onClearSelection: () => undefined,
    onOpenFilters: () => onOpenFilters?.(),
    searchRef,
  });

  return (
    <TableSearch
      onChange={setDraft}
      onClear={() => {
        setDraft(undefined);
        onChange("");
      }}
      placeholder={placeholder}
      searchRef={searchRef}
      value={draft ?? value}
    />
  );
}
