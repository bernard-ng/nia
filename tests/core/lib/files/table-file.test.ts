import { expect, test } from "bun:test";

import { readTableFile } from "~/core/lib/files/table-file";
import { createSheet, createWorkbook } from "~/core/lib/files/workbook";

test("an Excel file gives back its rows, and never a formula", async () => {
  const sheet = createSheet(
    "Records",
    [{ note: "=1+1", total: 5 }],
    [
      { title: "Note", value: ({ note }) => note },
      { title: "Total", value: ({ total }) => total },
    ],
  );
  const workbook = await createWorkbook([sheet]);

  expect(await readTableFile(new File([workbook], "records.xlsx"))).toEqual([
    ["Note", "Total"],
    ["=1+1", 5],
  ]);
});

test("a CSV file can have semicolons, quoted lines and the encoding of Windows", async () => {
  const windowsText = Uint8Array.from('Titre;Lieu\n"Développeur\nPHP";Genève\n', (character) =>
    character.charCodeAt(0),
  );

  expect((await readTableFile(new File([windowsText], "OFFRES.CSV"))).slice(0, 2)).toEqual([
    ["Titre", "Lieu"],
    ["Développeur\nPHP", "Genève"],
  ]);
});

test("a file that cannot be read says why", async () => {
  expect(readTableFile(new File(["x"], "offers.xls"))).rejects.toThrow(".csv or .xlsx");
  expect(readTableFile(new File(["x"], "offers.xlsx"))).rejects.toThrow("Excel file");
  expect(readTableFile(new File([new Uint8Array(3_000_000)], "offers.csv"))).rejects.toThrow(
    "2 MB",
  );
});
