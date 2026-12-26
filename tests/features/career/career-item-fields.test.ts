import { expect, test } from "bun:test";

import { careerItemInputSchema } from "~/features/career/career.contracts";
import { itemFormValues } from "~/features/career/model/career-form-values";
import { sharedItemFields } from "~/features/career/model/career-item-fields";
import {
  CAREER_SECTIONS,
  CAREER_SECTION_CATEGORIES,
  CAREER_SECTION_ORDER,
  groupByCareerSection,
} from "~/features/career/model/career-sections";

test("every kind can be added from the menu, and saved with a title alone", () => {
  for (const kind of CAREER_SECTION_ORDER) {
    expect(CAREER_SECTION_CATEGORIES, kind).toContain(CAREER_SECTIONS[kind].category);
    expect(
      careerItemInputSchema.safeParse({ ...itemFormValues(kind), enTitle: "Title" }).success,
      kind,
    ).toBeTrue();
  }

  expect([...CAREER_SECTION_ORDER].sort()).toEqual(
    (Object.keys(CAREER_SECTIONS) as (typeof CAREER_SECTION_ORDER)[number][]).sort(),
  );
});

test("a course asks for its number, a certification for its credential", () => {
  const credentialLabel = (kind: "certification" | "course") =>
    sharedItemFields(kind).find(({ name }) => name === "credentialId")?.label;

  expect(credentialLabel("course")).toBe("Course number");
  expect(credentialLabel("certification")).toBe("Credential ID or patent number");
});

test("sections follow the order of a resume and leave empty kinds out", () => {
  const sections = groupByCareerSection([{ kind: "language" }, { kind: "education" }]);

  expect(sections.map(({ kind }) => kind)).toEqual(
    CAREER_SECTION_ORDER.filter((kind) => kind === "language" || kind === "education"),
  );
});
