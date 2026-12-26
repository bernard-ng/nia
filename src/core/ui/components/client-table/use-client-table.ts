import {
  type ColumnFiltersState,
  type FilterFn,
  type OnChangeFn,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useState } from "react";

import { type TableStateDefaults, useTableStore } from "../../stores/table-store";
import type { DataTableColumnDef, DataTableToolbarProps } from "../data-table";

export type ClientTableOptions<TData> = {
  columns: DataTableColumnDef<TData>[];
  data: TData[];
  /** The filters and the search. The page keeps them, usually in its address. */
  filters: ColumnFiltersState;
  getRowId: (row: TData) => string;
  initialState?: Pick<TableStateDefaults, "columnVisibility" | "sorting">;
  onFiltersChange: (filters: ColumnFiltersState) => void;
  onSearchChange: (search: string) => void;
  /** Turn it off for a list that shows every row. */
  isPaginated?: boolean;
  search: string;
  tableId: string;
};

const firstPage = { pageIndex: 0, pageSize: 20 };

/** A filter holds one value or several. */
const isAnyOf: FilterFn<unknown> = (row, columnId, value) =>
  Array.isArray(value) ? value.includes(row.getValue(columnId)) : row.getValue(columnId) === value;

/** A list that the browser holds whole: it sorts, filters and cuts the pages by itself. */
export function useClientTable<TData>({
  columns,
  data,
  filters,
  getRowId,
  initialState,
  isPaginated = true,
  onFiltersChange,
  onSearchChange,
  search,
  tableId,
}: ClientTableOptions<TData>) {
  const { columnVisibility, setColumnVisibility, setSorting, sorting } = useTableStore(
    tableId,
    initialState,
  );
  const [pagination, setPagination] = useState(firstPage);
  const [searchDraft, setSearchDraft] = useState<string>();

  const setGlobalFilter: OnChangeFn<string> = (updater) => {
    setSearchDraft(undefined);
    setPagination((current) => ({ ...current, pageIndex: 0 }));
    onSearchChange(resolve(updater, search));
  };

  const table = useReactTable({
    autoResetPageIndex: false,
    columns,
    data,
    defaultColumn: { filterFn: isAnyOf as FilterFn<TData> },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: isPaginated ? getPaginationRowModel() : undefined,
    getRowId,
    getSortedRowModel: getSortedRowModel(),
    globalFilterFn: "includesString",
    initialState: {
      columnVisibility: initialState?.columnVisibility ?? {},
      sorting: initialState?.sorting ?? [],
    },
    onColumnFiltersChange: (updater) => {
      setPagination((current) => ({ ...current, pageIndex: 0 }));
      onFiltersChange(resolve(updater, filters));
    },
    onColumnVisibilityChange: setColumnVisibility,
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    state: {
      columnFilters: filters,
      columnVisibility,
      globalFilter: search,
      pagination,
      sorting,
    },
  });

  const toolbar: DataTableToolbarProps<TData> = {
    rowCount: table.getFilteredRowModel().rows.length,
    store: {
      globalFilter: search,
      globalFilterInput: searchDraft ?? search,
      setGlobalFilter,
      setGlobalFilterInput: (updater) =>
        setSearchDraft((current) => resolve(updater, current ?? search)),
    },
    table,
  };

  return { table, toolbar };
}

function resolve<Value>(updater: Value | ((previous: Value) => Value), previous: Value): Value {
  return typeof updater === "function"
    ? (updater as (previous: Value) => Value)(previous)
    : updater;
}
