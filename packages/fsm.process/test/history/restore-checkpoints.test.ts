// A restore at a stamp folds from the nearest snapshot checkpoint, not from the last run commit
// (statewalker-fsm#245): stepping back in a run of 1,000,000 entries folded everything since its
// last commit at every step. The checkpoints are taken in memory while a restore folds, every
// `restoreCheckpoints` entries of an instance; a restore from one gives what folding from the
// commit gives.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { chartLibrary } from "../../src/conformance/control-scenarios.ts";
import { filesRunStore, type RunStore, runFolder } from "../../src/core/index.ts";
import { createHistory, type RunState } from "../../src/history/index.ts";
import { restoreCheckpoints } from "../../src/history/restore-checkpoints.ts";
import { engineFor, user } from "../helpers.ts";

/** `Count` loops `rounds` times in `Loop`, writing `n.txt` on every visit and `odd.txt` on odd. */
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
      "handlers/main/loop.ts": [
        `export async function Loop(ctx: any) {`,
        `  await ctx.files.write("n.txt", "visit " + ctx.visit);`,
        `  if (ctx.visit % 2) await ctx.files.write("odd.txt", "odd " + ctx.visit);`,
        `  await ctx.files.write("f" + ctx.visit + ".txt", "file " + ctx.visit);`,
        `  if (ctx.visit % 3 === 0) await ctx.shared.write("s" + ctx.visit + ".txt", "shared " + ctx.visit);`,
        `  else await ctx.files.remove("odd.txt");`,
        `}`,
        ``,
      ].join("\n"),
      "triggers/loop.ts": [
        `import { observe } from "@statewalker/fsm.process/triggers";`,
        `export const Loop = observe({ watch: ["var:n"] }, (d) => {`,
        `  const n = ((d.get("var:n") as number) ?? 0) + 1;`,
        `  return n < ${rounds} ? { event: "again", assign: { n } } : { event: "done", assign: { n } };`,
        `});`,
        ``,
      ].join("\n"),
    },
  );
}

/** A run store counting the reads of log chunks. */
function countedStore() {
  const files = new MemFilesApi();
  const store = filesRunStore(files);
  const reads = { chunks: 0 };
  const counted: RunStore = {
    ...store,
    files: new Proxy(store.files, {
      get(target, prop, receiver) {
        if (prop === "read") {
          return (path: string, options?: unknown) => {
            if (path.includes("/log/")) reads.chunks++;
            return target.read(path, options as never);
          };
        }
        return Reflect.get(target, prop, receiver);
      },
    }),
  };
  return { store: counted, reads };
}

/** An ended run of `rounds` visits, committed only at its start and its end. */
async function endedRun(rounds: number) {
  const { store, reads } = countedStore();
  const options = { vcs: webrunVcs({ reflog: false }), chunkEntries: 4, logTimeout: 1e9 };
  const history = createHistory(store, options);
  const setup = await engineFor(countLibrary(rounds), {
    runStore: store,
    extensions: () => [history.extension],
  });
  const handle = await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
  await handle.finished;
  await history.settled("r1");
  const entries = [];
  for await (const e of history.entries("r1", "root")) entries.push(e);
  const fresh = () => createHistory(store, options);
  const checkpointed = createHistory(store, { ...options, restoreCheckpoints: 5 });
  return { entries, reads, fresh, checkpointed };
}

/** What a restore gives: its instances, its stamp, and each instance's data files. */
async function seen(state: RunState) {
  const files: Record<string, string | undefined> = {};
  for (const s of state.instances) {
    for (const name of ["n.txt", "odd.txt", "f3.txt", "f17.txt"]) {
      files[`${s.instance}/${name}`] = await state.read(s.instance, name);
    }
  }
  for (const name of ["s3.txt", "s18.txt"]) files[`shared/${name}`] = await state.readShared(name);
  return {
    instances: state.instances,
    stamp: state.stamp,
    record: state.run,
    shared: state.shared,
    files,
  };
}

