// A host runs the scenarios with its own process loader (workerd has no `import()` of code).
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { scenarios } from "../src/conformance/index.ts";
import { filesRunStore, importLoader } from "../src/core/index.ts";
import { nodeBundler } from "../src/node/index.ts";

describe("ScenarioHost.loader", () => {
  it("the engine scenarios load processes through the host's loader", async () => {
    const loaded: string[] = [];
    const scenario = scenarios.find((s) => s.name.startsWith("engine:"));
    expect(scenario).toBeDefined();
    await scenario?.run({
      bundler: nodeBundler(),
      runStore: () => filesRunStore(new MemFilesApi()),
      loader: (bundles) => {
        const inner = importLoader(async (hash) => bundles.get(hash));
        return {
          load(hash) {
            loaded.push(hash);
            return inner.load(hash);
          },
        };
      },
    });
    expect(loaded.length).toBeGreaterThan(0);
  });
});
