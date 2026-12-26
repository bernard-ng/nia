export type TableValue = boolean | Date | number | string | null;

export const TABLE_FILE_EXTENSIONS = ".csv,.xlsx";

const csvSeparators = [",", ";", "\t"] as const;

const maxFileSize = 2 * 1024 * 1024;

/** A file that cannot be used. Its message is for the person who chose it. */
export class UnreadableFileError extends Error {}

/** Reads the rows of a CSV file, or of the first sheet of an Excel file. The first row of the file is the first here. */
export async function readTableFile(file: File): Promise<TableValue[][]> {
  assertFileSize(file);

  const name = file.name.toLowerCase();

  if (name.endsWith(".csv")) {
    return readCsv(decodeText(await file.arrayBuffer()));
  }

  if (name.endsWith(".xlsx")) {
    return readWorkbook(file);
  }

  throw new UnreadableFileError(
    "Choose a .csv or .xlsx file. Excel can save an .xls file as .xlsx.",
  );
}

export async function readJsonFile(file: File): Promise<unknown> {
  assertFileSize(file);

  try {
    return JSON.parse(await file.text());
  } catch {
    throw new UnreadableFileError("This file is not valid JSON.");
  }
}

function assertFileSize(file: File) {
  if (file.size > maxFileSize) {
    throw new UnreadableFileError("Choose a file under 2 MB.");
  }
}

async function readWorkbook(file: File) {
  const { readSheet } = await import("read-excel-file/universal-single-thread");

  try {
    return await readSheet(file);
  } catch {
    throw new UnreadableFileError("This file could not be read as an Excel file.");
  }
}

/** The separator is the one that gives the first row the most columns: Excel writes semicolons in French, for instance. */
async function readCsv(content: string) {
  const { default: papaparse } = await import("papaparse");
  // Blank lines before the header would hide it, but their count keeps the row numbers right.
  const header = content.trimStart();
  const [separator] = csvSeparators
    .map((delimiter) => ({
      count: papaparse.parse<string[]>(header, { delimiter, preview: 1 }).data[0]?.length ?? 0,
      delimiter,
    }))
    .sort((first, second) => second.count - first.count);

  return papaparse.parse<string[]>(content, { delimiter: separator.delimiter }).data;
}

/** Excel saves a plain CSV file in the encoding of Windows, and not in UTF-8. */
function decodeText(content: ArrayBuffer) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(content);
  } catch {
    return new TextDecoder("windows-1252").decode(content);
  }
}
