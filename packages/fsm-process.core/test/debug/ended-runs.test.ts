// What is computed of ended runs, once (statewalker-fsm#236): only for a run the index says ended
// and no engine still advances (children may outlive the root: the run is live until they end).
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { createEndedRuns } from "../../src/debug/index.ts";
import type { RunIndexEntry } from "../../src/history/index.ts";
import { writeIndexEntry } from "../../src/history/run-files.ts";

const entry = (status: RunIndexEntry["status"], commit = "c1"): RunIndexEntry => ({
  run: "r1",
  process: "P",
  hash: "h",
  pinned: ["h"],
  owner: { kind: "person", id: "a" },
  status,
  startedAt: 1,
  stamp: "s",
  commit,
});

describe("ended runs", () => {
  it("computes once per key and commit for a run that ended", async () => {
    const files = new MemFilesApi();
    await writeIndexEntry(files, entry("completed"));
    const ended = createEndedRuns(files);
    let computed = 0;
    const compute = async () => ++computed;
    expect(await ended.memo("r1", "k", compute)).toBe(1);
    expect(await ended.memo("r1", "k", compute)).toBe(1);
    await writeIndexEntry(files, entry("completed", "c2"));
    expect(await ended.memo("r1", "k", compute)).toBe(2);
  });

  it("computes every time while the run runs, or an engine still advances it", async () => {
    const files = new MemFilesApi();
    await writeIndexEntry(files, entry("running"));
    let live = true;
    const ended = createEndedRuns(files, { live: () => live });
    let computed = 0;
    const compute = async () => ++computed;
    await ended.memo("r1", "k", compute);
    await ended.memo("r1", "k", compute);
    expect(computed).toBe(2);
    // The root ended (the index says so) while its children still run.
    await writeIndexEntry(files, entry("completed"));
    await ended.memo("r1", "k", compute);
    await ended.memo("r1", "k", compute);
    expect(computed).toBe(4);
    live = false;
    await ended.memo("r1", "k", compute);
    await ended.memo("r1", "k", compute);
    expect(computed).toBe(5);
  });
});
