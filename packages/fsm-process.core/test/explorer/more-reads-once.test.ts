// `more` lists the runs once (statewalker-fsm#256): it read the list for its floor, then the refresh
// it asks read it again; each list revalidates the run index (10,000 entries on Node: 1.4 s a More).
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { alice, apiSetup, grantsPolicy, until } from "../../src/conformance/api-scenarios.ts";
import { greetingLibrary } from "../../src/conformance/explorer-scenarios.ts";
import { filesRunStore } from "../../src/core/index.ts";
import type { EngineApi } from "../../src/debug/index.ts";
import { createExplorer } from "../../src/explorer/index.ts";
import { nodeBundler } from "../../src/node/index.ts";
import { ClientStub } from "../../src/view-objects/index.ts";

describe("the runs surface's more", () => {
  it("lists the runs once", async () => {
    const host = { bundler: nodeBundler(), runStore: async () => filesRunStore(new MemFilesApi()) };
    const { api, bundles, engine, clock } = await apiSetup(
      host,
      greetingLibrary(),
      grantsPolicy({ alice: ["*"] }),
    );
    await api.publish(alice, bundles);
    for (const runId of ["p1", "p2", "p3", "p4", "p5"]) {
      clock.advance(1000);
      await api.start(alice, { process: "Greeting", runId, parameters: { name: runId, times: 1 } });
    }
    let lists = 0;
    const counted: EngineApi = {
      ...api,
      as(actor) {
        const bound = api.as(actor);
        return {
          ...bound,
          runs: () => {
            lists++;
            return bound.runs();
          },
        };
      },
    };
    const explorer = createExplorer({ api: counted, engine, runsPage: 2 });
    const { port1, port2 } = new MessageChannel();
    const stop = explorer.connect(alice, port1);
    const client = new ClientStub("alice-explorer");
    client.connect(port2);
    const rows = () =>
      ((client.model("runs") as { runs?: Array<{ run: string }> } | undefined)?.runs ?? []).length;
    try {
      await until(() => rows() === 2, "the first page");
      await new Promise((resolve) => setTimeout(resolve, 50));
      const next = (client.model("runs") as { page: { next: string } }).page.next;
      lists = 0;
      expect((await client.run("runs", { name: "more", context: { cursor: next } })).accepted).toBe(
        true,
      );
      await until(() => rows() === 4, "two pages");
      expect(lists).toBe(1);
    } finally {
      stop();
      client.close();
      port1.close();
      port2.close();
      await explorer.close();
    }
  });
});