describe("a restore at a stamp", () => {
  it("gives what folding from the commit gives, at every stamp, in any order", async () => {
    const { entries, fresh, checkpointed } = await endedRun(30);
    const stamps = entries.map((e) => e.stamp);
    const order = [...stamps.slice().reverse(), ...stamps.filter((_, i) => i % 3 === 0)];
    for (const at of order) {
      expect(await seen(await checkpointed.restore("r1", at))).toEqual(
        await seen(await fresh().restore("r1", at)),
      );
    }
  });

  it("folds from the nearest checkpoint once one is taken", async () => {
    const { entries, reads, checkpointed } = await endedRun(60);
    const late = entries[entries.length - 10].stamp;
    await checkpointed.restore("r1", late);
    reads.chunks = 0;
    await checkpointed.restore("r1", entries[entries.length - 40].stamp);
    // A checkpoint every 5 entries, chunks of 4: about two chunks, not the whole log.
    expect(reads.chunks).toBeLessThanOrEqual(4);
    expect(entries.length / 4).toBeGreaterThan(30);
  });
});

describe("a run's commits", () => {
  it("come every `commitEntries` entries as well as every `logTimeout` ms (statewalker-fsm#245)", async () => {
    // A run writing faster than a commit a minute left a step back folding everything since its
    // start: a run commit every 10,000 entries bounds it.
    const { store } = countedStore();
    const vcs = webrunVcs({ reflog: false });
    const history = createHistory(store, { vcs, logTimeout: 1e9, commitEntries: 50 });
    const setup = await engineFor(countLibrary(60), {
      runStore: store,
      extensions: () => [history.extension],
    });
    const handle = await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
    await handle.finished;
    await history.settled("r1");
    let entries = 0;
    for await (const _ of history.entries("r1", "root")) entries++;
    const repo = await vcs.read(store.files, runFolder("r1"));
    let commits = 0;
    for await (const _ of repo?.log() ?? []) commits++;
    // The start, the end, and one at least every 50 entries between.
    expect(commits).toBeGreaterThanOrEqual(Math.floor(entries / 50) + 1);
  });
});

describe("restore checkpoints", () => {
  it("keep each instance's shared writes once and its files as changes, not a copy per checkpoint", () => {
    // The merge gate's finding on #270: a copy of every shared write and file since the commit at
    // each checkpoint grew as the square of the log.
    const kept = restoreCheckpoints({ every: 1 });
    type Point = Parameters<typeof kept.add>[3];
    const shared: Point["shared"] = [];
    for (let i = 1; i <= 100; i++) {
      const stamp = `s${String(i).padStart(3, "0")}`;
      shared.push({
        type: "write",
        instance: "root",
        stamp,
        path: `p${i}`,
        content: "x",
        shared: true,
      } as never);
      kept.add("r", "c", "root", {
        stamp,
        snapshot: { instance: "root", stamp } as unknown as Point["snapshot"],
        files: [[`/data/f${i}`, `v${i}`]],
        shared,
      });
    }
    expect(kept.stats()).toEqual({ points: 100, sharedWrites: 100, files: 100 });
    const point = kept.before("r", "c", "root", "s050");
    expect(point?.stamp).toBe("s050");
    expect(point?.shared.map((w) => w.path)).toEqual(
      Array.from({ length: 50 }, (_, i) => `p${i + 1}`),
    );
    expect(point?.files).toEqual(
      Array.from({ length: 50 }, (_, i) => [`/data/f${i + 1}`, `v${i + 1}`]),
    );
  });
});

