// Repacking run repositories (statewalker-fsm#414): a run's commits leave loose objects (one stored
// file each); the history packs a run's loose objects every `repack.every` commits and once at the
// run's end (before it is archived), each repack admitted by `repack.pace` at a cost in commits.
// Every restore reads as without, and archive and reload too.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { setup, user } from "../../src/conformance/index.ts";
import { fanLibrary } from "../../src/conformance/spawn-scenarios.ts";
import {
  createEngine,
  filesRunStore,
  type RunFiles,
  runFolder,
  singleUserPolicy,
} from "../../src/core/index.ts";
import {
  createHistory,
  type History,
  type HistoryOptions,
  REPACK_AT_END,
  REPACK_MAX_OBJECTS,
  REPACK_OBJECTS_PER_COMMIT,
  type RunVcs,
} from "../../src/history/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

/** A finished fan-out run `r1` of six children, a run commit about every entry. */
async function finishedRun(
  options: Pick<HistoryOptions, "repack">,
  vcs: RunVcs = webrunVcs({ reflog: false }),
) {
  const s = await setup(
    { bundler: nodeBundler(), runStore: () => filesRunStore(new MemFilesApi()) },
    fanLibrary(),
  );
  const archive = new MemFilesApi();
  const history = createHistory(s.runStore, {
    vcs,
    archive: { files: archive },
    commitEntries: 1,
    // A short run's end repacks only from `atEnd` loose objects: here from any.
    repack: options.repack === false ? false : { atEnd: 0, ...options.repack },
  });
  const engine = createEngine({
    ...s.engine.ports,
    policy: singleUserPolicy(user),
    extensions: [history.extension],
  });
  const handle = await engine.start({
    process: s.hashes.get("Fan") as string,
    actor: user,
    parameters: { items: ["a", "b", "c", "d", "e", "f"], prefix: "p" },
    runId: "r1",
  });
  await handle.finished;
  await history.settled("r1");
  return { ...s, history };
}

/** The run's loose objects and packs: its stored files of git objects. */
async function objectFiles(files: RunFiles) {
  const objects = `${runFolder("r1")}/.git/objects`;
  let loose = 0;
  let packs = 0;
  for await (const e of files.list(objects, { recursive: true })) {
    if (e.kind !== "file") continue;
    if (/\/[0-9a-f]{2}\/[0-9a-f]{38}$/.test(e.path)) loose++;
    if (e.path.endsWith(".pack")) packs++;
  }
  return { loose, packs };
}

async function commitCount(files: RunFiles) {
  const repo = await webrunVcs().read(files, runFolder("r1"));
  let n = 0;
  for await (const _ of repo?.log() ?? []) n++;
  return n;
}

async function everyRestore(history: History, run: string) {
  const stamps = (await history.page(run)).entries.map((e) => e.stamp);
  const out: string[] = [];
  for (const at of [...stamps, undefined]) {
    const state = await history.restore(run, at);
    out.push(JSON.stringify({ stamp: state.stamp, instances: state.instances }));
  }
  return out;
}

