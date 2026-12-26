import { UnreadableFileError, readJsonFile } from "~/core/lib/files/table-file";

import { profileArchiveSchema } from "../profile-archive.contracts";

const maxShownIssues = 3;

export async function readProfileArchiveFile(file: File) {
  return parseProfileArchive(await readJsonFile(file));
}

export function parseProfileArchive(content: unknown) {
  const parsed = profileArchiveSchema.safeParse(content);

  if (parsed.success) {
    return parsed.data;
  }

  const { issues } = parsed.error;
  const shown = issues
    .slice(0, maxShownIssues)
    .map(({ message, path }) => `${path.join(".") || "file"}: ${message}`);
  const hiddenCount = issues.length - shown.length;

  throw new UnreadableFileError(
    `This file does not have the format of a Nia profile. ${shown.join("; ")}${hiddenCount > 0 ? `; and ${hiddenCount} more` : ""}`,
  );
}
