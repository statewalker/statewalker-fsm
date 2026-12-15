import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkModuleGraph, type ModuleManifest, readSources } from "./module-graph/check.ts";

const root = new URL("..", import.meta.url).pathname;
const manifest: ModuleManifest = JSON.parse(readFileSync(`${root}modules.json`, "utf8"));
const pkg = JSON.parse(readFileSync(`${root}package.json`, "utf8"));

const fixtureManifest: ModuleManifest = {
  modules: {
    low: { path: "src/low", imports: [], dependencies: ["dep-a"] },
    high: { path: "src/high", imports: ["low"], dependencies: [] },
    host: { path: "src/host", imports: ["low"], dependencies: [], node: true },
  },
};

describe("module graph", () => {
  it("the package's imports follow its module manifest", () => {
    const issues = checkModuleGraph(manifest, readSources(root), {
      packageDependencies: Object.keys(pkg.dependencies ?? {}),
    });
    expect(issues).toEqual([]);
  });

  it("every module of the manifest has an index.ts", () => {
    const sources = readSources(root);
    for (const [name, m] of Object.entries(manifest.modules)) {
      const index = m.path.endsWith(".ts") ? m.path : `${m.path}/index.ts`;
      expect(sources[index], name).toBeTypeOf("string");
    }
  });

  it("passes a fixture that follows the manifest", () => {
    const issues = checkModuleGraph(fixtureManifest, {
      "src/low/index.ts": `import { x } from "dep-a";\nexport * from "./impl.ts";`,
      "src/low/impl.ts": `export const y = 1;`,
      "src/high/index.ts": `import type { y } from "../low/index.ts";\nexport const z = 2;`,
      "src/host/index.ts": `import { readFile } from "node:fs/promises";\nimport "../low/index.ts";`,
    });
    expect(issues).toEqual([]);
  });

  it("fails on an edge the manifest does not list", () => {
    const issues = checkModuleGraph(fixtureManifest, {
      "src/low/index.ts": `import { z } from "../high/index.ts";`,
      "src/high/index.ts": `export const z = 2;`,
    });
    expect(issues).toEqual([
      expect.objectContaining({
        file: "src/low/index.ts",
        kind: "edge",
        specifier: "../high/index.ts",
      }),
    ]);
  });

  it("fails on an import that bypasses a module's index", () => {
    const issues = checkModuleGraph(fixtureManifest, {
      "src/low/index.ts": `export * from "./impl.ts";`,
      "src/low/impl.ts": `export const y = 1;`,
      "src/high/index.ts": `export { y } from "../low/impl.ts";`,
    });
    expect(issues).toEqual([expect.objectContaining({ file: "src/high/index.ts", kind: "index" })]);
  });

  it("fails on an npm dependency the module does not list", () => {
    const issues = checkModuleGraph(fixtureManifest, {
      "src/high/index.ts": `import x from "dep-a/sub";\nconst y = await import("@scope/b");`,
    });
    expect(issues.map((i) => [i.kind, i.specifier])).toEqual([
      ["dependency", "dep-a/sub"],
      ["dependency", "@scope/b"],
    ]);
  });

  it("fails on a listed dependency missing from package.json", () => {
    const issues = checkModuleGraph(
      fixtureManifest,
      { "src/low/index.ts": `import { x } from "dep-a";` },
      { packageDependencies: [] },
    );
    expect(issues).toEqual([expect.objectContaining({ kind: "package", specifier: "dep-a" })]);
  });

  it("fails on node: imports outside node modules", () => {
    const issues = checkModuleGraph(fixtureManifest, {
      "src/low/index.ts": `import { join } from "node:path";\nexport { join };`,
    });
    expect(issues).toEqual([expect.objectContaining({ kind: "node", specifier: "node:path" })]);
  });

  // A dynamic import of one of the package's own modules makes the bundler cut that module into a
  // chunk of its own, which then imports back from the chunks that hold its dependencies: the
  // built package threw at load (statewalker-fsm#339). Import it statically instead.
  it("fails on a dynamic import of the package's own modules", () => {
    const issues = checkModuleGraph(fixtureManifest, {
      "src/low/index.ts": `export const y = 1;`,
      "src/low/impl.ts": `export const run = async () => (await import("./index.ts")).y;`,
      "src/high/index.ts": `export const z = async () => (await import("../low/index.ts")).y;`,
    });
    expect(issues.map((i) => [i.kind, i.file, i.specifier])).toEqual([
      ["dynamic", "src/low/impl.ts", "./index.ts"],
      ["dynamic", "src/high/index.ts", "../low/index.ts"],
    ]);
  });

  it("ignores import-like text inside strings", () => {
    const issues = checkModuleGraph(fixtureManifest, {
      "src/low/index.ts": 'const text = `import * as m from "lodash"`;\nexport { text };',
    });
    expect(issues).toEqual([]);
  });

  it("fails on a file that belongs to no module", () => {
    const issues = checkModuleGraph(fixtureManifest, { "src/stray.ts": `export {};` });
    expect(issues).toEqual([expect.objectContaining({ kind: "unlisted", file: "src/stray.ts" })]);
  });
});
