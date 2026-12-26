import { todayIsoDay } from "../dates";
import { downloadFile } from "./download-file";
import { type Sheet, createWorkbook } from "./workbook";

export type ExportFormat = "json" | "xlsx";

type ExportContent = {
  json: unknown;
  /** The start of the file name. The day and the extension follow it. */
  name: string;
  sheets: readonly Sheet[];
};

/** Downloads the same records as JSON, for a program, or as Excel, for a reader. */
export async function downloadExport(format: ExportFormat, { json, name, sheets }: ExportContent) {
  const content =
    format === "json"
      ? new Blob([`${JSON.stringify(json, null, 2)}\n`], { type: "application/json" })
      : await createWorkbook(sheets);

  downloadFile(content, `${name}-${todayIsoDay()}.${format}`);
}
