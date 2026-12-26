import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, join, resolve } from "node:path";

const projectRoot = resolve(import.meta.dir, "../../..");
const sourceRoot = join(projectRoot, "src");
const featureRoot = join(sourceRoot, "features");

function filesUnder(directory: string, suffix: string) {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(suffix))
    .map((entry) => join(entry.parentPath, entry.name));
}

function sourceFiles(directory: string) {
  return [...filesUnder(directory, ".ts"), ...filesUnder(directory, ".tsx")];
}

function source(file: string) {
  return readFileSync(file, "utf8");
}

describe("application architecture", () => {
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
      expect(contents, route).not.toContain(".repository.server");
      expect(contents, route).not.toContain(".service.server");
      expect(contents, route).not.toContain("~/core/lib/db/");
      expect(contents, route).not.toMatch(/loader:\s*(?:async\s*)?\(/);
      expect(contents, route).not.toMatch(/from\s+["'][^"']+\/pages\//);
    }
  });

  test("server routes delegate request handling", () => {
    const routes = filesUnder(join(sourceRoot, "routes"), ".ts");

    for (const route of routes) {
      const contents = source(route);
      expect(contents.split("\n").length, route).toBeLessThanOrEqual(20);
      expect(contents, route).not.toContain("~/core/lib/db/");
      expect(contents, route).not.toContain(".repository.server");
      expect(contents, route).not.toContain(".service.server");
    }
  });

  test("page loaders use controllers instead of persistence", () => {
    const loaders = filesUnder(featureRoot, ".loader.ts");

    expect(loaders.length).toBeGreaterThanOrEqual(8);
    for (const loader of loaders) {
      const contents = source(loader);
      expect(contents, loader).not.toContain(".repository.server");
      expect(contents, loader).not.toContain(".service.server");
      expect(contents, loader).not.toContain("~/core/lib/db/");
    }
  });

  test("feature pages never bypass the application API", () => {
    const pages = filesUnder(featureRoot, ".page.tsx");

    for (const page of pages) {
      const contents = source(page);
      expect(contents, page).not.toContain(".repository.server");
      expect(contents, page).not.toContain(".service.server");
      expect(contents, page).not.toContain("~/core/lib/db/");
    }
  });

  test("domain modules stay at the root of their owning feature", () => {
    const modules = {
      account: "account",
      applications: "application",
      career: "career",
      dashboard: "dashboard",
      documents: "document",
      onboarding: "onboarding",
      opportunities: "opportunity",
      profile: "profile",
    } as const;

    for (const [feature, module] of Object.entries(modules)) {
      const directory = join(featureRoot, feature);
      expect(existsSync(join(directory, `${module}.contracts.ts`)), feature).toBeTrue();
      expect(existsSync(join(directory, `${module}.functions.ts`)), feature).toBeTrue();
      expect(existsSync(join(directory, `${module}.repository.server.ts`)), feature).toBeTrue();
      expect(existsSync(join(directory, `${module}.service.server.ts`)), feature).toBeTrue();
    }
  });

  test("feature services depend on repositories instead of the database", () => {
    const services = filesUnder(featureRoot, ".service.server.ts");

    expect(services.length).toBeGreaterThanOrEqual(8);
    for (const service of services) {
      const contents = source(service);
      expect(contents, service).toContain(".repository.server");
      expect(contents, service).not.toContain("~/core/lib/db/");
    }
  });

  test("repositories remain bounded by a single domain concern", () => {
    const repositories = filesUnder(featureRoot, ".repository.server.ts");

    expect(repositories.length).toBeGreaterThanOrEqual(10);
    for (const repository of repositories)
      expect(source(repository).split("\n").length, repository).toBeLessThanOrEqual(550);
  });

  test("layers point down: app, features, core, design system", () => {
    const uiFiles = sourceFiles(join(sourceRoot, "core/ui"));

    expect(uiFiles.length).toBeGreaterThan(0);
    for (const file of uiFiles) {
      expect(source(file), file).not.toMatch(/["']~\/(?:app|features|routes)\//);
      expect(source(file), file).not.toMatch(/["']~\/core\/(?!ui\/)/);
    }

    for (const directory of ["components", "lib", "query"]) {
      for (const file of sourceFiles(join(sourceRoot, "core", directory))) {
        expect(source(file), file).not.toMatch(/["']~\/(?:app|features|routes)\//);
      }
    }

    for (const file of [...sourceFiles(featureRoot), ...sourceFiles(join(sourceRoot, "core"))]) {
      expect(source(file), file).not.toMatch(/["']~\/(?:app|routes)\//);
    }
  });

  test("the career library does not know the profiles that use it", () => {
    for (const file of sourceFiles(join(featureRoot, "career"))) {
      expect(source(file), file).not.toContain("~/features/profile/");
    }
  });

  test("colors come from the design tokens", () => {
    for (const file of [...sourceFiles(featureRoot), ...sourceFiles(join(sourceRoot, "app"))]) {
      expect(source(file), file).not.toMatch(
        /\b(?:bg|border|fill|ring|stroke|text)-(?:amber|blue|emerald|gray|green|indigo|neutral|red|rose|slate|violet|yellow|zinc)-\d/,
      );
    }
  });

  test("MCP is a core surface and its implementations are server-only", () => {
    expect(existsSync(join(featureRoot, "mcp"))).toBeFalse();
    expect(existsSync(join(featureRoot, "workspace"))).toBeFalse();

    const mcpFiles = filesUnder(join(sourceRoot, "core/mcp"), ".ts").filter(
      (file) => basename(file) !== "mcp.functions.ts",
    );
    expect(mcpFiles.length).toBeGreaterThanOrEqual(9);
    for (const file of mcpFiles) expect(file.endsWith(".server.ts"), file).toBeTrue();
  });
});
