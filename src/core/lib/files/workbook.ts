export type SheetValue = boolean | number | string | null;

type SheetColumn<Row> = {
  title: string;
  value: (row: Row) => SheetValue;
  /** In characters. */
  width?: number;
};

export type Sheet = {
  header: string[];
  name: string;
  rows: SheetValue[][];
  widths: number[];
};

const defaultWidth = 20;

/** One record a row, with the columns in the order they are given. */
export function createSheet<Row>(
  name: string,
  records: readonly Row[],
  columns: readonly SheetColumn<Row>[],
): Sheet {
  return {
    header: columns.map(({ title }) => title),
    name,
    rows: records.map((record) => columns.map(({ value }) => value(record))),
    widths: columns.map(({ width }) => width ?? defaultWidth),
  };
}

/**
 * Writes an Excel file. Every text stays a text, so one that starts with "=" is never run as a formula. The library loads
 * with the first file.
 */
export async function createWorkbook(sheets: readonly Sheet[]): Promise<Blob> {
  const { default: writeWorkbook } = await import("write-excel-file/universal");

  return writeWorkbook(
    sheets.map(({ header, name, rows, widths }) => ({
      columns: widths.map((width) => ({ width })),
      data: [header.map((value) => ({ fontWeight: "bold" as const, value })), ...rows],
      sheet: name,
      stickyRowsCount: 1,
    })),
  ).toBlob();
}
