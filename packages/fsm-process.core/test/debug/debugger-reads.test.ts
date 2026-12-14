// What one refresh of a Debug session reads (statewalker-fsm#235): the history window and the
// timeline read the window and the visits open at its start, never the run's whole history, and
// give what folding the whole history gives.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { chartLibrary } from "../../src/conformance/control-scenarios.ts";
import { filesRunStore, type RunStore } from "../../src/core/index.ts";
import { createEngineApi, timelineOf, windowOf } from "../../src/debug/index.ts";
import { createHistory, type HistoryEntry } from "../../src/history/index.ts";
import { engineFor, user } from "../helpers.ts";

/** `Count` loops `rounds` times in its `Loop` state, then ends. */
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

/** A run store whose log chunk reads are counted. */
function countedStore(): { store: RunStore; chunkReads: string[] } {
  const files = new MemFilesApi();
  const store = filesRunStore(files);
  const chunkReads: string[] = [];
  return {
    chunkReads,
    store: {
      ...store,
      files: new Proxy(store.files, {
        get(target, prop, receiver) {
          if (prop === "read") {
            return (path: string, options?: unknown) => {
              if (path.includes("/log/")) chunkReads.push(path);
              return target.read(path, options as never);
            };
          }
          return Reflect.get(target, prop, receiver);
        },
      }),
    },
  };
}

async function endedRun(rounds: number) {
  const { store, chunkReads } = countedStore();
  const history = createHistory(store, { vcs: webrunVcs({ reflog: false }), chunkEntries: 4 });
  const setup = await engineFor(countLibrary(rounds), {
    runStore: store,
    extensions: () => [history.extension],
  });
  const handle = await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
  await handle.finished;
  await history.settled("r1");
  const api = createEngineApi({ engine: setup.engine, history });
  const all = (await api.history(user, "r1")).entries;
  const chunks = new Set<string>();
  chunkReads.length = 0;
  await api.history(user, "r1");
  for (const path of chunkReads) chunks.add(path);
  chunkReads.length = 0;
  return { api, all, chunks: chunks.size, chunkReads };
}

/** One refresh of a Debug session's History and Timeline panels. */
async function refresh(api: ReturnType<typeof createEngineApi>, session: string) {
  const page = await api.historyWindow(user, session);
  const timeline = await api.timeline(user, session);
  return { page, timeline };
}

describe("a Debug session's refresh", () => {
  it("reads the window and the visits open at its start, not the whole history", async () => {
    const { api, all, chunks, chunkReads } = await endedRun(60);
    expect(chunks).toBeGreaterThan(20);
    const session = await api.attach(user, "r1", { window: { follow: true, limit: 5 } });
    chunkReads.length = 0;
    const first = await refresh(api, session.id);
    // The first refresh reads each chunk at most once (the visit index is built on the way).
    expect(chunkReads.length).toBeLessThanOrEqual(chunks + 4);
    const window = windowOf(all, { follow: true, limit: 5 });
    expect(first.page).toEqual(window);
    expect(first.timeline).toEqual({ ...timelineOf(all, window), groups: [] });
    chunkReads.length = 0;
    const again = await refresh(api, session.id);
    expect(again).toEqual(first);
    expect(chunkReads.length).toBeLessThanOrEqual(6);
  });

  it("reads a window after a stamp a page at a time, its timeline as of the window's end", async () => {
    const { api, all, chunkReads } = await endedRun(60);
    const since = all[40].stamp;
    const session = await api.attach(user, "r1", { window: { since, limit: 10 } });
    await refresh(api, session.id);
    chunkReads.length = 0;
    const { page, timeline } = await refresh(api, session.id);
    const window = windowOf(all, { since, limit: 10 });
    expect(page).toEqual(window);
    // Visits still open at the window's last entry are open in its timeline (no reading ahead).
    const upTo = all.filter((e) => e.stamp <= window.entries[window.entries.length - 1].stamp);
    expect(timeline).toEqual({ ...timelineOf(upTo, window), groups: [] });
    expect(chunkReads.length).toBeLessThanOrEqual(8);
  });

  it("narrows the window and the timeline to the process in focus", async () => {
    const { api, all } = await endedRun(12);
    const session = await api.attach(user, "r1", {
      focus: "process:Count",
      window: { follow: true, limit: 3 },
    });
    const { page, timeline } = await refresh(api, session.id);
    const window = windowOf(all, { follow: true, limit: 3 });
    expect(page).toEqual(window);
    expect(timeline).toEqual({ ...timelineOf(all, window), groups: [] });
    await api.updateSession(user, session.id, { focus: "process:Other" });
    expect(await refresh(api, session.id)).toEqual({
      page: { entries: [] },
      timeline: { visits: [], groups: [] },
    });
  });

  it("gives every entry to a window without a limit", async () => {
    const { api, all } = await endedRun(8);
    const session = await api.attach(user, "r1", { window: { follow: true } });
    const { page, timeline } = await refresh(api, session.id);
    expect(page.entries).toEqual(all as HistoryEntry[]);
    expect(timeline).toEqual({ ...timelineOf(all, { entries: all }), groups: [] });
  });
});
