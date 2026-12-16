// Repacking run repositories (statewalker-fsm#414): webrun-vcs's streamed repack (`listObjects` →
// `writePack` → install, no pack held in memory) turns a run's loose objects (one stored file
// each) into a pack, and their loose copies are removed once every reader open on the repository
// sees it. Every commit reads as before; native git reads the repository.
import { spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { NodeFilesApi } from "@statewalker/webrun-files-node";
import { afterEach, describe, expect, it } from "vitest";
import { repackOptions, webrunVcs } from "../../src/adapters/vcs/index.ts";
import type { RunFiles } from "../../src/core/index.ts";
import type { RunRepository } from "../../src/history/index.ts";

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const T0 = Date.UTC(2026, 0, 1);
const MiB = 1024 * 1024;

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

  it("counts the commits made since the last repack, up to a limit", async () => {
    const files = new MemFilesApi();
    const vcs = webrunVcs({ reflog: false });
    const repo = await vcs.open(files, "/runs/r1");
    expect(await repo.unpackedCommits?.(100)).toBe(0);
    await commits(files, repo, 7);
    expect(await repo.unpackedCommits?.(100)).toBe(7);
    expect(await repo.unpackedCommits?.(5)).toBe(5);
    await repo.repack?.();
    expect(await repo.unpackedCommits?.(100)).toBe(0);
    await commits(files, repo, 3, 7);
    // persisted in the repository: a repository opened afresh counts the same
    expect(await (await vcs.open(files, "/runs/r1")).unpackedCommits?.(100)).toBe(3);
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

describe("repackOptions", () => {
  it("bounds the repack's delta search by the memory profile, and writes no extra files", () => {
    const options = repackOptions({
      deltaWindow: 16 * MiB,
      deltaCache: 8 * MiB,
      bigFileThreshold: MiB,
    });
    expect(options).toMatchObject({
      deltaSearch: { windowMemory: 16 * MiB, deltaCacheSize: 8 * MiB },
      bigFileThreshold: MiB,
      writeBitmaps: false,
      updateServerInfo: false,
    });
    expect(repackOptions({ deltaSearch: false }).deltaSearch).toBe(false);
    expect(repackOptions(undefined).deltaSearch).toBe(true);
  });
});
