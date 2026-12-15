// The run store's git layer on webrun-vcs: a run folder becomes a git repository, written only
// through webrun-vcs, never the git CLI. Native git only checks what was written.
import { spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { NodeFilesApi } from "@statewalker/webrun-files-node";
import { afterEach, describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import type { RunFiles } from "../../src/core/index.ts";

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const write = (files: RunFiles, path: string, text: string) =>
  files.write(path, [encoder.encode(text)]);
const text = (bytes: Uint8Array | undefined) => (bytes ? decoder.decode(bytes) : undefined);
const T0 = Date.UTC(2026, 0, 1);

describe("webrunVcs", () => {
  it("commits the given paths of a run folder and reads them back from any commit", async () => {
    const files = new MemFilesApi();
    const repo = await webrunVcs().open(files, "/runs/r1");
    expect(await repo.head()).toBeUndefined();

    await write(files, "/runs/r1/run.json", '{"layout":1}\n');
    await write(files, "/runs/r1/instances/root/data/a.txt", "a1");
    const first = await repo.commit({
      paths: ["run.json", "instances/root/data/a.txt"],
      message: "first",
      time: T0,
    });
    await write(files, "/runs/r1/instances/root/data/a.txt", "a2");
    await files.remove("/runs/r1/run.json");
    const second = await repo.commit({
      paths: ["instances/root/data/a.txt", "run.json"],
      message: "second",
      time: T0 + 60_000,
    });

    expect(await repo.head()).toBe(second);
    expect(text(await repo.read(first, "instances/root/data/a.txt"))).toBe("a1");
    expect(text(await repo.read(second, "instances/root/data/a.txt"))).toBe("a2");
    expect(text(await repo.read(first, "run.json"))).toBe('{"layout":1}\n');
    expect(await repo.read(second, "run.json")).toBeUndefined();
    expect(await repo.list(first, "instances/root/data")).toEqual(["a.txt"]);
    expect(await repo.list(second, "")).toEqual(["instances"]);

    const log = [];
    for await (const commit of repo.log()) log.push(commit);
    expect(log).toEqual([
      { id: second, parents: [first], message: "second", time: T0 + 60_000 },
      { id: first, parents: [], message: "first", time: T0 },
    ]);
  });

  it("keeps no reflog with { reflog: false }, as run repositories do (decision 16)", async () => {
    const reflogs = async (files: MemFilesApi) => {
      const out: string[] = [];
      if (!(await files.exists("/runs/r1/.git/logs"))) return out;
      for await (const f of files.list("/runs/r1/.git/logs", { recursive: true })) {
        if (f.kind === "file") out.push(f.path);
      }
      return out;
    };
    const commitTwice = async (files: MemFilesApi, vcs: ReturnType<typeof webrunVcs>) => {
      const repo = await vcs.open(files, "/runs/r1");
      await write(files, "/runs/r1/a.txt", "1");
      await repo.commit({ paths: ["a.txt"], message: "one", time: T0 });
      await write(files, "/runs/r1/a.txt", "2");
      return repo.commit({ paths: ["a.txt"], message: "two", time: T0 + 1000 });
    };
    const withReflog = new MemFilesApi();
    await commitTwice(withReflog, webrunVcs());
    expect((await reflogs(withReflog)).length).toBeGreaterThan(0);

    const without = new MemFilesApi();
    const head = await commitTwice(without, webrunVcs({ reflog: false }));
    expect(await reflogs(without)).toEqual([]);
    // Reopened (a later host), it still writes none, and the history is whole.
    const again = await webrunVcs({ reflog: false }).open(without, "/runs/r1");
    await write(without, "/runs/r1/a.txt", "3");
    const third = await again.commit({ paths: ["a.txt"], message: "three", time: T0 + 2000 });
    expect(await reflogs(without)).toEqual([]);
    const log = [];
    for await (const c of again.log()) log.push(c.id);
    expect(log[0]).toBe(third);
    expect(log[1]).toBe(head);
  });

  it("reopens an existing repository and keeps branches apart", async () => {
    const files = new MemFilesApi();
    const repo = await webrunVcs().open(files, "/runs/r1");
    await write(files, "/runs/r1/a.txt", "main");
    const base = await repo.commit({ paths: ["a.txt"], message: "base", time: T0 });

    const again = await webrunVcs().open(files, "/runs/r1");
    expect(await again.head()).toBe(base);
    await write(files, "/runs/r1/b.txt", "alt");
    const alt = await again.commit({
      paths: ["b.txt"],
      message: "alt",
      time: T0 + 1000,
      branch: "alt-1",
      parent: base,
    });
    expect(await again.head("alt-1")).toBe(alt);
    expect(await again.head()).toBe(base);
    expect(text(await again.read(alt, "a.txt"))).toBe("main");
    expect(text(await again.read(alt, "b.txt"))).toBe("alt");
  });

  it("reads an existing repository without writing, and none where there is no repository", async () => {
    const files = new MemFilesApi();
    const repo = await webrunVcs().open(files, "/runs/r1");
    await write(files, "/runs/r1/a.txt", "a1");
    const id = await repo.commit({ paths: ["a.txt"], message: "first", time: T0 });
    const writes: string[] = [];
    const refuse = (op: string) => (path: string) => {
      writes.push(`${op} ${path}`);
      throw new Error(`read-only: ${op} ${path}`);
    };
    const readOnly = Object.assign(Object.create(files), {
      write: refuse("write"),
      mkdir: refuse("mkdir"),
      remove: refuse("remove"),
      move: refuse("move"),
      copy: refuse("copy"),
      createExclusive: refuse("createExclusive"),
    }) as RunFiles;

    const reader = await webrunVcs().read(readOnly, "/runs/r1");
    expect(reader).toBeDefined();
    expect(await reader?.head()).toBe(id);
    expect(text(await reader?.read(id, "a.txt"))).toBe("a1");
    expect(await webrunVcs().read(readOnly, "/runs/none")).toBeUndefined();
    expect(writes).toEqual([]);
    expect(await files.exists("/runs/none")).toBe(false);
  });

  it("rewrites only the trees on changed paths", async () => {
    const files = new MemFilesApi();
    const repo = await webrunVcs().open(files, "/runs/r1");
    await write(files, "/runs/r1/instances/a/x.txt", "x");
    await write(files, "/runs/r1/instances/b/y.txt", "y");
    const first = await repo.commit({
      paths: ["instances/a/x.txt", "instances/b/y.txt"],
      message: "1",
      time: T0,
    });
    await write(files, "/runs/r1/instances/a/x.txt", "x2");
    const second = await repo.commit({ paths: ["instances/a/x.txt"], message: "2", time: T0 });
    expect(await repo.treeId(second, "instances/b")).toBe(await repo.treeId(first, "instances/b"));
    expect(await repo.treeId(second, "instances/a")).not.toBe(
      await repo.treeId(first, "instances/a"),
    );
  });
});

describe("webrunVcs on Node, checked by native git", () => {
  let dir: string | undefined;
  afterEach(async () => {
    if (dir) await rm(dir, { recursive: true, force: true });
  });

  it("writes a repository native git reads: fsck --strict and the same log", async () => {
    dir = await mkdtemp(join(tmpdir(), "fsm-run-"));
    const files = new NodeFilesApi({ rootDir: dir });
    const repo = await webrunVcs().open(files, "/runs/r1");
    const ids: string[] = [];
    for (let i = 0; i < 3; i++) {
      await write(files, `/runs/r1/instances/root/data/f${i}.txt`, `content ${i}`);
      await write(files, "/runs/r1/run.json", `{"step":${i}}\n`);
      ids.push(
        await repo.commit({
          paths: [`instances/root/data/f${i}.txt`, "run.json"],
          message: `commit ${i}`,
          time: T0 + i * 1000,
        }),
      );
    }
    const git = (...args: string[]) =>
      spawnSync("git", args, {
        cwd: join(dir as string, "runs/r1"),
        encoding: "utf8",
        env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" },
      });
    const fsck = git("fsck", "--strict");
    expect(fsck.stderr).toBe("");
    expect(fsck.status).toBe(0);
    expect(git("log", "--format=%H %s", "main").stdout.trim().split("\n")).toEqual(
      ids.map((id, i) => `${id} commit ${i}`).reverse(),
    );
    expect(git("show", `${ids[1]}:instances/root/data/f1.txt`).stdout).toBe("content 1");
  });
});