describe("restore checkpoints under a byte budget (statewalker-fsm#412)", () => {
  type Point = Parameters<ReturnType<typeof restoreCheckpoints>["add"]>[3];
  const point = (i: number, size: number): Point => ({
    stamp: `s${String(i).padStart(4, "0")}`,
    snapshot: { instance: "root", stamp: `s${i}` } as unknown as Point["snapshot"],
    files: [[`/data/f${i}`, "x".repeat(size)]],
    shared: [],
  });

  it("drop the least recently used commits first, and keep what they hold within the budget", () => {
    const kept = restoreCheckpoints({ every: 1, bytes: 70_000 });
    for (let i = 1; i <= 4; i++) kept.add("r", "c1", "root", point(i, 4_000));
    for (let i = 1; i <= 4; i++) kept.add("r", "c2", "root", point(i, 4_000));
    expect(kept.bytes()).toBeLessThanOrEqual(70_000);
    expect(kept.furthest("r", "c2", "root")).toBe("s0004");
    // c1 then used again: c2 is the least recently used
    expect(kept.before("r", "c1", "root", "s0004")).toBeDefined();
    for (let i = 1; i <= 4; i++) kept.add("r", "c3", "root", point(i, 4_000));
    expect(kept.bytes()).toBeLessThanOrEqual(70_000);
    expect(kept.before("r", "c2", "root", "s0004")).toBeUndefined();
    expect(kept.before("r", "c1", "root", "s0004")?.stamp).toBe("s0004");
    expect(kept.before("r", "c3", "root", "s0004")?.stamp).toBe("s0004");
  });

  it("stop adding checkpoints of a commit once it alone fills the budget; those kept stay whole", () => {
    const kept = restoreCheckpoints({ every: 1, bytes: 20_000 });
    for (let i = 1; i <= 20; i++) kept.add("r", "c", "root", point(i, 2_000));
    const bytes = kept.bytes();
    const { points } = kept.stats();
    expect(bytes).toBeLessThanOrEqual(20_000);
    expect(points).toBeGreaterThan(0);
    expect(points).toBeLessThan(20);
    // the furthest checkpoint kept gives every file up to it
    const furthest = kept.furthest("r", "c", "root") as string;
    const got = kept.before("r", "c", "root", "s9999");
    expect(got?.stamp).toBe(furthest);
    expect(got?.files.length).toBe(points);
  });

  it("keep today's behaviour without a budget", () => {
    const kept = restoreCheckpoints({ every: 1 });
    for (let i = 1; i <= 50; i++) kept.add("r", "c", "root", point(i, 2_000));
    expect(kept.stats().points).toBe(50);
  });

  it("a restore under a tiny budget gives what folding from the commit gives", async () => {
    const { entries, fresh, store } = await endedRunWithStore(30);
    const budgeted = createHistory(store, {
      vcs: webrunVcs({ reflog: false }),
      chunkEntries: 4,
      logTimeout: 1e9,
      restoreCheckpoints: 5,
      restoreCheckpointBytes: 2_000,
    });
    const stamps = entries.map((e) => e.stamp);
    for (const at of [...stamps.slice().reverse(), ...stamps.filter((_, i) => i % 4 === 0)]) {
      expect(await seen(await budgeted.restore("r1", at))).toEqual(
        await seen(await fresh().restore("r1", at)),
      );
    }
  });
});

/** `endedRun`, with its store. */
async function endedRunWithStore(rounds: number) {
  const { store } = countedStore();
  const options = { vcs: webrunVcs({ reflog: false }), chunkEntries: 4, logTimeout: 1e9 };
  const history = createHistory(store, options);
  const setup = await engineFor(countLibrary(rounds), {
    runStore: store,
    extensions: () => [history.extension],
  });
  const handle = await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
  await handle.finished;
  await history.settled("r1");
  const entries = [];
  for await (const e of history.entries("r1", "root")) entries.push(e);
  return { entries, store, fresh: () => createHistory(store, options) };
}

