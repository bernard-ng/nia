import { expect, test } from "bun:test";

import { readTableFile } from "~/core/lib/files/table-file";
import { createWorkbook } from "~/core/lib/files/workbook";
import { parseProfileArchive } from "~/features/profile/model/profile-archive-file";
import { countArchiveRecords } from "~/features/profile/model/profile-archive-summary";
import { profilesExport } from "~/features/profile/model/profiles-export";

const file = {
  links: [{ key: "site", label: "Site", url: "https://example.com" }],
  ownerEmail: "ada@example.com",
  profiles: ["main", "short"].map((key) => ({
    contents: [{ locale: "en", name: `Ada ${key}` }],
    experiences: [
      { contents: [{ locale: "fr", title: "Ingénieure" }], key: "acme", organization: "Acme" },
    ],
    items: [{ contents: [{ locale: "en", title: "Symfony" }], key: "symfony", kind: "skill" }],
    key,
    linkKeys: ["site"],
  })),
  version: 1,
};

test("an exported file can be imported", () => {
  const archive = parseProfileArchive(file);
  const { json } = profilesExport(archive);

  expect(parseProfileArchive(JSON.parse(JSON.stringify(json)))).toEqual(archive);
});

test("an entry that two profiles share counts once", () => {
  expect(countArchiveRecords(parseProfileArchive(file))).toEqual({
    experiences: 1,
    items: 1,
    links: 1,
    profiles: 2,
  });
});

test("the Excel file starts with the profiles", async () => {
  const workbook = await createWorkbook(profilesExport(parseProfileArchive(file)).sheets);
  const rows = await readTableFile(new File([workbook], "profiles.xlsx"));

  expect(rows.map(([name]) => name)).toEqual(["Name (English)", "Ada main", "Ada short"]);
});

test("a wrong file says where it is wrong", () => {
  const [profile] = file.profiles;

  expect(() => parseProfileArchive({ ...file, version: 2 })).toThrow("version:");
  expect(() =>
    parseProfileArchive({ ...file, profiles: [{ ...profile, linkKeys: ["other"] }] }),
  ).toThrow("profiles.0.linkKeys");
});
