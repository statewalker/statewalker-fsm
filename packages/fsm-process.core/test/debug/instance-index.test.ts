// The run's instance index (statewalker-fsm#279): the run tree and the timeline's groups of an
// ended run come from its ended-instances summary, without reading every instance's snapshot; a
// restore of chosen instances at the run's end reads only theirs.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { prepareShape, user } from "../../src/conformance/index.ts";
import { filesRunStore, type RunStore } from "../../src/core/index.ts";
import { createEngineApi, runTree } from "../../src/debug/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

/** The instances whose snapshot a read reached. */
function countSnapshots(files: MemFilesApi) {
  const read = new Set<string>();
  const original = files.read.bind(files);
  files.read = ((p: string, o?: { start?: number; length?: number }) => {
    if (p.endsWith("/snapshot.json")) read.add(p);
    return original(p, o);
  }) as typeof files.read;
  return read;
}

async function endedTree(width: number) {
  const files = new MemFilesApi();
  const store: RunStore = filesRunStore(files);
  const { setup } = await prepareShape(
    { bundler: nodeBundler(), runStore: () => store },
    { runs: 1, width, depth: 1, entries: 1 },
  );
  return { files, setup };
}

describe("the instance index", () => {
  it("gives an ended run's tree from its summary, reading no snapshot", async () => {
    const { files, setup } = await endedTree(12);
    const whole = await setup.history.restore("scale-0");
    const fresh = setup.another();
    const api = createEngineApi({ engine: fresh.engine, history: fresh.history });
    const all = whole.instances.map(({ stamp: _, ...i }) => i);
    const expand = runTree(all).groups.map((g) => g.key);
    expect(expand).toHaveLength(1);
    const snapshots = countSnapshots(files);
    const tree = await api.runTree(user, "scale-0", { expand, limit: 5 });
    expect(snapshots.size).toBe(0);
    expect(tree).toEqual(runTree(all, { expand, limit: 5 }));
  });

  it("restores chosen instances at the run's end, reading theirs only", async () => {
    const { files, setup } = await endedTree(12);
    const whole = await setup.history.restore("scale-0");
    const fresh = setup.another();
    const snapshots = countSnapshots(files);
    const some = await fresh.history.restoreInstances("scale-0", ["root", "root.3"]);
    expect(some.map((s) => s.instance)).toEqual(["root", "root.3"]);
    expect(some).toEqual(whole.instances.filter((s) => ["root", "root.3"].includes(s.instance)));
    expect(snapshots.size).toBeLessThanOrEqual(2);
  });
});
