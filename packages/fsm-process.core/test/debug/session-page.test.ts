// A Debug session's view gives the instances in focus a page at a time (statewalker-fsm#279): an
// ended run's first attach reads the snapshots of that page (and of the picked instance) only,
// not every instance's; `total` is how many are in focus.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { until } from "../../src/conformance/api-scenarios.ts";
import { prepareShape, user } from "../../src/conformance/index.ts";
import { compareInstances, filesRunStore, type RunStore } from "../../src/core/index.ts";
import { createDebuggerViews, createEngineApi, runTree } from "../../src/debug/index.ts";
import { nodeBundler } from "../../src/node/index.ts";
import { ClientStub } from "../../src/view-objects/index.ts";

function countSnapshots(files: MemFilesApi) {
  const read = new Set<string>();
  const original = files.read.bind(files);
  files.read = ((p: string, o?: { start?: number; length?: number }) => {
    if (p.endsWith("/snapshot.json")) read.add(p);
    return original(p, o);
  }) as typeof files.read;
  return read;
}

describe("a Debug session's view on an ended run with many instances", () => {
  it("gives a page of the instances in focus, the picked one, and how many there are", async () => {
    const files = new MemFilesApi();
    const store: RunStore = filesRunStore(files);
    const { setup } = await prepareShape(
      { bundler: nodeBundler(), runStore: () => store },
      { runs: 1, width: 12, depth: 1, entries: 1 },
    );
    const whole = await setup.history.restore("scale-0");
    const ids = whole.instances.map((s) => s.instance).sort(compareInstances);
    const fresh = setup.another();
    const api = createEngineApi({
      engine: fresh.engine,
      history: fresh.history,
      sessionInstances: 5,
    });
    const snapshots = countSnapshots(files);
    const session = await api.attach(user, "scale-0", {
      picked: { instance: ids[11], state: whole.instances[1].process },
    });
    expect(session.total).toBe(13);
    expect(session.instances.map((i) => i.instance)).toEqual([...ids.slice(0, 5), ids[11]]);
    expect(session.instances).toEqual(
      whole.instances
        .filter((s) => [...ids.slice(0, 5), ids[11]].includes(s.instance))
        .map(({ stamp: _, ...s }) => s),
    );
    expect(snapshots.size).toBeLessThanOrEqual(6);

    const child = whole.instances.find((s) => s.instance !== "root")?.process as string;
    const focused = await api.updateSession(user, session.id, { focus: `process:${child}` });
    expect(focused.total).toBe(12);
    expect(focused.instances).toHaveLength(6);
    expect(focused.watches).toEqual([]);
  });
});

describe("the debugger's first open of an ended run with many instances", () => {
  it("reads a page of snapshots, draws the whole tree, and charts the root", async () => {
    const files = new MemFilesApi();
    const store: RunStore = filesRunStore(files);
    const { setup } = await prepareShape(
      { bundler: nodeBundler(), runStore: () => store },
      { runs: 1, width: 12, depth: 1, entries: 1 },
    );
    const whole = await setup.history.restore("scale-0");
    const fresh = setup.another();
    const api = createEngineApi({
      engine: fresh.engine,
      history: fresh.history,
      sessionInstances: 3,
    });
    const views = createDebuggerViews(api);
    const snapshots = countSnapshots(files);
    const { port1, port2 } = new MessageChannel();
    const stop = await views.connect({ run: "scale-0" }, user, port1);
    const client = new ClientStub("debugger");
    client.connect(port2);
    try {
      await until(
        () => (client.model("tree") as { tree?: unknown } | undefined)?.tree != null,
        "the tree",
      );
      expect(snapshots.size).toBeLessThanOrEqual(3);
      const all = whole.instances.map(({ stamp: _, ...i }) => i);
      const tree = (client.model("tree") as { tree: unknown }).tree;
      expect(tree).toEqual(JSON.parse(JSON.stringify(runTree(all))));
      const chart = client.model("chart") as { instances: Array<{ instance: string }> };
      expect(chart.instances.map((i) => i.instance)).toEqual(["root"]);
      // The watches panel is told it shows a page of the instances in focus.
      const watches = client.model("watches") as { page?: { shown: number; total: number } };
      expect(watches.page).toEqual({ shown: 3, total: 13 });
    } finally {
      stop();
      client.close();
      port1.close();
      port2.close();
    }
  });
});
