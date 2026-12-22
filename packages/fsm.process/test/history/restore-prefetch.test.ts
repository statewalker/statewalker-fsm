// A restore at a stamp fetches what a copy lacks below an alternative's branch point in one batch
// (statewalker-fsm#494), and that batch is what the restore reads (statewalker-fsm#521): at the
// end of a migration's act when the stamp falls inside one, with the blobs of large snapshot data,
// and without the snapshots of instances restored from a checkpoint. The blobs of large snapshot
// data come in a second batch: their names are in the snapshots.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { scenarios, setup, user } from "../../src/conformance/index.ts";
import { dataPath, filesRunStore, type RunStore, snapshotPath } from "../../src/core/index.ts";
import { createHistory, type HistoryEntry, type MigrateEntry } from "../../src/history/index.ts";
import type { RunRepositoryReader, RunVcs } from "../../src/history/repository.ts";
import { nodeBundler } from "../../src/node/index.ts";

/** A run repository adapter that records each prefetch batch and each read after the first one. */
function recordingVcs() {
  const vcs = webrunVcs({ reflog: false });
  const batches: Array<{ commit: string; paths: string[] }> = [];
  const reads: Array<{ commit: string; path: string }> = [];
  const wrap = (reader: RunRepositoryReader): RunRepositoryReader =>
    new Proxy(reader, {
      get(target, key) {
        if (key === "prefetch") {
          return async (commit: string, paths: readonly string[]) => {
            batches.push({ commit, paths: [...paths] });
            return target.prefetch?.(commit, paths);
          };
        }
        if (key === "read" || key === "open") {
          const f = Reflect.get(target, key) as (c: string, p: string, ...r: unknown[]) => unknown;
          return (commit: string, path: string, ...rest: unknown[]) => {
            if (batches.length) reads.push({ commit, path });
            return f.call(target, commit, path, ...rest);
          };
        }
        const value = Reflect.get(target, key);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
  const recording: RunVcs = {
    ...vcs,
    read: async (files, dir) => {
      const reader = await vcs.read(files, dir);
      return reader && wrap(reader);
    },
  };
  /** Reads after the first batch that it did not name. */
  const unbatched = () =>
    reads.filter((r) => !batches.some((b) => b.commit === r.commit && b.paths.includes(r.path)));
  const reset = () => {
    batches.length = 0;
    reads.length = 0;
  };
  return { vcs: recording, batches, reads, unbatched, reset };
}

const entriesOf = async (history: ReturnType<typeof createHistory>, run: string) => {
  const out: HistoryEntry[] = [];
  for await (const e of history.entries(run, "root")) out.push(e);
  return out;
};

const big = {
  "Big/process.json": `${JSON.stringify({ name: "Big", version: 1, description: "Big data." })}\n`,
  "Big/process.fsm.json": `${JSON.stringify({
    key: "Big",
    description: "Hold big data.",
    outcome: "Done.",
    transitions: [
      ["", "*", "Hold"],
      ["Hold", "again", "Hold"],
      ["Hold", "done", ""],
    ],
    states: [
      {
        key: "Hold",
        description: "Hold it.",
        outcome: "Held.",
        outputs: { variables: [{ name: "data", required: false }] },
        events: { again: "Again.", done: "Done." },
      },
    ],
  })}\n`,
  "Big/handlers/main/hold.ts": `export function Hold(ctx: any) {\n  ctx.variables.data = "${"d".repeat(10)}".repeat(30_000) + ctx.visit;\n}\n`,
  "Big/triggers/hold.ts": `import { observe } from "@statewalker/fsm.process/triggers";\nexport const Hold = observe({ watch: ["var:data"] }, (d) => ((d.get("state:visit") as number) < 3 ? "again" : undefined));\n`,
};

/** A run "b" of `Big` (its large variable moved to a blob), ended. */
async function bigRun(commitEntries?: number) {
  const s = await setup(
    { bundler: nodeBundler(), runStore: () => filesRunStore(new MemFilesApi()) },
    big,
    commitEntries ? { commitEntries } : {},
  );
  await s.engine.start({ process: s.hashes.get("Big") as string, actor: user, runId: "b" });
  await s.history.settled("b");
  return s.runStore;
}

describe("a restore's prefetch is what it reads (statewalker-fsm#521)", () => {
  it("inside a migration's act: one batch, at the act's end commit, with the file asked for", async () => {
    let store: RunStore | undefined;
    const scenario = scenarios.find((s) =>
      s.name.startsWith("migration: a restore inside a migration's writes"),
    );
    if (!scenario) throw new Error("no migration scenario");
    await scenario.run({
      bundler: nodeBundler(),
      runStore: () => {
        store = filesRunStore(new MemFilesApi());
        return store;
      },
    });
    if (!store) throw new Error("no run store");
    const recorded = recordingVcs();
    const history = createHistory(store, { vcs: recorded.vcs });
    const entries = await entriesOf(history, "r1");
    const migrate = entries.find((e): e is MigrateEntry => e.type === "migrate");
    if (!migrate) throw new Error("no migrate entry");
    const notes = dataPath("root", "notes.txt");
    const inside = await history.restore("r1", migrate.act.first, { also: [notes] });
    expect(new TextDecoder().decode(await inside.readFile(notes))).toBe("migrated from 1\n");
    expect(recorded.batches.length).toBe(1);
    expect(recorded.batches[0]?.commit).toBe(inside.commit);
    expect(recorded.unbatched()).toEqual([]);
  });

  it("the blobs of large snapshot data at the commit come in one more batch", async () => {
    const store = await bigRun(1);
    const recorded = recordingVcs();
    const history = createHistory(store, { vcs: recorded.vcs });
    const steps = (await entriesOf(history, "b")).filter((e) => e.type === "step");
    const state = await history.restore("b", steps[1]?.stamp as string);
    expect(String(state.instances[0]?.variables.data).length).toBe(300_001);
    expect(recorded.reads.some((r) => r.path.includes("/blobs/"))).toBe(true);
    // Their paths are known once the snapshots are read: the second batch holds them alone.
    expect(recorded.batches.length).toBe(2);
    expect(recorded.batches[1]?.paths.every((p) => p.includes("/blobs/"))).toBe(true);
    expect(recorded.unbatched()).toEqual([]);
  });

  it("the snapshots of instances restored from a checkpoint are not in the batch", async () => {
    const store = await bigRun();
    const recorded = recordingVcs();
    const history = createHistory(store, { vcs: recorded.vcs, restoreCheckpoints: 1 });
    const entries = await entriesOf(history, "b");
    const at = entries[entries.length - 1]?.stamp as string;
    const first = await history.restore("b", at);
    recorded.reset();
    // Again at the same stamp: from the checkpoint the first restore took.
    const again = await history.restore("b", at);
    expect(again.instances).toEqual(first.instances);
    expect(recorded.reads.map((r) => r.path)).not.toContain(snapshotPath("root"));
    expect(recorded.batches.flatMap((b) => b.paths)).not.toContain(snapshotPath("root"));
  });
});
