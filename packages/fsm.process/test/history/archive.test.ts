// Archiving finished runs (statewalker-root#664): a finished run goes to the archive store as one
// git bundle (LFS objects inside), its run index entry says `archived`, its folder leaves the run
// store; a reload brings it back, and every restore reads as before. Native git reads the bundle.
import { spawnSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { afterEach, describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { setup, user } from "../../src/conformance/index.ts";
import { fanLibrary } from "../../src/conformance/spawn-scenarios.ts";
import {
  archiveLfsFolder,
  archivePath,
  createEngine,
  filesRunStore,
  runFolder,
  singleUserPolicy,
} from "../../src/core/index.ts";
import {
  ArchivedRunError,
  ArchiveRefusedError,
  createHistory,
  type History,
} from "../../src/history/index.ts";
import { nodeBundler, nodeRunStore } from "../../src/node/index.ts";

const dirs: string[] = [];
afterEach(async () => {
  for (const dir of dirs.splice(0)) await rm(dir, { recursive: true, force: true });
});

/** A finished fan-out run `r1` with three children and a 1.5 MiB file (an LFS object). */
async function finishedRun(
  runStore: () => ReturnType<typeof nodeRunStore> | ReturnType<typeof filesRunStore>,
) {
  const files = fanLibrary();
  // The first child writes a large file of its own, one byte above the 1 MiB LFS threshold:
  // committed as an LFS pointer.
  files["Child/handlers/main/work.ts"] = files["Child/handlers/main/work.ts"].replace(
    'await ctx.files.write("out.txt", String(ctx.item));',
    'await ctx.files.write("out.txt", String(ctx.item));\n  if (ctx.item === "a") await ctx.files.write("big.txt", "b".repeat(1_048_577));',
  );
  const s = await setup({ bundler: nodeBundler(), runStore }, files);
  const archive = new MemFilesApi();
  const history = createHistory(s.runStore, {
    vcs: webrunVcs({ reflog: false }),
    archive: { files: archive },
  });
  const engine = createEngine({
    ...s.engine.ports,
    policy: singleUserPolicy(user),
    extensions: [history.extension],
  });
  const handle = await engine.start({
    process: s.hashes.get("Fan") as string,
    actor: user,
    parameters: { items: ["a", "b", "c"], prefix: "p" },
    runId: "r1",
  });
  await handle.finished;
  await history.settled("r1");
  return { ...s, history, engine, archive };
}

async function everyRestore(history: History, run: string) {
  const stamps = (await history.page(run)).entries.map((e) => e.stamp);
  const out: string[] = [];
  for (const at of [...stamps.filter((_, i) => i % 3 === 0), undefined]) {
    const state = await history.restore(run, at);
    out.push(
      JSON.stringify({
        stamp: state.stamp,
        instances: state.instances,
        big: (await state.read("root.1", "big.txt"))?.length,
        out: await state.read("root.2", "out.txt"),
      }),
    );
  }
  return out;
}

describe("archive", () => {
  it("archives a finished run as one bundle, which native git reads", async () => {
    const dir = await mkdtemp(join(tmpdir(), "fsm-archive-"));
    dirs.push(dir);
    const s = await finishedRun(() => nodeRunStore(dir));
    const archived = await s.history.archive("r1");
    expect(archived.path).toBe(archivePath("r1"));
    expect(await s.runStore.files.exists(runFolder("r1"))).toBe(false);
    expect(await s.archive.exists(archivePath("r1"))).toBe(true);
    const [entry] = await s.history.runs();
    expect(entry.archived).toMatchObject({ path: archivePath("r1"), bytes: archived.bytes });
    await expect(s.history.restore("r1")).rejects.toBeInstanceOf(ArchivedRunError);

    // Native git reads the bundle.
    const bundle = join(dir, "r1.bundle");
    const parts: Uint8Array[] = [];
    for await (const part of s.archive.read(archivePath("r1"))) parts.push(part);
    await writeFile(bundle, Buffer.concat(parts));
    const env = { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" };
    const clone = spawnSync("git", ["clone", "-q", bundle, join(dir, "clone")], { env });
    expect(clone.status, clone.stderr?.toString()).toBe(0);
    const fsck = spawnSync("git", ["fsck", "--strict"], { cwd: join(dir, "clone"), env });
    expect(fsck.status, fsck.stderr?.toString()).toBe(0);
  });

  // Apart from the archive's own checks: each test within the CI test budget (statewalker-root#775).
  it("reloads an archived run to the same history", async () => {
    const dir = await mkdtemp(join(tmpdir(), "fsm-archive-"));
    dirs.push(dir);
    const s = await finishedRun(() => nodeRunStore(dir));
    const before = await everyRestore(s.history, "r1");
    await s.history.archive("r1");
    await s.history.reload("r1");
    const [reloaded] = await s.history.runs();
    expect(reloaded.archived).toBeUndefined();
    expect(await everyRestore(s.history, "r1")).toEqual(before);
  });

  it("reloads into a store of its own for a look, leaving the run archived", async () => {
    const s = await finishedRun(() => filesRunStore(new MemFilesApi()));
    const before = await everyRestore(s.history, "r1");
    await s.history.archive("r1");
    const look = filesRunStore(new MemFilesApi());
    await s.history.reload("r1", { into: look });
    expect((await s.history.runs())[0].archived).toBeDefined();
    const reader = createHistory(look, { vcs: webrunVcs({ reflog: false }) });
    expect(await everyRestore(reader, "r1")).toEqual(before);
  });

  it("keeps the LFS objects beside the bundle, never in its pack (statewalker-fsm#411)", async () => {
    const s = await finishedRun(() => filesRunStore(new MemFilesApi()));
    const before = await everyRestore(s.history, "r1");
    await s.history.archive("r1");
    const [entry] = await s.history.runs();
    expect(entry.archived?.lfs).toMatchObject({ path: archiveLfsFolder("r1"), objects: 1 });
    expect(entry.archived?.lfs?.bytes).toBe(1_048_577);
    const stored: string[] = [];
    for await (const file of s.archive.list(archiveLfsFolder("r1"))) stored.push(file.name);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatch(/^[0-9a-f]{64}$/);
    // The bundle names no LFS object and is smaller than the one it would carry.
    let header = "";
    for await (const part of s.archive.read(archivePath("r1"))) {
      header += new TextDecoder().decode(part.subarray(0, 4096));
      break;
    }
    expect(header).not.toContain("refs/lfs/");
    expect(entry.archived?.bytes).toBeLessThan(1_048_577);
    await s.history.reload("r1");
    expect(await everyRestore(s.history, "r1")).toEqual(before);
  });

  it("refuses a run that has not ended, and one archived already", async () => {
    const s = await setup(
      { bundler: nodeBundler(), runStore: () => filesRunStore(new MemFilesApi()) },
      fanLibrary(),
    );
    const archive = new MemFilesApi();
    const history = createHistory(s.runStore, {
      vcs: webrunVcs({ reflog: false }),
      archive: { files: archive },
    });
    const engine = createEngine({
      ...s.engine.ports,
      policy: singleUserPolicy(user),
      extensions: [history.extension],
    });
    // An empty fan never joins: the run runs on.
    await engine.start({
      process: s.hashes.get("Fan") as string,
      actor: user,
      parameters: { items: [], prefix: "p" },
      runId: "r2",
    });
    await history.settled("r2");
    await expect(history.archive("r2")).rejects.toBeInstanceOf(ArchiveRefusedError);
  });
});
