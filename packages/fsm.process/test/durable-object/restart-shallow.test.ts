// The pieces of the shallow Restart from here that need no second object (statewalker-fsm#491):
// what a copy asks of `…/<run>/bundle`, and the copy's promisor remote in its config.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { OriginalMovedError, webrunVcs } from "../../src/adapters/vcs/index.ts";
import { readCopyRemote, writeCopyRemote } from "../../src/adapters/vcs/partial-copy.ts";
import {
  copyOptionsOf,
  runGitUrl,
  runOfGitUrl,
  shallowRestartCopy,
} from "../../src/durable-object/index.ts";

const oid = "a".repeat(64);
const bundleRequest = (copy?: string) =>
  new Request("https://run-object/runs/r1/bundle", {
    method: "POST",
    ...(copy === undefined ? {} : { headers: { "x-copy": copy } }),
  });

describe("a shallow copy's request of the original's copy", () => {
  it("asks no bundle and the LFS objects it names, or the whole copy", () => {
    expect(copyOptionsOf(bundleRequest())).toEqual({});
    expect(copyOptionsOf(bundleRequest(JSON.stringify({ bundle: false, lfs: [oid] })))).toEqual({
      bundle: false,
      lfs: [oid],
    });
  });

  it("names the commit it checks out, whose files it does not ask for (#489)", () => {
    const head = "b".repeat(40);
    expect(copyOptionsOf(bundleRequest(JSON.stringify({ bundle: false, lfs: [], head })))).toEqual({
      bundle: false,
      lfs: [],
      head,
    });
    expect(() =>
      copyOptionsOf(bundleRequest(JSON.stringify({ bundle: false, lfs: [], head: "x" }))),
    ).toThrow(RangeError);
  });

  it("refuses a malformed one", () => {
    for (const bad of [
      "{",
      "{}",
      '{"bundle": true, "lfs": []}',
      '{"bundle": false, "lfs": ["x"]}',
    ]) {
      expect(() => copyOptionsOf(bundleRequest(bad))).toThrow(RangeError);
    }
  });

  it("reads the original's run back from its git route", () => {
    expect(runOfGitUrl(runGitUrl("r1"))).toBe("r1");
    expect(runOfGitUrl(runGitUrl("a b"))).toBe("a b");
  });
});

describe("a copy's promisor remote", () => {
  it("is kept in its repository's config, and absent from a complete one", async () => {
    const files = new MemFilesApi();
    const repo = await webrunVcs({ reflog: false }).open(files, "/runs/r1");
    await repo.commit({ paths: [], message: "20260101T000000000Z-000000 start", time: 0 });
    expect(await readCopyRemote(files, "/runs/r1")).toBeUndefined();
    await writeCopyRemote(files, "/runs/r1", { url: runGitUrl("r0"), filter: "blob:none" });
    expect(await readCopyRemote(files, "/runs/r1")).toEqual({
      url: runGitUrl("r0"),
      filter: "blob:none",
    });
    expect(await readCopyRemote(files, "/runs/none")).toBeUndefined();
  });
});

describe("a shallow copy of an original that moves meanwhile", () => {
  /** A copy whose fetch finds main moved `moves` times; what it asked of the original. */
  async function copyWith(moves: number) {
    const asked: string[] = [];
    let left = moves;
    const files = new MemFilesApi();
    const point = { step: "s", head: "h", parent: "p", depth: 2, lfs: [] };
    const object = {
      fetch: async (input: string | Request) => {
        const url = new URL(typeof input === "string" ? input : input.url);
        asked.push(url.pathname);
        return new Response(JSON.stringify({ value: point }), {
          headers: { "content-type": "application/json" },
        });
      },
    };
    const vcs = {
      ...webrunVcs({ reflog: false }),
      fetchShallow: async (f: typeof files, dir: string) => {
        await f.write(`${dir}/.git/HEAD`, [new TextEncoder().encode("ref: refs/heads/main\n")]);
        if (left-- > 0) throw new OriginalMovedError("h", "h2");
        throw new Error("stop: the fetch went through");
      },
    };
    const copy = shallowRestartCopy({
      engine: { ports: { runStore: { files } } } as never,
      vcs,
      objectOf: () => object,
      actorHeaders: () => ({}),
    });
    const result = await copy({ kind: "person", id: "me" }, "r1", "s").catch((e: Error) => e);
    return { result, asked, left: await files.exists("/runs/r1") };
  }

  it("asks the point again once, then goes on", async () => {
    const { result, asked } = await copyWith(1);
    expect((result as Error).message).toContain("the fetch went through");
    expect(asked.filter((p) => p.endsWith("/point"))).toHaveLength(2);
  });

  it("takes the bundle copy when it moved again, leaving nothing of its copy", async () => {
    const { result, asked, left } = await copyWith(2);
    expect(result).toBe(false);
    expect(asked.filter((p) => p.endsWith("/point"))).toHaveLength(2);
    expect(left).toBe(false);
  });
});
