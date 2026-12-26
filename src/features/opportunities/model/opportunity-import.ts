import { toIsoDay } from "~/core/lib/dates";
import { type TableValue, UnreadableFileError, readTableFile } from "~/core/lib/files/table-file";
import { LOCALE_LABELS } from "~/core/lib/locales";

import {
  type ImportedOpportunity,
  MAX_IMPORTED_OPPORTUNITIES,
  importedOpportunitySchema,
} from "../opportunity.contracts";
import { OPPORTUNITY_STATUS_LABELS, OPPORTUNITY_TYPE_LABELS } from "./opportunity-labels";
import { OPPORTUNITY_COLUMN_TITLES, type OpportunityColumn } from "./opportunity-table";

export type OpportunityImport = {
  opportunities: ImportedOpportunity[];
  /** The rows that cannot be imported, with their number in the file. */
  rejectedRows: { message: string; row: number }[];
};

const requiredColumns = ["title", "organization", "deadline", "location", "description"] as const;

/** Other names of the columns, for a file that does not come from Nia. */
const columnAliases: Record<OpportunityColumn, readonly string[]> = {
  deadline: ["date limite", "due date", "échéance"],
  description: [],
  location: ["lieu"],
  organization: ["company", "entreprise", "organisation"],
  sourceLocale: ["langue", "locale", "sourcelocale"],
  status: ["statut"],
  title: ["titre"],
  type: [],
};

export async function readOpportunityFile(file: File) {
  return parseOpportunityRows(await readTableFile(file));
}

/** The first row that is not empty names the columns, in any order. A column that Nia does not know is ignored. */
export function parseOpportunityRows(rows: readonly TableValue[][]): OpportunityImport {
  const headerIndex = rows.findIndex((row) => !isEmptyRow(row));

  if (headerIndex === -1) {
    throw new UnreadableFileError("This file is empty.");
  }

  const columns = findColumns(rows[headerIndex]);
  const missing = requiredColumns.filter((column) => !columns.has(column));

  if (missing.length > 0) {
    const titles = missing.map((column) => OPPORTUNITY_COLUMN_TITLES[column]).join(", ");
    throw new UnreadableFileError(`The first row must name the columns. Missing: ${titles}.`);
  }

  const result: OpportunityImport = { opportunities: [], rejectedRows: [] };

  for (const [index, row] of rows.entries()) {
    if (index <= headerIndex || isEmptyRow(row)) {
      continue;
    }

    const parsed = importedOpportunitySchema.safeParse(readRow(row, columns));

    if (parsed.success) {
      result.opportunities.push(parsed.data);
    } else {
      const messages = parsed.error.issues.map(
        ({ message, path }) =>
          `${OPPORTUNITY_COLUMN_TITLES[path[0] as OpportunityColumn]}: ${message}`,
      );
      result.rejectedRows.push({ message: messages.join(" "), row: index + 1 });
    }
  }

  if (result.opportunities.length > MAX_IMPORTED_OPPORTUNITIES) {
    throw new UnreadableFileError(
      `Import ${MAX_IMPORTED_OPPORTUNITIES} opportunities at most at a time.`,
    );
  }

  return result;
}

function findColumns(header: readonly TableValue[]) {
  const columns = new Map<OpportunityColumn, number>();

  for (const [index, value] of header.entries()) {
    const name = normalize(value);
    const column = (Object.keys(OPPORTUNITY_COLUMN_TITLES) as OpportunityColumn[]).find(
      (candidate) =>
        name === OPPORTUNITY_COLUMN_TITLES[candidate].toLowerCase() ||
        columnAliases[candidate].includes(name),
    );

    if (column && !columns.has(column)) {
      columns.set(column, index);
    }
  }

  return columns;
}

/** The type and the language have the same defaults as the form. */
function readRow(row: readonly TableValue[], columns: ReadonlyMap<OpportunityColumn, number>) {
  function cell(column: OpportunityColumn) {
    return row[columns.get(column) ?? -1] ?? null;
  }

  return {
    deadline: readDay(cell("deadline")),
    description: readText(cell("description")),
    location: readText(cell("location")),
    organization: readText(cell("organization")),
    sourceLocale: readOption(cell("sourceLocale"), LOCALE_LABELS) || "en",
    status: readOption(cell("status"), OPPORTUNITY_STATUS_LABELS) || "open",
    title: readText(cell("title")),
    type: readOption(cell("type"), OPPORTUNITY_TYPE_LABELS) || "job",
  };
}

function readText(value: TableValue) {
  return value instanceof Date ? toIsoDay(value) : String(value ?? "").trim();
}

/** A date cell of Excel, or a text that starts with a day such as 2027-01-31. 01/02/2027 is two days: it is refused. */
function readDay(value: TableValue) {
  const text = readText(value);

  return /^\d{4}-\d{2}-\d{2}T/.test(text) ? text.slice(0, 10) : text;
}

/** Takes the label that the interface shows, or the value itself. */
function readOption(value: TableValue, labels: Record<string, string>) {
  const text = normalize(value);
  const option = Object.entries(labels).find(([, label]) => label.toLowerCase() === text);

  return option ? option[0] : text;
}

function normalize(value: TableValue) {
  return readText(value).toLowerCase();
}

function isEmptyRow(row: readonly TableValue[]) {
  return row.every((value) => readText(value) === "");
}
