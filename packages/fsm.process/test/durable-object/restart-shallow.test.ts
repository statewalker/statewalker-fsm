// The pieces of the shallow Restart from here that need no second object (statewalker-fsm#491):
// what a copy asks of `…/<run>/bundle`, and the copy's promisor remote in its config.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { readCopyRemote, writeCopyRemote } from "../../src/adapters/vcs/partial-copy.ts";
import { copyOptionsOf, runGitUrl, runOfGitUrl } from "../../src/durable-object/index.ts";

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
