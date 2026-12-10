// The Vitest wrapper of the runner-neutral conformance suite: every scenario becomes a test.
import { readFileSync } from "node:fs";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { type Scenario, scenarios } from "../src/conformance/index.ts";
import { filesRunStore } from "../src/core/index.ts";
import { nodeBundler } from "../src/node/index.ts";

describe("conformance suite", () => {
  it("exports scenarios with unique names", () => {
    expect(scenarios.length).toBeGreaterThan(0);
    const names = scenarios.map((s: Scenario) => s.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("does not depend on Vitest", () => {
    const manifest = JSON.parse(readFileSync(new URL("../modules.json", import.meta.url), "utf8"));
    expect(manifest.modules.conformance.dependencies).not.toContain("vitest");
  });

  for (const scenario of scenarios) {
    it(scenario.name, () =>
      scenario.run({ bundler: nodeBundler(), runStore: () => filesRunStore(new MemFilesApi()) }),
    );
  }
});
