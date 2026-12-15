// The run's summary of ended instances (statewalker-fsm#247): one file per run commit where
// instances ended, each instance's last logged stamp; a whole-run restore learns from it which
// instances ended, so the debugger's first window and timeline skip their logs.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { prepareShape } from "../../src/conformance/index.ts";
import { filesRunStore, type RunStore } from "../../src/core/index.ts";
import { readEndedInstances, writeEndedInstances } from "../../src/history/ended-instances.ts";
import { createHistory } from "../../src/history/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

describe("the ended-instances summary", () => {
  it("reads back what the commits wrote, the newest stamp of each instance, nothing when absent", async () => {
    const files = new MemFilesApi();
    expect(await readEndedInstances(files, "r1")).toEqual(new Map());
    await writeEndedInstances(files, "r1", "s0002", [
      { instance: "root.1", stamp: "s0001", status: "completed" },
      { instance: "root.2", stamp: "s0002", status: "failed" },
    ]);
    await writeEndedInstances(files, "r1", "s0005", [
      { instance: "root.1", stamp: "s0004", status: "completed" },
      { instance: "root", stamp: "s0005", status: "completed" },
    ]);
    expect(await readEndedInstances(files, "r1")).toEqual(
      new Map([
        ["root.1", { instance: "root.1", stamp: "s0004", status: "completed" }],
        ["root.2", { instance: "root.2", stamp: "s0002", status: "failed" }],
        ["root", { instance: "root", stamp: "s0005", status: "completed" }],
      ]),
    );
  });

  it("never takes a line stamped after the commit that holds it (merge gate on #284)", async () => {
    // An instance that ends while a commit is being saved: an alternative branched between the
    // two checks the commit's files out, and the line would end there an instance still running.
    const files = new MemFilesApi();
    await writeEndedInstances(files, "r1", "s0005", [
      { instance: "root.1", stamp: "s0004", status: "completed" },
      { instance: "root.2", stamp: "s0007", status: "completed" },
    ]);
    expect([...(await readEndedInstances(files, "r1")).keys()]).toEqual(["root.1"]);
  });

  it("is written by the run's commits and teaches a whole-run restore each ended instance's last entry", async () => {
    const files = new MemFilesApi();
    const store: RunStore = filesRunStore(files);
    await prepareShape(
      { bundler: nodeBundler(), runStore: () => store },
      { runs: 1, width: 6, depth: 1, entries: 1 },
    );
    const history = createHistory(store, { vcs: webrunVcs({ reflog: false }) });
    const restored = await history.restore("scale-0");
    const last = new Map<string, string>();
    for (const { instance } of restored.instances) {
      for await (const entry of history.entries("scale-0", instance))
        last.set(instance, entry.stamp);
    }
    expect(history.endedInstances("scale-0")).toEqual(last);
    expect(last.size).toBe(7);
  });

  it("names each ended instance's process, definition and parent, as its start did (#279)", async () => {
    const files = new MemFilesApi();
    const store: RunStore = filesRunStore(files);
    await prepareShape(
      { bundler: nodeBundler(), runStore: () => store },
      { runs: 1, width: 3, depth: 1, entries: 1 },
    );
    const history = createHistory(store, { vcs: webrunVcs({ reflog: false }) });
    const restored = await history.restore("scale-0");
    const summary = await readEndedInstances(files, "scale-0");
    for (const s of restored.instances) {
      expect(summary.get(s.instance)).toMatchObject({
        instance: s.instance,
        status: s.status,
        process: s.process,
        hash: s.hash,
        ...(s.parent ? { parent: s.parent } : {}),
      });
    }
    expect(summary.size).toBe(4);
  });
});
