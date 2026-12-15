import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// statewalker/statewalker-fsm#200: the view objects and their React mapping are local copies
// (src/view-objects here, src/view-renderer in fsm.process.view-shadcn), so no package or app of this
// workspace names statewalker-shared's view packages, which are not on npm, nor takes anything from
// the statewalker-shared repository itself (a git, link:, file: or tarball specifier). Packages of
// statewalker-shared that npm serves, by their @statewalker/shared-* names, may come in
// (#200: "on npm, or dropped"): the shadcn kit, @statewalker/ui.view.shadcn, brings
// @statewalker/shared-registry (statewalker/statewalker-fsm#363).
const repo = new URL("../../../../", import.meta.url).pathname;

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
