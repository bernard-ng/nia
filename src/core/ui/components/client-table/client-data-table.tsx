import type { ReactNode } from "react";

import type { DataTableToolbarProps } from "../data-table";
import { DataTableHeader } from "../data-table/data-table-header";
import { DataTablePagination } from "../data-table/data-table-pagination";
import { DataTableRows } from "../data-table/data-table-rows";
import { Table } from "../table";
import { type ClientTableOptions, useClientTable } from "./use-client-table";

type ClientDataTableProps<TData> = Omit<ClientTableOptions<TData>, "isPaginated"> & {
  emptyDescription?: string;
  emptyTitle?: string;
  toolbar: (props: DataTableToolbarProps<TData>) => ReactNode;
};

/** The same table as `DataTable`, for a list that the browser holds whole. */
export function ClientDataTable<TData>({
  emptyDescription,
  emptyTitle,
  toolbar: renderToolbar,
  ...options
}: ClientDataTableProps<TData>) {
  const { table, toolbar } = useClientTable(options);

  return (
    <div className="flex min-w-0 flex-col gap-4" data-slot="data-table">
      {renderToolbar(toolbar)}
      <div className="-mx-2 w-[calc(100%+1rem)] in-[main>[data-slot=data-table]]:-mx-4 in-[main>[data-slot=data-table]]:w-[calc(100%+2rem)]">
        <Table>
          <DataTableHeader table={table} />
          <DataTableRows
            emptyDescription={emptyDescription}
            emptyTitle={emptyTitle}
            table={table}
          />
        </Table>
      </div>
      <DataTablePagination rowCount={toolbar.rowCount} table={table} />
    </div>
  );
}
