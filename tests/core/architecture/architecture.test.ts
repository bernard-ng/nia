import { describe, expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import { basename, join, resolve } from "node:path";

const projectRoot = resolve(import.meta.dir, "../../..");
const sourceRoot = join(projectRoot, "src");

function filesUnder(directory: string, suffix: string) {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(suffix))
    .map((entry) => join(entry.parentPath, entry.name));
}

function source(file: string) {
  return readFileSync(file, "utf8");
}

describe("workspace architecture", () => {
  test("tests stay in the centralized test tree", () => {
    const colocatedTests = [
      ...filesUnder(sourceRoot, ".test.ts"),
      ...filesUnder(sourceRoot, ".test.tsx"),
      ...filesUnder(sourceRoot, ".spec.ts"),
      ...filesUnder(sourceRoot, ".spec.tsx"),
    ];

    expect(colocatedTests).toEqual([]);
  });

  test("page routes stay small and contain wiring only", () => {
    const routes = filesUnder(join(sourceRoot, "routes"), ".tsx").filter(
      (file) => basename(file) !== "__root.tsx",
    );

    for (const route of routes) {
      const contents = source(route);
      expect(contents.split("\n").length, route).toBeLessThanOrEqual(25);
      expect(contents, route).not.toContain("/server/controllers/");
      expect(contents, route).not.toContain("/server/repositories/");
      expect(contents, route).not.toContain("~/core/lib/db/");
      expect(contents, route).not.toMatch(/loader:\s*(?:async\s*)?\(/);
      expect(contents, route).not.toMatch(/from\s+["'][^"']+\/pages\//);
    }
  });

  test("page loaders use controllers instead of persistence", () => {
    const loaders = filesUnder(join(sourceRoot, "features"), ".loader.ts");

    expect(loaders.length).toBeGreaterThanOrEqual(8);
    for (const loader of loaders) {
      const contents = source(loader);
      expect(contents, loader).not.toContain("/server/repositories/");
      expect(contents, loader).not.toContain("~/core/lib/db/");
    }
  });

  test("feature pages never bypass the application API", () => {
    const pages = filesUnder(join(sourceRoot, "features"), ".page.tsx");

    for (const page of pages) {
      const contents = source(page);
      expect(contents, page).not.toContain("/server/repositories/");
      expect(contents, page).not.toContain("~/core/lib/db/");
    }
  });

  test("application services depend on domain repositories", () => {
    const services = filesUnder(
      join(sourceRoot, "features/workspace/server/application/services"),
      ".server.ts",
    );

    for (const service of services) {
      const contents = source(service);
      expect(contents, service).toContain("/repositories/");
      expect(contents, service).not.toContain("workspace.repository.server");
      expect(contents, service).not.toContain("~/core/lib/db/");
    }
  });

  test("repositories remain bounded by a single domain concern", () => {
    const repositories = filesUnder(
      join(sourceRoot, "features/workspace/server/repositories"),
      ".server.ts",
    );

    expect(repositories.length).toBeGreaterThanOrEqual(8);
    for (const repository of repositories)
      expect(source(repository).split("\n").length, repository).toBeLessThanOrEqual(550);
  });
});
