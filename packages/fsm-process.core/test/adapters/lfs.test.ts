// Files above 1 MiB are committed as Git LFS pointers: their content goes to .git/lfs/objects, an
// anchored .gitattributes line marks each pointer's path, and reads go through the pointer.
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { NodeFilesApi } from "@statewalker/webrun-files-node";
import { afterEach, describe, expect, it } from "vitest";
import { LFS_THRESHOLD, webrunVcs } from "../../src/adapters/vcs/index.ts";
import { Sha256 } from "../../src/core/index.ts";
import type { OpenedBlob } from "../../src/history/index.ts";

const MiB = 1024 * 1024;
const T0 = Date.UTC(2026, 0, 1);
const decoder = new TextDecoder();
const big = (size: number, seed = 1) => new Uint8Array(size).map((_, i) => (i * 7 + seed) & 0xff);
async function bytesOf(content: AsyncIterable<Uint8Array>) {
  const parts: Uint8Array[] = [];
  for await (const p of content) parts.push(p);
  return Buffer.concat(parts);
}

describe("LFS pointers", () => {
  it("commits a file above 1 MiB as a pointer and reads it back through it", async () => {
    expect(LFS_THRESHOLD).toBe(MiB);
    const files = new MemFilesApi();
    const repo = await webrunVcs().open(files, "/runs/r1");
    const content = big(MiB + 1);
    await files.write("/runs/r1/instances/root/inputs/r/big.bin", [content]);
    await files.write("/runs/r1/instances/root/data/exact.bin", [big(MiB)]);
    const id = await repo.commit({
      paths: ["instances/root/inputs/r/big.bin", "instances/root/data/exact.bin"],
      message: "c",
      time: T0,
    });
    const oid = new Sha256().update(content).hex();
    // The blob is the pointer; reads give the content.
    // Compared as bytes: a deep toEqual of a 1 MiB array takes seconds, past the test timeout
    // on a loaded runner (statewalker/statewalker-root#669).
    const read = await repo.read(id, "instances/root/inputs/r/big.bin");
    expect(read && Buffer.compare(read, content)).toBe(0);
    expect(decoder.decode(await repo.read(id, ".gitattributes"))).toBe(
      "/instances/root/inputs/r/big.bin filter=lfs diff=lfs merge=lfs -text\n",
    );
    expect(
      await files.exists(`/runs/r1/.git/lfs/objects/${oid.slice(0, 2)}/${oid.slice(2, 4)}/${oid}`),
    ).toBe(true);
    // Exactly 1 MiB is not above it: a plain blob.
    expect((await repo.read(id, "instances/root/data/exact.bin"))?.length).toBe(MiB);
  });

  it("opens a range of a pointer's content without reading it all, with its hash and size", async () => {
    const files = new MemFilesApi();
    const repo = await webrunVcs().open(files, "/runs/r1");
    const content = big(2 * MiB, 3);
    await files.write("/runs/r1/instances/root/data/a.bin", [content]);
    const id = await repo.commit({ paths: ["instances/root/data/a.bin"], message: "c", time: T0 });
    const opened = await repo.open(id, "instances/root/data/a.bin", { start: MiB, length: 10 });
    expect(opened?.size).toBe(2 * MiB);
    expect(opened?.sha256).toBe(new Sha256().update(content).hex());
    expect(await bytesOf((opened as OpenedBlob).content)).toEqual(
      Buffer.from(content.subarray(MiB, MiB + 10)),
    );
    await files.write("/runs/r1/instances/root/data/s.txt", [new TextEncoder().encode("hello")]);
    const id2 = await repo.commit({ paths: ["instances/root/data/s.txt"], message: "d", time: T0 });
    const plain = await repo.open(id2, "instances/root/data/s.txt", { start: 1, length: 3 });
    expect(plain?.size).toBe(5);
    expect(decoder.decode(await bytesOf((plain as OpenedBlob).content))).toBe("ell");
    expect(await repo.open(id2, "instances/root/data/none")).toBeUndefined();
  });

  it("drops a path's attribute line once it is small again or removed", async () => {
    const files = new MemFilesApi();
    const repo = await webrunVcs().open(files, "/runs/r1");
    await files.write("/runs/r1/instances/root/data/a b.bin", [big(MiB + 5)]);
    await files.write("/runs/r1/instances/root/data/c.bin", [big(MiB + 6)]);
    const paths = ["instances/root/data/a b.bin", "instances/root/data/c.bin"];
    const first = await repo.commit({ paths, message: "1", time: T0 });
    expect(decoder.decode(await repo.read(first, ".gitattributes"))).toBe(
      [
        `"/instances/root/data/a b.bin" filter=lfs diff=lfs merge=lfs -text`,
        "/instances/root/data/c.bin filter=lfs diff=lfs merge=lfs -text",
        "",
      ].join("\n"),
    );
    await files.write("/runs/r1/instances/root/data/a b.bin", [new TextEncoder().encode("small")]);
    await files.remove("/runs/r1/instances/root/data/c.bin");
    const second = await repo.commit({ paths, message: "2", time: T0 });
    expect(await repo.read(second, ".gitattributes")).toBeUndefined();
    expect(decoder.decode(await repo.read(second, "instances/root/data/a b.bin"))).toBe("small");
    // The older commit still reads through its pointer.
    expect((await repo.read(first, "instances/root/data/c.bin"))?.length).toBe(MiB + 6);
  });

  describe("native git-lfs", () => {
    let dir: string | undefined;
    afterEach(async () => {
      if (dir) await rm(dir, { recursive: true, force: true });
    });
    const hasLfs = spawnSync("git", ["lfs", "version"]).status === 0;

    it.runIf(hasLfs)(
      "reads the pointers: fsck, lfs fsck and a checkout through the filter",
      async () => {
        dir = await mkdtemp(join(tmpdir(), "fsm-lfs-"));
        const files = new NodeFilesApi({ rootDir: dir });
        const repo = await webrunVcs().open(files, "/runs/r1");
        const content = big(MiB + 100, 9);
        await files.write("/runs/r1/instances/root/inputs/r/scan one.pdf", [content]);
        await files.write("/runs/r1/run.json", [new TextEncoder().encode("{}\n")]);
        await repo.commit({
          paths: ["instances/root/inputs/r/scan one.pdf", "run.json"],
          message: "c",
          time: T0,
        });
        const env = { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" };
        const git = (cwd: string, ...args: string[]) =>
          spawnSync("git", args, { cwd, encoding: "utf8", env });
        const repoDir = join(dir, "runs/r1");
        const fsck = git(repoDir, "fsck", "--strict");
        expect(fsck.stderr).toBe("");
        const lfs = git(repoDir, "lfs", "fsck", "--pointers", "main");
        expect(lfs.status, lfs.stdout + lfs.stderr).toBe(0);
        const lfsObjects = git(repoDir, "lfs", "fsck", "--objects", "main");
        expect(lfsObjects.status, lfsObjects.stdout + lfsObjects.stderr).toBe(0);
        // A worktree with the lfs filter smudges the pointer into the content.
        const tree = join(dir, "tree");
        const add = git(
          repoDir,
          "-c",
          "filter.lfs.process=git-lfs filter-process",
          "-c",
          "filter.lfs.required=true",
          "worktree",
          "add",
          "--detach",
          tree,
          "main",
        );
        expect(add.status, add.stderr).toBe(0);
        expect(await readFile(join(tree, "instances/root/inputs/r/scan one.pdf"))).toEqual(
          Buffer.from(content),
        );
      },
      // Several native git and git-lfs processes: 2.3 to 4.9 s on CI runners, near the 5 s default.
      30_000,
    );
  });
});
