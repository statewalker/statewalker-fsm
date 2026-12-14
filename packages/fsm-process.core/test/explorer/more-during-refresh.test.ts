// `more` while a refresh is in flight (statewalker-fsm#231, the merge gate's finding on #254): the
// refresh that ends after it must not undo it, and it must not write an older list over a newer.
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
  it("is kept when a refresh in flight ends after it", async () => {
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
    // Live runs' requests are read through stateData: held while `gate` is set.
    let gate: Promise<void> | undefined;
    const gated: EngineApi = {
      ...api,
      as(actor) {
        const bound = api.as(actor);
        return {
          ...bound,
          stateData: async (run) => {
            // Only reads begun while the gate is set wait for it.
            const held = gate;
            await held;
            return bound.stateData(run);
          },
        };
      },
    };
    const explorer = createExplorer({ api: gated, engine, runsPage: 2 });
    const { port1, port2 } = new MessageChannel();
    const stop = explorer.connect(alice, port1);
    const client = new ClientStub("alice-explorer");
    client.connect(port2);
    const rows = () =>
      ((client.model("runs") as { runs?: Array<{ run: string }> } | undefined)?.runs ?? []).length;
    try {
      await until(() => rows() === 2, "the first page");
      let open!: () => void;
      gate = new Promise((resolve) => {
        open = resolve;
      });
      explorer.refresh();
      await new Promise((resolve) => setTimeout(resolve, 20));
      const next = (client.model("runs") as { page: { next: string } }).page.next;
      // The refresh is held reading requests; `more` comes while it is, with reads of its own.
      gate = undefined;
      const more = client.run("runs", { name: "more", context: { cursor: next } });
      await new Promise((resolve) => setTimeout(resolve, 20));
      open();
      expect((await more).accepted).toBe(true);
      await until(() => rows() === 4, "two pages");
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(rows()).toBe(4);
    } finally {
      stop();
      client.close();
      port1.close();
      port2.close();
      await explorer.close();
    }
  });
});