describe("restore checkpoints refused by the budget (merge gate of statewalker-fsm#429)", () => {
  type Point = Parameters<ReturnType<typeof restoreCheckpoints>["add"]>[3];
  const at = (stamp: string, files: Array<[string, string]>): Point => ({
    stamp,
    snapshot: { instance: "root", stamp } as unknown as Point["snapshot"],
    files,
    shared: [],
  });

  it("keep no later checkpoint of an instance once one was refused: a kept one never misses changes", () => {
    const kept = restoreCheckpoints({ every: 1, bytes: 20_000 });
    // The caller's pattern: each point holds the files written since the previous `add` call.
    kept.add("r", "c", "root", at("s1", [["/big", "x".repeat(10)]]));
    kept.add("r", "c", "root", at("s2", [["/big", "B".repeat(15_000)]])); // over the budget
    kept.add("r", "c", "root", at("s3", [["/small", "y"]])); // would fit, but misses s2's /big
    const point = kept.before("r", "c", "root", "s9");
    expect(point?.stamp).toBe("s1");
    expect(kept.furthest("r", "c", "root")).toBe("s1");
  });

  it("a restore of a file written once, larger than what is left of the budget, gives what folding gives", async () => {
    const { store } = countedStore();
    const options = { vcs: webrunVcs({ reflog: false }), chunkEntries: 4, logTimeout: 1e9 };
    const history = createHistory(store, options);
    const library = chartLibrary(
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
        "handlers/main/loop.ts": [
          `export async function Loop(ctx: any) {`,
          `  if (ctx.visit === 6) await ctx.files.write("big.txt", "B".repeat(20000));`,
          `  await ctx.files.write("n.txt", "visit " + ctx.visit);`,
          `}`,
          ``,
        ].join("\n"),
        "triggers/loop.ts": [
          `import { observe } from "@statewalker/fsm.process/triggers";`,
          `export const Loop = observe({ watch: ["var:n"] }, (d) => {`,
          `  const n = ((d.get("var:n") as number) ?? 0) + 1;`,
          `  return n < 30 ? { event: "again", assign: { n } } : { event: "done", assign: { n } };`,
          `});`,
          ``,
        ].join("\n"),
      },
    );
    const setup = await engineFor(library, {
      runStore: store,
      extensions: () => [history.extension],
    });
    const handle = await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
    await handle.finished;
    await history.settled("r1");
    const entries = [];
    for await (const e of history.entries("r1", "root")) entries.push(e);
    const last = entries[entries.length - 3].stamp;
    for (const bytes of [8_000, 20_000, 30_000, 44_000]) {
      const budgeted = createHistory(store, {
        ...options,
        restoreCheckpoints: 5,
        restoreCheckpointBytes: bytes,
      });
      await budgeted.restore("r1", last); // takes the checkpoints
      for (const e of entries) {
        const want = await (await createHistory(store, options).restore("r1", e.stamp)).read(
          "root",
          "big.txt",
        );
        const got = await (await budgeted.restore("r1", e.stamp)).read("root", "big.txt");
        expect(got?.length, `${bytes} bytes, at ${e.stamp}`).toBe(want?.length);
      }
    }
  });
});

describe("restore checkpoints whose commit was dropped during a fold", () => {
  type Point = Parameters<ReturnType<typeof restoreCheckpoints>["add"]>[3];
  const at = (stamp: string, files: Array<[string, string]>): Point => ({
    stamp,
    snapshot: { instance: "root", stamp } as unknown as Point["snapshot"],
    files,
    shared: [],
  });

  it("keep no point whose changes start after a checkpoint that is gone", () => {
    const kept = restoreCheckpoints({ every: 1, commits: 1 });
    kept.add("r", "c1", "root", at("s1", [["/a", "1"]]), null);
    // Another restore, of another commit, drops c1 while c1's fold goes on.
    kept.add("r", "c2", "root", at("s1", [["/b", "1"]]), null);
    // c1's fold adds its next point: its files are the changes since s1, which is gone.
    kept.add("r", "c1", "root", at("s2", [["/c", "2"]]), "s1");
    kept.add("r", "c1", "root", at("s3", [["/d", "3"]]), "s2");
    expect(kept.before("r", "c1", "root", "s9")).toBeUndefined();
    // A fold from the commit again starts a track of its own.
  });

  it("keep a point that follows the last kept one", () => {
    const kept = restoreCheckpoints({ every: 1 });
    kept.add("r", "c", "root", at("s1", [["/a", "1"]]), null);
    kept.add("r", "c", "root", at("s2", [["/b", "2"]]), "s1");
    expect(kept.before("r", "c", "root", "s9")?.files).toEqual([
      ["/a", "1"],
      ["/b", "2"],
    ]);
  });
});
