// Repacking run repositories (statewalker-fsm#414): a run's loose objects (one stored file each),
// listed from the loose store, are streamed by webrun-vcs's `writePack` into the pack set's
// `install` (no pack held in memory), then their loose copies are removed; a reader opened before
// finds them in the new pack. Every commit reads as before; native git reads the repository.
import { spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { NodeFilesApi } from "@statewalker/webrun-files-node";
import { afterEach, describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import type { RunFiles } from "../../src/core/index.ts";
import type { RunRepository } from "../../src/history/index.ts";

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const T0 = Date.UTC(2026, 0, 1);

/** Stored files below `dir`: what a run repository costs its store (a SQL row each on a DO). */
async function storedFiles(files: RunFiles, dir: string) {
  let n = 0;
  for await (const e of files.list(dir, { recursive: true })) if (e.kind === "file") n++;
  return n;
}

/** `count` commits of three files each, in two instance folders. */
async function commits(files: RunFiles, repo: RunRepository, count: number, from = 0) {
  const ids: string[] = [];
  for (let i = from; i < from + count; i++) {
    const paths = [`instances/root.${i % 2}/data/a.txt`, `instances/root.${i % 2}/data/b.txt`];
    for (const p of paths) await files.write(`/runs/r1/${p}`, [encoder.encode(`${p} ${i}`)]);
    ids.push(await repo.commit({ paths, message: `c${i}`, time: T0 + i * 1000 }));
  }
  return ids;
}

async function readsOf(repo: RunRepository, ids: string[]) {
  const out: Array<string | undefined> = [];
  for (const id of ids) {
    for (const p of ["instances/root.0/data/a.txt", "instances/root.1/data/b.txt"]) {
      const bytes = await repo.read(id, p);
      out.push(bytes && decoder.decode(bytes));
    }
  }
  return out;
}

const dirs: string[] = [];
afterEach(async () => {
  for (const dir of dirs.splice(0)) await rm(dir, { recursive: true, force: true });
});

describe("a run repository's repack", () => {
  it("packs its loose objects: far fewer stored files, every commit reads the same", async () => {
    const files = new MemFilesApi();
    const repo = await webrunVcs({ reflog: false }).open(files, "/runs/r1");
    const ids = await commits(files, repo, 40);
    const before = await storedFiles(files, "/runs/r1/.git");
    const reads = await readsOf(repo, ids);

    const stats = await repo.repack?.();
    expect(stats?.objects).toBeGreaterThan(40 * 4);
    expect(stats?.looseRemoved).toBe(stats?.objects);
    const after = await storedFiles(files, "/runs/r1/.git");
    expect(before).toBeGreaterThan(160);
    expect(after).toBeLessThan(10);
    expect(await readsOf(repo, ids)).toEqual(reads);
    // A reader opened afresh reads the packed repository too.
    const reader = await webrunVcs().read(files, "/runs/r1");
    expect(await readsOf(reader as RunRepository, ids)).toEqual(reads);
  });

  it("packs only the loose objects: a second repack packs the new commits' alone, the first pack stays", async () => {
    const files = new MemFilesApi();
    const repo = await webrunVcs({ reflog: false }).open(files, "/runs/r1");
    const ids = await commits(files, repo, 10);
    const first = await repo.repack?.();
    ids.push(...(await commits(files, repo, 10, 10)));
    const reads = await readsOf(repo, ids);
    const second = await repo.repack?.();
    // about as many objects as the first: the new commits' only
    expect(second?.objects).toBeLessThan((first?.objects ?? 0) + 5);
    expect(second?.looseRemoved).toBe(second?.objects);
    expect(await readsOf(repo, ids)).toEqual(reads);
    expect(reads.filter((r) => r === undefined)).toHaveLength(1);
    // nothing loose left: nothing to do
    expect(await repo.repack?.()).toBeUndefined();
  });

  it("packs at most `maxObjects`, admitted first at their count; the next repacks pack the rest", async () => {
    const files = new MemFilesApi();
    const repo = await webrunVcs({ reflog: false }).open(files, "/runs/r1");
    const ids = await commits(files, repo, 10);
    const reads = await readsOf(repo, ids);
    const admitted: number[] = [];
    const admit = (objects: number) => {
      admitted.push(objects);
      return undefined;
    };
    const packed: number[] = [];
    for (;;) {
      const stats = await repo.repack?.({ maxObjects: 15, admit });
      if (!stats) break;
      packed.push(stats.objects);
    }
    expect(packed.length).toBeGreaterThan(2);
    expect(packed.slice(0, -1).every((n) => n === 15)).toBe(true);
    expect(admitted).toEqual(packed);
    expect(await readsOf(repo, ids)).toEqual(reads);
  });

  it("packs capped batches of whole commits, each a path's versions together: as small as one repack", async () => {
    // one file's versions among unrelated blobs of the same size: only its path groups them
    const json = (i: number) =>
      JSON.stringify({
        step: i,
        items: Array.from({ length: 120 }, (_, j) => ({ j, v: j === i % 120 ? i : j * 7 })),
      });
    const noise = (i: number) =>
      Array.from({ length: 300 }, (_, j) => ((i * 7919 + j * 104729) % 1000003).toString(36)).join(
        ",",
      );
    const build = async (maxObjects?: number) => {
      const files = new MemFilesApi();
      const vcs = webrunVcs({ reflog: false });
      const repo = await vcs.open(files, "/runs/r1");
      for (let i = 0; i < 80; i++) {
        const paths = ["instances/root/data/state.json", `instances/root/data/n${i}.txt`];
        await files.write(`/runs/r1/${paths[0]}`, [encoder.encode(json(i))]);
        await files.write(`/runs/r1/${paths[1]}`, [encoder.encode(noise(i))]);
        await repo.commit({ paths, message: `c${i}`, time: T0 + i * 1000 });
      }
      while (await repo.repack?.(maxObjects === undefined ? {} : { maxObjects })) {}
      let bytes = 0;
      for await (const e of files.list("/runs/r1/.git/objects/pack")) {
        if (e.name.endsWith(".pack"))
          bytes += ((await files.stats(e.path)) as { size: number }).size;
      }
      return bytes;
    };
    const once = await build();
    // 80 commits of 6 objects: two batches
    const capped = await build(250);
    expect(capped).toBeLessThan(once * 1.25);
  });

  it("packs capped batches until none is loose, every commit reading the same", async () => {
    const files = new MemFilesApi();
    const repo = await webrunVcs({ reflog: false }).open(files, "/runs/r1");
    // 12 commits of about 7 objects: more than four batches' worth, so not all listed at first
    const ids = await commits(files, repo, 12);
    const reads = await readsOf(repo, ids);
    const admitted: number[] = [];
    await repo.repack?.({ maxObjects: 20, admit: (n) => void admitted.push(n) });
    expect(admitted).toEqual([20]);
    expect(await repo.looseObjects?.(1_000)).toBeGreaterThan(50);
    while (await repo.repack?.({ maxObjects: 20 })) {}
    expect(await repo.looseObjects?.(1_000)).toBe(0);
    expect(await readsOf(repo, ids)).toEqual(reads);
    expect(await storedFiles(files, "/runs/r1/.git/objects")).toBeLessThan(30);
  });

  it("packs nothing until `admit` resolves", async () => {
    const files = new MemFilesApi();
    const repo = await webrunVcs({ reflog: false }).open(files, "/runs/r1");
    await commits(files, repo, 3);
    let release = () => {};
    const repack = repo.repack?.({ admit: () => new Promise<void>((r) => (release = r)) });
    await new Promise((r) => setTimeout(r, 5));
    const before = await storedFiles(files, "/runs/r1/.git/objects");
    expect(before).toBeGreaterThan(20);
    release();
    expect((await repack)?.objects).toBeGreaterThan(20);
    expect(await storedFiles(files, "/runs/r1/.git/objects")).toBeLessThan(5);
  });

  it("bundles a repository repacked as it goes about as small as the same one loose: deltas between a path's versions", async () => {
    const json = (i: number, k: number) =>
      JSON.stringify(
        {
          step: i,
          items: Array.from({ length: 30 }, (_, j) => ({ j, v: j === i % 30 ? i : j * 7, k })),
        },
        null,
        1,
      );
    const build = async (every: number) => {
      const files = new MemFilesApi();
      const vcs = webrunVcs({ reflog: false });
      const repo = await vcs.open(files, "/runs/r1");
      for (let i = 0; i < 60; i++) {
        const paths = [0, 1, 2].map((k) => `instances/root.${k}/data/state.json`);
        for (const [k, p] of paths.entries())
          await files.write(`/runs/r1/${p}`, [encoder.encode(json(i, k))]);
        await repo.commit({ paths, message: `c${i}`, time: T0 + i * 1000 });
        if (every && (i + 1) % every === 0) await repo.repack?.();
      }
      let bytes = 0;
      for await (const chunk of (await vcs.bundle?.(files, "/runs/r1"))?.bundle ?? [])
        bytes += chunk.length;
      return bytes;
    };
    const loose = await build(0);
    const packed = await build(20);
    expect(packed).toBeLessThan(loose * 1.05);
  });

  it("counts the objects its commits store since it was opened", async () => {
    const files = new MemFilesApi();
    const repo = await webrunVcs({ reflog: false }).open(files, "/runs/r1");
    expect(repo.objectsWritten?.()).toBe(0);
    await commits(files, repo, 1);
    // two blobs, the data, instance, instances and root trees, the commit
    expect(repo.objectsWritten?.()).toBe(7);
    expect(await repo.looseObjects?.(100)).toBe(7);
  });

  it("counts its loose objects, up to a limit, as a repository opened afresh does", async () => {
    const files = new MemFilesApi();
    const vcs = webrunVcs({ reflog: false });
    const repo = await vcs.open(files, "/runs/r1");
    expect(await repo.looseObjects?.(100)).toBe(0);
    await commits(files, repo, 7);
    const loose = (await repo.looseObjects?.(1_000)) ?? 0;
    expect(loose).toBeGreaterThan(7 * 4);
    expect(await repo.looseObjects?.(5)).toBe(5);
    await repo.repack?.();
    expect(await repo.looseObjects?.(100)).toBe(0);
    await commits(files, repo, 3, 7);
    expect(await (await vcs.open(files, "/runs/r1")).looseObjects?.(1_000)).toBeGreaterThan(3 * 4);
  });

  it("keeps a reader and a bundle opened before it reading: their packs are refreshed before a loose object goes", async () => {
    const files = new MemFilesApi();
    const vcs = webrunVcs({ reflog: false });
    const repo = await vcs.open(files, "/runs/r1");
    const ids = await commits(files, repo, 6);
    const reads = await readsOf(repo, ids);
    const reader = (await vcs.read(files, "/runs/r1")) as RunRepository;
    await reader.head();
    const { bundle } = (await vcs.bundle?.(files, "/runs/r1")) ?? { bundle: [] };
    await repo.repack?.();
    expect(await readsOf(reader, ids)).toEqual(reads);
    let bytes = 0;
    for await (const chunk of bundle) bytes += chunk.length;
    expect(bytes).toBeGreaterThan(100);
  });

  it("leaves a repository native git reads, fsck clean", async () => {
    const dir = await mkdtemp(join(tmpdir(), "fsm-repack-"));
    dirs.push(dir);
    const files = new NodeFilesApi({ rootDir: dir });
    const repo = await webrunVcs({ reflog: false }).open(files, "/runs/r1");
    const ids = await commits(files, repo, 12);
    await repo.repack?.();
    const git = (...args: string[]) =>
      spawnSync("git", args, { cwd: join(dir, "runs/r1"), encoding: "utf8" });
    expect(git("fsck", "--full").status).toBe(0);
    expect(git("count-objects", "-v").stdout).toMatch(/^count: 0$/m);
    expect(git("rev-parse", "HEAD").stdout.trim()).toBe(ids.at(-1));
  });
});
