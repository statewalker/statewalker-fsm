import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as main from "../src/index.ts";

// The view objects and their React renderer are statewalker/webrun-views' packages
// (statewalker/statewalker-root#800), not copies here: `@statewalker/webrun-views` for the engine,
// `@statewalker/webrun-views-react` for fsm.process.view-shadcn, which keeps only its shadcn look.
// No package or app of this workspace names statewalker-shared's view packages, which were never
// published, nor takes anything from the statewalker-shared repository itself (a git, link:, file:
// or tarball specifier). Packages of statewalker-shared that npm serves, by their
// @statewalker/shared-* names, may come in: the shadcn kit, @statewalker/ui.view.shadcn, brings
// @statewalker/shared-registry (statewalker/statewalker-fsm#363), and webrun-views brings
// @statewalker/shared-baseclass.
const repo = new URL("../../../", import.meta.url).pathname;

/** The workspace files that declare or resolve dependencies. */
function manifests(): string[] {
  const files = ["package.json", "pnpm-workspace.yaml", "pnpm-lock.yaml"];
  for (const group of ["packages", "apps"]) {
    for (const name of readdirSync(join(repo, group))) {
      for (const file of ["package.json", "tsconfig.json", "modules.json", "build.mjs"]) {
        if (existsSync(join(repo, group, name, file))) files.push(join(group, name, file));
      }
    }
  }
  return files;
}

describe("no statewalker-shared view packages", () => {
  it("no manifest, tsconfig, module manifest, build script or lockfile names them", () => {
    const named = manifests().filter((file) =>
      /@statewalker\/shared-views|statewalker-shared/.test(readFileSync(join(repo, file), "utf8")),
    );
    expect(named).toEqual([]);
  });
});

describe("the view objects", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

  it("come from @statewalker/webrun-views, with no ./views entry of the engine's own", () => {
    expect(pkg.dependencies["@statewalker/webrun-views"]).toBeDefined();
    expect(pkg.exports["./views"]).toBeUndefined();
    expect(existsSync(new URL("../src/view-objects", import.meta.url))).toBe(false);
  });

  it("are not re-exported by the main entry", () => {
    for (const name of ["ClientStub", "ViewHub", "ViewObject", "serve", "defineViewType", "ui"]) {
      expect(main, name).not.toHaveProperty(name);
    }
  });
});
