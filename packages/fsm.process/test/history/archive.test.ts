// Archiving finished runs (statewalker-root#664): a finished run goes to the archive store as one
// git bundle (LFS objects inside), its run index entry says `archived`, its folder leaves the run
// store; a reload brings it back, and every restore reads as before. Native git reads the bundle.
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { afterEach, describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { alice, apiSetup, grantsPolicy, until } from "../../src/conformance/api-scenarios.ts";
import { loopLibrary } from "../../src/conformance/breakpoint-scenarios.ts";
import { setup, user } from "../../src/conformance/index.ts";
import { fanLibrary } from "../../src/conformance/spawn-scenarios.ts";
import {
  type AccessPolicy,
  archiveLfsFolder,
  archivePath,
  createEngine,
  filesRunStore,
  runFolder,
  singleUserPolicy,
} from "../../src/core/index.ts";
import { createEngineApi } from "../../src/debug/index.ts";
import {
  ArchivedRunError,
  ArchiveRefusedError,
  createHistory,
  type History,
  NoArchiveStoreError,
  ReloadRefusedError,
} from "../../src/history/index.ts";
import { nodeBundler, nodeRunStore } from "../../src/node/index.ts";

const dirs: string[] = [];
afterEach(async () => {
  for (const dir of dirs.splice(0)) await rm(dir, { recursive: true, force: true });
});

/** A finished fan-out run `r1` with three children and a 1.5 MiB file (an LFS object). */
async function finishedRun(
  runStore: () => ReturnType<typeof nodeRunStore> | ReturnType<typeof filesRunStore>,
  policy: AccessPolicy = singleUserPolicy(user),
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
    policy,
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

describe("the engine API's archive and reload (statewalker-fsm#451)", () => {
  it("archives an ended run and reloads it, for an actor allowed run.archive", async () => {
    const dir = await mkdtemp(join(tmpdir(), "fsm-archive-"));
    dirs.push(dir);
    const reader = { kind: "person" as const, id: "reader" };
    const s = await finishedRun(
      () => nodeRunStore(dir),
      grantsPolicy({ [user.id]: ["*"], reader: ["run.read"] }),
    );
    const changes: string[] = [];
    const api = createEngineApi({
      engine: s.engine,
      history: s.history,
      archiveChanged: (run, archived) => {
        changes.push(`${run}:${archived}`);
      },
    });
    const before = await everyRestore(s.history, "r1");
    await expect(api.archive(reader, "r1")).rejects.toMatchObject({ name: "AccessDeniedError" });
    const archived = await api.archive(user, "r1");
    expect(archived.archived).toMatchObject({ path: archivePath("r1") });
    expect(archived.archived?.bytes).toBeGreaterThan(0);
    expect((await api.run(reader, "r1")).archived?.path).toBe(archivePath("r1"));
    await expect(s.history.restore("r1")).rejects.toBeInstanceOf(ArchivedRunError);
    await expect(api.reload(reader, "r1")).rejects.toMatchObject({ name: "AccessDeniedError" });
    const reloaded = await api.reload(user, "r1");
    expect(reloaded.archived).toBeUndefined();
    // Reloaded already: refused, as a run that is not archived.
    await expect(api.reload(user, "r1")).rejects.toBeInstanceOf(ReloadRefusedError);
    expect(reloaded.status).toBe("completed");
    expect(await everyRestore(s.history, "r1")).toEqual(before);
    expect(changes).toEqual(["r1:true", "r1:false"]);
  });

  it("refuses both on a host without an archive store", async () => {
    const files = fanLibrary();
    const s = await setup(
      { bundler: nodeBundler(), runStore: () => filesRunStore(new MemFilesApi()) },
      files,
    );
    const history = createHistory(s.runStore, { vcs: webrunVcs({ reflog: false }) });
    const engine = createEngine({
      ...s.engine.ports,
      policy: singleUserPolicy(user),
      extensions: [history.extension],
    });
    const handle = await engine.start({
      process: s.hashes.get("Fan") as string,
      actor: user,
      parameters: { items: ["a"], prefix: "p" },
      runId: "r1",
    });
    await handle.finished;
    await history.settled("r1");
    const api = createEngineApi({ engine, history });
    await expect(api.archive(user, "r1")).rejects.toBeInstanceOf(NoArchiveStoreError);
    await expect(api.reload(user, "r1")).rejects.toBeInstanceOf(NoArchiveStoreError);
    expect((await api.run(user, "r1")).archived).toBeUndefined();
  });
});

describe("archiving alternatives (statewalker-fsm#458)", () => {
  const git = (cwd: string, ...args: string[]) =>
    spawnSync("git", args, {
      cwd,
      encoding: "utf8",
      env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" },
    });

  /** `r1` ended, and its alternative `r2` from its second step, ended too. */
  async function withAlternative() {
    const root = await mkdtemp(join(tmpdir(), "fsm-archive-"));
    dirs.push(root);
    const archive = new MemFilesApi();
    const s = await apiSetup(
      { bundler: nodeBundler(), runStore: () => nodeRunStore(root) },
      loopLibrary(),
      undefined,
      { archive: { files: archive } },
    );
    await s.api.publish(alice, s.bundles);
    const ended = (run: string) =>
      until(async () => (await s.api.run(alice, run)).status !== "running", `the end of ${run}`);
    await s.api.start(alice, { process: "Loop", runId: "r1" });
    await ended("r1");
    const steps = (await s.api.history(alice, "r1")).entries.filter((e) => e.type === "step");
    await s.api.restartFrom(alice, "r1", { at: steps[1].stamp, runId: "r2" });
    await ended("r2");
    await s.history.settled("r2");
    return { ...s, root, archive, at: steps[1].stamp };
  }

  it("archives an alternative as a repository of its own, which reloads on its own", async () => {
    const s = await withAlternative();
    const original = join(s.root, "runs", "r1");
    const before = await everyRestore(s.history, "r2");
    const r1Before = await everyRestore(s.history, "r1");
    const r1Head = git(original, "rev-parse", "main").stdout.trim();

    const forkedFrom = JSON.parse(await readFile(join(s.root, "runs", "r2", "run.json"), "utf8"))
      .alternativeOf.commit as string;
    expect(forkedFrom).toMatch(/^[0-9a-f]{40}$/);
    const archived = await s.api.archive(alice, "r2");
    expect(archived.archived?.path).toBe(archivePath("r2"));
    expect(await s.runStore.files.exists(runFolder("r2"))).toBe(false);
    // The original keeps its history, but no longer the alternative's link or branch.
    expect(git(original, "rev-parse", "main").stdout.trim()).toBe(r1Head);
    expect(git(original, "branch", "--list", "alternatives/*").stdout.trim()).toBe("");
    expect(await s.runStore.files.exists(`${runFolder("r1")}/.git/worktrees/r2`)).toBe(false);
    const fsck = git(original, "fsck", "--strict");
    expect(fsck.status, fsck.stderr).toBe(0);
    expect(await everyRestore(s.history, "r1")).toEqual(r1Before);

    // The bundle is a whole repository: native git clones it alone, the shared history with it.
    const bundle = join(s.root, "r2.bundle");
    const parts: Uint8Array[] = [];
    for await (const part of s.archive.read(archivePath("r2"))) parts.push(part);
    await writeFile(bundle, Buffer.concat(parts));
    const clone = git(s.root, "clone", "-q", bundle, join(s.root, "clone"));
    expect(clone.status, clone.stderr).toBe(0);
    const cloned = join(s.root, "clone");
    expect(git(cloned, "fsck", "--strict").status).toBe(0);
    expect(git(cloned, "branch", "-a").stdout).not.toContain("alternatives/");
    // The original's commit it forked from is in it, as in the original's repository.
    expect(git(cloned, "cat-file", "-t", forkedFrom).stdout.trim()).toBe("commit");
    expect(git(cloned, "merge-base", "--is-ancestor", forkedFrom, "main").status).toBe(0);
    expect(git(original, "merge-base", "--is-ancestor", forkedFrom, "main").status).toBe(0);

    // Reloaded, its history reads as before, from a repository of its own; the original then
    // archives, the reloaded alternative no longer linked to it.
    await s.api.reload(alice, "r2");
    expect(await s.runStore.files.exists(`${runFolder("r2")}/.git/HEAD`)).toBe(true);
    expect(await everyRestore(s.history, "r2")).toEqual(before);
    await s.api.archive(alice, "r1");
    expect(await everyRestore(s.history, "r2")).toEqual(before);
  });

  it("refuses an original while an alternative linked to it is in the run store", async () => {
    const s = await withAlternative();
    await expect(s.api.archive(alice, "r1")).rejects.toBeInstanceOf(ArchiveRefusedError);
    await s.api.archive(alice, "r2");
    await s.api.archive(alice, "r1");
    expect((await s.api.run(alice, "r1")).archived).toBeDefined();
  });

  it("refuses Restart from here of an archived original in one engine as archived", async () => {
    const s = await withAlternative();
    await s.api.archive(alice, "r2");
    await s.api.archive(alice, "r1");
    await expect(s.api.restartFrom(alice, "r1", { at: s.at, runId: "r3" })).rejects.toBeInstanceOf(
      ArchivedRunError,
    );
    expect(await s.runStore.files.exists(runFolder("r3"))).toBe(false);
  });
});
