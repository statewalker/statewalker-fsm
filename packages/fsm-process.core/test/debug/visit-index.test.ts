// The visit index (statewalker-fsm#235): the visits open in an instance just before a stamp, read
// from a checkpoint near it instead of the instance's whole log, the same as folding every entry.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { filesRunStore, manualClock } from "../../src/core/index.ts";
import { createVisitIndex, visitsOf } from "../../src/debug/index.ts";
import { createHistory, createStamper, type HistoryEntry } from "../../src/history/index.ts";

const actor = { kind: "person" as const, id: "me" };

/** Root `P` enters `A`, loops in `A` `rounds` times, moves to `B`, then ends. */
function entriesOf(stamp: () => string, rounds: number, instance = "root"): HistoryEntry[] {
  const out: HistoryEntry[] = [
    {
      stamp: stamp(),
      type: "start",
      instance,
      process: "P",
      hash: "h",
      variables: {},
      actor,
    },
    {
      stamp: stamp(),
      type: "step",
      instance,
      step: 0,
      event: "*",
      visits: { P: 1, A: 1 },
      source: "start",
      from: [],
      to: ["P", "A"],
    },
  ];
  for (let i = 0; i < rounds; i++) {
    out.push({
      stamp: stamp(),
      type: "step",
      instance,
      step: i + 1,
      event: "again",
      visits: { A: i + 2 },
      source: "trigger",
      from: ["P", "A"],
      to: ["P", "A"],
    });
  }
  out.push({
    stamp: stamp(),
    type: "step",
    instance,
    step: rounds + 1,
    event: "next",
    visits: { B: 1 },
    source: "trigger",
    from: ["P", "A"],
    to: ["P", "B"],
  });
  out.push({ stamp: stamp(), type: "end", instance, status: "completed" } as HistoryEntry);
  return out;
}

/** A history whose chunk reads are counted. */
function setup(chunkEntries = 4) {
  const files = new MemFilesApi();
  const reads: string[] = [];
  const store = filesRunStore(files);
  const counted = {
    ...store,
    files: new Proxy(files, {
      get(target, prop, receiver) {
        if (prop === "read") {
          return (path: string, options?: unknown) => {
            reads.push(path);
            return target.read(path, options as never);
          };
        }
        return Reflect.get(target, prop, receiver);
      },
    }),
  };
  const history = createHistory(counted, { chunkEntries });
  const stamp = createStamper(manualClock(Date.UTC(2026, 0, 1)));
  return { history, stamp, reads };
}

async function write(history: ReturnType<typeof createHistory>, entries: HistoryEntry[]) {
  const writer = history.writer("r1", entries[0].instance);
  for (const e of entries) await writer.append(e);
}

/** The visits open just before `stamp`, folding every entry before it. */
const openByFolding = (entries: HistoryEntry[], stamp: string) =>
  visitsOf(entries.filter((e) => e.stamp < stamp)).filter((v) => v.to === undefined);

describe("the visit index", () => {
  it("gives the visits open just before any stamp, as folding every entry before it does", async () => {
    const { history, stamp } = setup();
    const entries = entriesOf(stamp, 30);
    await write(history, entries);
    const index = createVisitIndex(history, { every: 5 });
    // Out of order: later stamps first, then earlier ones (served from the checkpoints).
    const stamps = [...entries.map((e) => e.stamp), "9999"];
    for (const at of [...stamps].reverse().concat(stamps)) {
      expect(await index.openBefore("r1", "root", at)).toEqual(openByFolding(entries, at));
    }
  });

  it("reads from the checkpoint nearest the stamp, not from the instance's first entry", async () => {
    const { history, stamp, reads } = setup(4);
    const entries = entriesOf(stamp, 200);
    await write(history, entries);
    const index = createVisitIndex(history, { every: 8 });
    const end = entries[entries.length - 1].stamp;
    await index.openBefore("r1", "root", end);
    const chunks = Math.ceil(entries.length / 4);
    reads.length = 0;
    // The open visits in the middle, then near the end again: a chunk or two each.
    const middle = entries[120].stamp;
    expect(await index.openBefore("r1", "root", middle)).toEqual(openByFolding(entries, middle));
    expect(await index.openBefore("r1", "root", entries[190].stamp)).toEqual(
      openByFolding(entries, entries[190].stamp),
    );
    expect(reads.length).toBeLessThanOrEqual(8);
    expect(reads.length).toBeLessThan(chunks / 4);
  });

  it("reads nothing again for an instance that ended before the stamp", async () => {
    const { history, stamp, reads } = setup(4);
    const entries = entriesOf(stamp, 20, "root.1");
    await write(history, entries);
    const index = createVisitIndex(history);
    const later = "9999";
    expect(await index.openBefore("r1", "root.1", later)).toEqual([]);
    reads.length = 0;
    expect(await index.openBefore("r1", "root.1", later)).toEqual([]);
    expect(reads).toEqual([]);
  });

  it("names an instance's process from its start entry, read once", async () => {
    const { history, stamp, reads } = setup(4);
    await write(history, entriesOf(stamp, 10, "root.2"));
    const index = createVisitIndex(history);
    expect(await index.processOf("r1", "root.2")).toBe("P");
    reads.length = 0;
    expect(await index.processOf("r1", "root.2")).toBe("P");
    expect(reads).toEqual([]);
    expect(await index.processOf("r1", "root.9")).toBeUndefined();
  });

  it("follows a live instance as its log grows", async () => {
    const { history, stamp } = setup(4);
    const entries = entriesOf(stamp, 12);
    await write(history, entries.slice(0, 8));
    const index = createVisitIndex(history, { every: 3 });
    const at = (i: number) => entries[i].stamp;
    expect(await index.openBefore("r1", "root", "9999")).toEqual(
      openByFolding(entries.slice(0, 8), "9999"),
    );
    const writer = history.writer("r1", "root");
    for (const e of entries.slice(8)) await writer.append(e);
    expect(await index.openBefore("r1", "root", "9999")).toEqual(openByFolding(entries, "9999"));
    expect(await index.openBefore("r1", "root", at(5))).toEqual(openByFolding(entries, at(5)));
  });
});

describe("the visit index asked twice at once", () => {
  it("folds each instance once: concurrent questions give what folding every entry gives", async () => {
    const { history, stamp } = setup(5);
    const entries = entriesOf(stamp, 60);
    await write(history, entries);
    // Readers that yield at different paces, so two folds of one instance interleave.
    let reader = 0;
    const slow = {
      async *entries(run: string, instance: string, since?: string) {
        const pace = reader++ % 2 === 0 ? 0 : 2;
        for await (const e of history.entries(run, instance, since)) {
          await new Promise((r) => setTimeout(r, pace));
          yield e;
        }
      },
    };
    const index = createVisitIndex(slow, { every: 3 });
    const end = "9999";
    const [a, b] = await Promise.all([
      index.openBefore("r1", "root", end),
      index.openBefore("r1", "root", entries[40].stamp),
    ]);
    expect(a).toEqual(openByFolding(entries, end));
    expect(b).toEqual(openByFolding(entries, entries[40].stamp));
    for (const e of entries) {
      expect(await index.openBefore("r1", "root", e.stamp)).toEqual(
        openByFolding(entries, e.stamp),
      );
    }
  });
});
