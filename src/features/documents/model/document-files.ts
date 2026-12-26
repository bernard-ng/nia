import { type DocumentSummary, documentContentTypeSchema } from "../document.contracts";

export const ACCEPTED_FILE_EXTENSIONS = ".pdf,.doc,.docx,.png,.jpg,.jpeg";
export const MAX_FILES = 5;

const maxFileSize = 5 * 1024 * 1024;

export function documentUrl({ category, id }: Pick<DocumentSummary, "category" | "id">) {
  return `/api/documents/${id}?category=${encodeURIComponent(category)}`;
}

/** "PDF" for "thesis.pdf". A name without an extension falls back to its type. */
export function fileFormat({ contentType, fileName }: { contentType: string; fileName: string }) {
  const extension = fileName.includes(".")
    ? fileName.split(".").pop()
    : contentType.split("/").pop();

  return (extension || "file").slice(0, 5).toUpperCase();
}

/** "My thesis" for "My-thesis.pdf". */
export function nameFromFile(fileName: string) {
  return fileName.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
}

export function isAcceptedFile(file: Pick<File, "size" | "type">) {
  return documentContentTypeSchema.safeParse(file.type).success && file.size <= maxFileSize;
}

/** Adds the files that are not in the list yet, up to the limit of one upload. */
export function mergeFiles(current: readonly File[], added: readonly File[]) {
  const fresh = added.filter(
    (file) => !current.some((item) => item.name === file.name && item.size === file.size),
  );

  return [...current, ...fresh].slice(0, MAX_FILES);
}

export async function fileToBase64(file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const chunkSize = 32_768;
  let binary = "";

  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }

  return btoa(binary);
}
