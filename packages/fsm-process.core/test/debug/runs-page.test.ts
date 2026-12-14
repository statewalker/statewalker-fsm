// The engine API's newest runs a page at a time (statewalker-fsm#231): the run index read by its
// time-sortable names, each run checked against `run.read`.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { alice, apiSetup, bob, grantsPolicy, until } from "../../src/conformance/api-scenarios.ts";
import { greetingLibrary } from "../../src/conformance/explorer-scenarios.ts";
import { filesRunStore } from "../../src/core/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

describe("the engine API's runs page", () => {
  it("gives the newest runs the actor may read, a page at a time", async () => {
    const policy = grantsPolicy({ alice: ["*"], bob: ["process.start"] });
    const host = { bundler: nodeBundler(), runStore: async () => filesRunStore(new MemFilesApi()) };
    const { api, bundles, clock } = await apiSetup(host, greetingLibrary(), policy);
    await api.publish(alice, bundles);
    for (const runId of ["p1", "p2", "p3", "p4", "p5"]) {
      clock.advance(1000);
      await api.start(alice, { process: "Greeting", runId, parameters: { name: runId, times: 1 } });
    }
    await until(async () => (await api.runs(alice)).length === 5, "five runs indexed");
    const first = await api.runsPage(alice, { limit: 2 });
    expect(first.runs.map((r) => r.run)).toEqual(["p5", "p4"]);
    expect(first.total).toBe(5);
    const second = await api.runsPage(alice, { limit: 2, before: first.next });
    expect(second.runs.map((r) => r.run)).toEqual(["p3", "p2"]);
    const shown = await api.runsPage(alice, { limit: 2, through: second.next });
    expect(shown.runs.map((r) => r.run)).toEqual(["p5", "p4", "p3", "p2"]);
    expect((await api.runsPage(bob, { limit: 2 })).runs).toEqual([]);
  });
});
