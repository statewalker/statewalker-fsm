// Each instance's open visits at every run commit (statewalker-fsm#246): the debugger's first
// timeline of a long run folds from the last one before its window, not from the instance's first
// entry, and gives what folding the whole history gives.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { chartLibrary } from "../../src/conformance/control-scenarios.ts";
import { filesRunStore, type RunStore } from "../../src/core/index.ts";
import { createEngineApi, timelineOf, windowOf } from "../../src/debug/index.ts";
import { createHistory } from "../../src/history/index.ts";
import {
  readVisitCheckpoints,
  writeVisitCheckpoints,
} from "../../src/history/visit-checkpoints.ts";
import { engineFor, user } from "../helpers.ts";

/** `Count` loops `rounds` times in `Loop`, inside `Main`, then ends. */
function countLibrary(rounds: number) {
  return chartLibrary(
    "Count",
    {
      transitions: [
        ["", "*", "Loop"],
        ["Loop", "again", "Loop"],
        ["Loop", "done", ""],
      ],
      states: [
        {
          key: "Loop",
          outputs: { variables: [{ name: "n", description: "The count." }] },
          events: { again: "Once more.", done: "Counted." },
        },
      ],
    },
    {
      "triggers/loop.ts": [
        `import { observe } from "@statewalker/fsm-process.core/triggers";`,
        `export const Loop = observe({ watch: ["var:n"] }, (d) => {`,
        `  const n = ((d.get("var:n") as number) ?? 0) + 1;`,
        `  return n < ${rounds} ? { event: "again", assign: { n } } : { event: "done", assign: { n } };`,
        `});`,
        ``,
      ].join("\n"),
    },
  );
}

describe("visit checkpoints", () => {
  it("read back what the commits wrote, in stamp order per instance; nothing when absent", async () => {
    const files = new MemFilesApi();
    expect(await readVisitCheckpoints(files, "r1")).toEqual(new Map());
    const visit = (state: string, from: string, depth: number) => ({
      instance: "root",
      state,
      visit: 1,
      depth,
      from,
      start: Date.UTC(2026, 0, 1),
    });
    const open = [
      visit("P", "20260101T000000000Z-000001", 0),
      visit("A", "20260101T000000000Z-000002", 1),
    ];
    await writeVisitCheckpoints(files, "r1", "20260101T000000000Z-000009", [
      { instance: "root", stamp: "20260101T000000000Z-000009", open },
    ]);
    await writeVisitCheckpoints(files, "r1", "20260101T000000000Z-000003", [
      { instance: "root", stamp: "20260101T000000000Z-000003", open: open.slice(0, 1) },
    ]);
    expect(await readVisitCheckpoints(files, "r1")).toEqual(
      new Map([
        [
          "root",
          [
            { stamp: "20260101T000000000Z-000003", open: open.slice(0, 1) },
            { stamp: "20260101T000000000Z-000009", open },
          ],
        ],
      ]),
    );
  });

  it("never take a line stamped after the commit that holds it (merge gate on #284)", async () => {
    const files = new MemFilesApi();
    await writeVisitCheckpoints(files, "r1", "20260101T000000000Z-000005", [
      { instance: "root", stamp: "20260101T000000000Z-000004", open: [] },
      { instance: "root.1", stamp: "20260101T000000000Z-000007", open: [] },
    ]);
    expect([...(await readVisitCheckpoints(files, "r1")).keys()]).toEqual(["root"]);
  });

  it("let a first timeline fold from the last commit before its window", async () => {
    const files = new MemFilesApi();
    const store: RunStore = filesRunStore(files);
    const options = {
      vcs: webrunVcs({ reflog: false }),
      chunkEntries: 4,
      logTimeout: 1e9,
      commitEntries: 40,
    };
    const history = createHistory(store, options);
    const setup = await engineFor(countLibrary(120), {
      runStore: store,
      extensions: () => [history.extension],
    });
    const handle = await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
    await handle.finished;
    await history.settled("r1");
    const all = (await history.page("r1")).entries;
    const fresh = createHistory(store, options);
    const api = createEngineApi({ engine: setup.engine, history: fresh });
    const session = await api.attach(user, "r1", { window: { follow: true, limit: 5 } });
    await api.historyWindow(user, session.id);
    let chunks = 0;
    const read = files.read.bind(files);
    files.read = ((p: string, o?: { start?: number; length?: number }) => {
      if (p.includes("/log/")) chunks++;
      return read(p, o);
    }) as typeof files.read;
    const timeline = await api.timeline(user, session.id);
    const window = windowOf(all, { follow: true, limit: 5 });
    expect(timeline).toEqual({ ...timelineOf(all, window), groups: [] });
    // A commit every 40 entries, chunks of 4: about ten chunks, not the whole log.
    expect(all.length / 4).toBeGreaterThan(40);
    expect(chunks).toBeLessThanOrEqual(12);
  });
});
