// A restore reads its instances several at once (statewalker-fsm#247): one by one, the debugger's
// first open of a run with 1,110 sub-processes in OPFS waited seconds for its restore.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { prepareShape } from "../../src/conformance/index.ts";
import { filesRunStore, type RunStore } from "../../src/core/index.ts";
import { createHistory } from "../../src/history/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

/** A run store whose instance files (snapshots, logs) count the reads in flight. */
function counted(files: MemFilesApi) {
  const reads = { now: 0, most: 0 };
  const read = files.read.bind(files);
  files.read = ((p: string, o?: { start?: number; length?: number }) => {
    if (!p.includes("/instances/")) return read(p, o);
    return (async function* () {
      reads.most = Math.max(reads.most, ++reads.now);
      try {
        await new Promise((resolve) => setTimeout(resolve, 0));
        yield* read(p, o);
      } finally {
        reads.now--;
      }
    })();
  }) as typeof files.read;
  return reads;
}

describe("a run's restore", () => {
  it("reads its instances several at once", async () => {
    const files = new MemFilesApi();
    const store: RunStore = filesRunStore(files);
    await prepareShape(
      { bundler: nodeBundler(), runStore: () => store },
      { runs: 1, width: 24, depth: 1, entries: 1 },
    );
    const history = createHistory(store, { vcs: webrunVcs({ reflog: false }) });
    const whole = await history.restore("scale-0");
    expect(whole.instances).toHaveLength(25);
    const reads = counted(files);
    const again = await createHistory(store, { vcs: webrunVcs({ reflog: false }) }).restore(
      "scale-0",
    );
    expect(again.instances).toEqual(whole.instances);
    expect(reads.most).toBeGreaterThan(8);
  });
});
