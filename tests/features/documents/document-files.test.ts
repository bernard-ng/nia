import { expect, test } from "bun:test";

import {
  MAX_FILES,
  fileFormat,
  isAcceptedFile,
  mergeFiles,
  nameFromFile,
} from "~/features/documents/model/document-files";
import { fromColumnFilters, toColumnFilters } from "~/features/documents/model/document-filters";
import { documentsSearchSchema } from "~/features/documents/model/document-route.contracts";

test("a file name gives a readable name and a format", () => {
  expect(nameFromFile("My-master_thesis.v2.pdf")).toBe("My master thesis.v2");
  expect(fileFormat({ contentType: "application/pdf", fileName: "thesis" })).toBe("PDF");
  expect(fileFormat({ contentType: "image/jpeg", fileName: "scan.jpg" })).toBe("JPG");
});

test("a file must have a known type and at most 5 MB", () => {
  expect(isAcceptedFile({ size: 5 * 1024 * 1024, type: "application/pdf" })).toBeTrue();
  expect(isAcceptedFile({ size: 5 * 1024 * 1024 + 1, type: "application/pdf" })).toBeFalse();
  expect(isAcceptedFile({ size: 1, type: "text/html" })).toBeFalse();
});

test("one upload holds each file once, up to the limit", () => {
  const files = Array.from({ length: 7 }, (_, index) => new File(["x"], `${index}.pdf`));

  expect(mergeFiles(files.slice(0, 1), files.slice(0, 2))).toHaveLength(2);
  expect(mergeFiles([], files)).toHaveLength(MAX_FILES);
});

test("the filters of the list and its address say the same", () => {
  const search = documentsSearchSchema.parse({ language: ["fr"], q: "thesis" });

  expect(
    documentsSearchSchema.parse({ ...fromColumnFilters(toColumnFilters(search)), q: search.q }),
  ).toEqual(search);
});
