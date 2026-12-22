// The git route across a repack (statewalker-fsm#505): each upload-pack request opens its own
// reader of the run repository, and a step's commit may repack the repository while that request
// is served (its loose objects moved into a new pack, their loose copies removed). The reader
// looks again in its packs, as a bundle does (statewalker-fsm#414), so the fetch still gets every
// object. The client is vcs-transport's, as in the workerd tests of the route.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import type { RunFiles } from "../../src/core/index.ts";
import { RUN_GIT_PROTOCOL } from "../../src/durable-object/index.ts";
import type { RunRepository } from "../../src/history/index.ts";
import { fetchByIds, fetchMain, memoryRepository } from "../workerd/git-client.ts";

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const T0 = Date.UTC(2026, 0, 1);
const LOOSE = /^\/?runs\/r1\/\.git\/objects\/[0-9a-f]{2}\//;

/** `count` commits of two files each. */
async function commits(files: RunFiles, repo: RunRepository, count: number) {
  for (let i = 0; i < count; i++) {
    const paths = [`instances/root/data/a${i % 2}.txt`, `instances/root/data/b${i % 3}.txt`];
    for (const p of paths) await files.write(`/runs/r1/${p}`, [encoder.encode(`${p} ${i}`)]);
    await repo.commit({ paths, message: `c${i}`, time: T0 + i * 1000 });
  }
}

/**
 * `files` as the served reader sees them: once `arm` is called, its first access to a loose
 * object runs `repack` first (the step's commit repacking the repository mid-request).
 */
function repackingOnFirstLooseRead(files: RunFiles, repack: () => Promise<unknown>) {
  let armed = false;
  let repacked: Promise<unknown> | undefined;
  const before = (path: string) => {
    if (!armed || !LOOSE.test(path)) return Promise.resolve();
    repacked ??= repack();
    return repacked;
  };
  const trapped = new Proxy(files, {
    get(target, key) {
      const value = Reflect.get(target, key, target);
      if (typeof value !== "function") return value;
      if (key === "read") {
        return (path: string, ...rest: unknown[]) =>
          (async function* () {
            await before(path);
            yield* value.call(target, path, ...rest) as AsyncIterable<Uint8Array>;
          })();
      }
      if (key === "stats" || key === "exists") {
        return async (path: string, ...rest: unknown[]) => {
          await before(path);
          return value.call(target, path, ...rest);
        };
      }
      return value.bind(target);
    },
  });
  return {
    files: trapped,
    arm: () => {
      armed = true;
    },
    repacked: () => repacked !== undefined,
  };
}

/** A run repository of a few loose commits, served by `serve` whose fetch requests repack it. */
async function servedRun() {
  const files = new MemFilesApi();
  const vcs = webrunVcs({ reflog: false });
  const { uploadPack } = vcs;
  if (!uploadPack) throw new Error("webrunVcs serves its repositories");
  const repo = await vcs.open(files, "/runs/r1");
  await commits(files, repo, 6);
  const head = (await repo.head()) as string;
  const trap = repackingOnFirstLooseRead(files, () => repo.repack?.() as Promise<unknown>);
  const fetchImpl = async (request: Request): Promise<Response> => {
    const body = request.method === "POST" ? await request.clone().arrayBuffer() : undefined;
    // Between `ls-refs` and `fetch`, within the fetch's own request.
    if (body && decoder.decode(body).includes("command=fetch")) trap.arm();
    return uploadPack(trap.files, "/runs/r1", request, { filters: [RUN_GIT_PROTOCOL.filter] });
  };
  return { head, fetchImpl, trap };
}

describe("the git route of a run repository repacked while it serves", () => {
  it("serves main whole: the objects a repack moved are found in its new pack", async () => {
    const { head, fetchImpl, trap } = await servedRun();
    const into = await memoryRepository();
    await fetchMain(into, "http://run/git", fetchImpl);
    expect(trap.repacked()).toBe(true);
    expect((await into.backend.history.refs.resolve("refs/remotes/origin/main"))?.objectId).toBe(
      head,
    );
    expect(await into.firstParents(head)).toHaveLength(6);
    const blobs = await into.blobsOf(head);
    expect(blobs.length).toBeGreaterThan(0);
    for (const blob of blobs) expect(await into.hasBlob(blob)).toBe(true);
  });

  it("serves main shallow without blobs, then the blobs by id", async () => {
    const { head, fetchImpl, trap } = await servedRun();
    const into = await memoryRepository();
    await fetchMain(into, "http://run/git", fetchImpl, { depth: 1, filter: "blob:none" });
    expect(trap.repacked()).toBe(true);
    expect(await into.firstParents(head)).toEqual([head]);
    const blobs = await into.blobsOf(head);
    expect(blobs.length).toBeGreaterThan(0);
    await fetchByIds(into, "http://run/git", fetchImpl, blobs);
    for (const blob of blobs) expect(await into.hasBlob(blob)).toBe(true);
  });
});