describe("a run repository's repack", () => {
  it("leaves loose objects without it, and none at the run's end with it", async () => {
    const without = await finishedRun({ repack: false });
    const loose = await objectFiles(without.runStore.files);
    expect(loose.loose).toBeGreaterThan(100);
    expect(loose.packs).toBe(0);

    const s = await finishedRun({});
    expect(await objectFiles(s.runStore.files)).toEqual({ loose: 0, packs: 1 });
    expect(await commitCount(s.runStore.files)).toBe(await commitCount(without.runStore.files));
    expect(await everyRestore(s.history, "r1")).toEqual(await everyRestore(without.history, "r1"));
  });

  it("leaves a short run's few loose objects at its end, under `atEnd` (REPACK_AT_END by default)", async () => {
    const short = await finishedRun({ repack: { atEnd: REPACK_AT_END } });
    expect((await objectFiles(short.runStore.files)).loose).toBeGreaterThan(100);
    expect(REPACK_AT_END).toBe(1_000);
    const s = await finishedRun({ repack: { atEnd: 100 } });
    expect(await objectFiles(s.runStore.files)).toEqual({ loose: 0, packs: 1 });
  });

  it("repacks every 2 commits while the run goes on, each admitted by `pace` at its cost", async () => {
    const costs: number[] = [];
    const s = await finishedRun({
      repack: {
        every: 2,
        pace: (cost) => {
          costs.push(cost);
          return undefined;
        },
      },
    });
    const commits = await commitCount(s.runStore.files);
    expect(commits).toBeGreaterThan(4);
    // a repack every 2 commits while it ran, and one at its end: each a pack of its own
    expect(costs.length).toBeGreaterThanOrEqual(Math.floor(commits / 2));
    expect(await objectFiles(s.runStore.files)).toEqual({ loose: 0, packs: costs.length });
    // each costs its commits (2), or one per REPACK_OBJECTS_PER_COMMIT objects when more
    const loose = await objectFiles((await finishedRun({ repack: false })).runStore.files);
    const total = costs.reduce((a, b) => a + b, 0);
    expect(costs.slice(0, -1).every((c) => c >= 2)).toBe(true);
    expect(total).toBeGreaterThanOrEqual(commits);
    expect(total).toBeGreaterThanOrEqual(Math.ceil(loose.loose / REPACK_OBJECTS_PER_COMMIT));
  });

  it("repacks once `objects` are loose, however few the commits", async () => {
    const costs: number[] = [];
    const s = await finishedRun({
      repack: { every: 1_000, objects: 30, pace: (cost) => void costs.push(cost) },
    });
    // repacks while it ran, besides the one at its end
    expect(costs.length).toBeGreaterThan(1);
    expect(await objectFiles(s.runStore.files)).toEqual({ loose: 0, packs: costs.length });
  });

  it("waits for the pacer: a repack goes on once `pace` resolves", async () => {
    const waits: Array<() => void> = [];
    let paced = 0;
    const s = finishedRun({
      repack: {
        every: 2,
        pace: () => {
          paced++;
          return new Promise<void>((resolve) => {
            waits.push(resolve);
            // a host begins the next slice on a later event
            setTimeout(() => waits.shift()?.(), 1);
          });
        },
      },
    });
    const { runStore } = await s;
    expect(paced).toBeGreaterThan(1);
    expect(await objectFiles(runStore.files)).toEqual({ loose: 0, packs: paced });
  });

  it("lets a commit stand when its repack fails, tells `onError`, and repacks later", async () => {
    const vcs = webrunVcs({ reflog: false });
    let calls = 0;
    const errors: string[] = [];
    const failingOnce: RunVcs = {
      ...vcs,
      open: async (files, dir) => {
        const repo = await vcs.open(files, dir);
        const repack = repo.repack?.bind(repo);
        return {
          ...repo,
          repack: (options) => {
            if (calls++ === 0) return Promise.reject(new Error("the store refused a write"));
            return repack?.(options) ?? Promise.resolve(undefined);
          },
        };
      },
    };
    const s = await finishedRun(
      { repack: { every: 2, onError: (error, run) => errors.push(`${run}: ${error}`) } },
      failingOnce,
    );
    expect(errors).toEqual(["r1: Error: the store refused a write"]);
    expect(calls).toBeGreaterThan(1);
    expect((await s.history.record("r1"))?.status).toBe("completed");
    expect(await objectFiles(s.runStore.files)).toMatchObject({ loose: 0 });
  });

  it("packs at the run's end what a failed repack left, counted under `atEnd`", async () => {
    const vcs = webrunVcs({ reflog: false });
    let calls = 0;
    const failingFirst: RunVcs = {
      ...vcs,
      open: async (files, dir) => {
        const repo = await vcs.open(files, dir);
        const repack = repo.repack?.bind(repo);
        return {
          ...repo,
          repack: (options) => {
            if (calls++ === 0) return Promise.reject(new Error("the store refused a write"));
            return repack?.(options) ?? Promise.resolve(undefined);
          },
        };
      },
    };
    // the first repack is due at 80 objects and fails; the run writes fewer than 80 more, and
    // its end needs 100 loose: only with what the failed one left
    const s = await finishedRun(
      { repack: { every: 1_000, objects: 80, atEnd: 100, onError: () => {} } },
      failingFirst,
    );
    expect(calls).toBe(2);
    expect(await objectFiles(s.runStore.files)).toMatchObject({ loose: 0 });
  });

  it("repacks again once `objects` more are written after a failed repack, never at each commit", async () => {
    const vcs = webrunVcs({ reflog: false });
    const at: number[] = [];
    let written = () => 0;
    const failingFirst: RunVcs = {
      ...vcs,
      open: async (files, dir) => {
        const repo = await vcs.open(files, dir);
        const repack = repo.repack?.bind(repo);
        written = () => repo.objectsWritten?.() ?? 0;
        return {
          ...repo,
          repack: (options) => {
            at.push(written());
            if (at.length === 1) return Promise.reject(new Error("the store refused a write"));
            return repack?.(options) ?? Promise.resolve(undefined);
          },
        };
      },
    };
    await finishedRun(
      { repack: { every: 1_000_000, objects: 30, atEnd: 1_000_000, onError: () => {} } },
      failingFirst,
    );
    // the second comes once 30 more objects are written after the failure, not at the next commit
    expect(at.length).toBeGreaterThanOrEqual(2);
    expect(at[1] - at[0]).toBeGreaterThanOrEqual(30);
  });

  it("does not repack the same objects again when a full repack removed none", async () => {
    const vcs = webrunVcs({ reflog: false });
    let calls = 0;
    const stuck: RunVcs = {
      ...vcs,
      open: async (files, dir) => ({
        ...(await vcs.open(files, dir)),
        repack: async () => {
          calls++;
          return { objects: REPACK_MAX_OBJECTS, looseRemoved: 0, more: true };
        },
      }),
    };
    const s = await finishedRun({ repack: { every: 2 } }, stuck);
    // one pass for each repack due: every 2 commits, and at the end
    const commits = await commitCount(s.runStore.files);
    expect(calls).toBeLessThanOrEqual(Math.floor(commits / 2) + 1);
  });

  it("archives and reloads a repacked run to the same history", async () => {
    const s = await finishedRun({ repack: { every: 2 } });
    const before = await everyRestore(s.history, "r1");
    await s.history.archive("r1");
    await s.history.reload("r1");
    expect(await everyRestore(s.history, "r1")).toEqual(before);
  });
});
