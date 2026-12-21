// PROTOTYPE #415 (partial): how large commits+trees are next to the whole pack, for both shapes
// of run repository: a run with large files (the harness's large-run seed) and a long run of
// many small commits (an engine run committing every few entries). In-process, on Node: the
// original's repository served by serveRunGit, cloned by partialClone (filter=blob:none).
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { nodeRunStore } from "@statewalker/fsm.process/node";
import { it } from "vitest";
import { webrunVcs } from "../../../../packages/fsm.process/src/adapters/vcs/index.ts";
import {
  absentBlobsOf,
  countedFetch,
  partialClone,
  partialStats,
  prefetchBlobs,
  resetPartialStats,
  serveRunGit,
} from "../../../../packages/fsm.process/src/adapters/vcs/partial.ts";
import { seedShape } from "./seed.ts";

const MiB = 1024 * 1024;
function randomBytes(seed: number, size: number): Uint8Array {
  const out = new Uint8Array(size);
  const words = new Uint32Array(out.buffer, 0, size >>> 2);
  let x = (seed * 2 + 1) >>> 0;
  for (let i = 0; i < words.length; i++) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    words[i] = x >>> 0;
  }
  return out;
}

async function bigSeed(files: number, lfs: number) {
  const base = await seedShape({});
  const dir = await mkdtemp(join(tmpdir(), "q1-415-"));
  await cp(base.dir, dir, { recursive: true });
  const store = nodeRunStore(dir);
  let run = "";
  for await (const e of store.files.list("/runs")) if (e.kind === "directory") run = e.name;
  const repo = await webrunVcs({ reflog: false }).open(store.files, `/runs/${run}`);
  const paths: string[] = [];
  for (let i = 0; i < files; i++) {
    const p = `instances/root/data/large/${String(i).padStart(3, "0")}.bin`;
    await store.files.write(`/runs/${run}/${p}`, [randomBytes(i, 640 * 1024)]);
    paths.push(p);
  }
  for (let i = 0; i < lfs; i++) {
    const p = `instances/root/data/lfs/${i}.bin`;
    await store.files.write(`/runs/${run}/${p}`, [randomBytes(1000 + i, 6 * MiB)]);
    paths.push(p);
  }
  await repo.commit({ paths, message: "large files", time: Date.UTC(2026, 0, 1) });
  return { dir, run, cleanup: () => rm(dir, { recursive: true, force: true }) };
}

async function longSeed(entries: number) {
  const seed = await seedShape({ entries, files: 4 }, { commitEntries: 1 });
  let run = "";
  for await (const e of nodeRunStore(seed.dir).files.list("/runs"))
    if (e.kind === "directory") run = e.name;
  return { dir: seed.dir, run, cleanup: async () => {} };
}

async function measure(label: string, dir: string, run: string) {
  const store = nodeRunStore(dir);
  const files = store.files;
  const vcs = webrunVcs({ reflog: false });
  const repo = await vcs.read(files, `/runs/${run}`);
  let commits = 0;
  const log: Array<{ id: string; message: string }> = [];
  for await (const c of repo!.log()) {
    commits++;
    log.push(c);
  }
  // the bundle copy (today): its pack's bytes, and its LFS objects
  const b = await vcs.bundle!(files, `/runs/${run}`);
  let bundleBytes = 0;
  for await (const p of b.bundle) bundleBytes += p.length;
  let lfsBytes = 0;
  let lfsCount = 0;
  for await (const o of b.lfs ?? []) {
    lfsCount++;
    for await (const p of o.content) lfsBytes += p.length;
  }
  // the partial clone: commits and trees only
  resetPartialStats();
  const targetDir = await mkdtemp(join(tmpdir(), "q1-415-target-"));
  const target = nodeRunStore(targetDir).files;
  const url = `https://run-object/runs/${run}/git`;
  const fetchImpl = countedFetch(async (request: Request) => {
    const sub = new URL(request.url).pathname.replace(/^.*\/git\//, "");
    return serveRunGit(files as never, `/runs/${run}`, sub, request);
  });
  const t0 = performance.now();
  const cloned = await partialClone(target as never, `/runs/${run}`, url, fetchImpl);
  const cloneMs = performance.now() - t0;
  // what a restart at the run's middle stamp reads eagerly: head's and the parent's blobs
  const mid = log[Math.floor(log.length / 2)];
  const t1 = performance.now();
  const absent = await absentBlobsOf(target as never, `/runs/${run}`, [mid.id], {
    [log[0].id]: ["run.json"],
  });
  const prefetched = await prefetchBlobs(target as never, `/runs/${run}`, url, fetchImpl, absent);
  const prefetchMs = performance.now() - t1;
  const s = partialStats();
  const row = {
    label,
    commits,
    bundleMiB: +(bundleBytes / MiB).toFixed(2),
    lfs: `${lfsCount} / ${(lfsBytes / MiB).toFixed(1)} MiB`,
    cloneObjects: cloned.packObjects,
    cloneMiB: +(cloned.packBytes / MiB).toFixed(3),
    treesShare: `${((100 * cloned.packBytes) / bundleBytes).toFixed(1)}%`,
    cloneMs: Math.round(cloneMs),
    eagerBlobs: absent.length,
    eagerMiB: +(prefetched / MiB).toFixed(3),
    prefetchMs: Math.round(prefetchMs),
    subrequests: s.subrequests,
    receivedMiB: +(s.receivedBytes / MiB).toFixed(3),
  };
  console.log(`Q1 ${JSON.stringify(row)}`);
  await rm(targetDir, { recursive: true, force: true });
}

it("Q1: commits+trees vs the whole pack", async () => {
  const which = process.env.Q1 ?? "all";
  if (which === "all" || which === "big") {
    for (const [f, l] of [
      [8, 0],
      [40, 2],
      [160, 8],
    ]) {
      const s = await bigSeed(f, l);
      try {
        await measure(`big files ${f}x640KiB + ${l}x6MiB LFS`, s.dir, s.run);
      } finally {
        await s.cleanup();
      }
    }
  }
  if (which === "all" || which === "long") {
    for (const e of (process.env.Q1_ENTRIES ?? "5000,20000,80000").split(",").map(Number)) {
      const s = await longSeed(e);
      await measure(`long run ${e} entries`, s.dir, s.run);
    }
  }
}, 3_600_000);
