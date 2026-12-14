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
        `  else await ctx.files.remove("odd.txt");`,
        `}`,
        ``,
      ].join("\n"),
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
    for (const name of ["n.txt", "odd.txt"])
      files[`${s.instance}/${name}`] = await state.read(s.instance, name);
  }
  return { instances: state.instances, stamp: state.stamp, record: state.run, files };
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
