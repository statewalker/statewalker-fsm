// Alternatives (Restart from here): a new run that continues another run from a point of its
// history. Its history is a branch of the original's run repository: the alternative has its own
// run id and run folder (its working state: logs, data, snapshots), linked to the original's `.git`
// as a git linked worktree on the branch `alternatives/<alt>`; its first commit's parent is the
// original's run commit at or before the point, so the history before it is shared, not copied.
// The original is never changed (only its `.git` gains the branch and the worktree's link files).
import {
  type Actor,
  type AgentBinding,
  type Engine,
  instancePath,
  RUN_INDEX,
  type RunHandle,
  runFolder,
} from "../core/index.ts";
import type { HistoryEntry } from "./entries.ts";
import type { History } from "./history.ts";
import type { AlternativeOf, RunIndexEntry, RunRecord } from "./records.ts";
import type { RunRepository, RunVcs } from "./repository.ts";

export const alternativeBranch = (alt: string) => `alternatives/${alt}`;

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const toJson = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

async function readBytes(files: Engine["ports"]["runStore"]["files"], path: string) {
  const parts: Uint8Array[] = [];
  let size = 0;
  for await (const p of files.read(path)) {
    parts.push(p);
    size += p.length;
  }
  const out = new Uint8Array(size);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

const same = (a: Uint8Array | undefined, b: Uint8Array | undefined) =>
  !!a && !!b && a.length === b.length && a.every((x, i) => x === b[i]);

/** Every file path of a commit's tree below `path`. */
async function* treeFiles(repo: RunRepository, commit: string, path = ""): AsyncGenerator<string> {
  for (const name of await repo.list(commit, path)) {
    const full = path ? `${path}/${name}` : name;
    if (await repo.treeId(commit, full)) yield* treeFiles(repo, commit, full);
    else yield full;
  }
}

/** What the history writes itself at a commit: rewritten for the alternative, not checked out. */
const isRecordPath = (path: string) =>
  path === "run.json" || /^instances\/[^/]+\/(snapshot\.json|log\/)/.test(path);

export type AlternativeOptions = {
  /** The original run. */
  run: string;
  /** The point: a history stamp of the original (best a step's: see the engine API). */
  at: string;
  /** The alternative's run id. */
  alt: string;
  /** Who restarts it: the alternative's owner. */
  owner: Actor;
  /** The alternative's binding of agent adapters (the original's when absent). */
  agents?: AgentBinding;
  /** Starts it paused: its proposals wait for a debugger. */
  paused?: boolean;
};

/**
 * Restarts the run `run` from the stamp `at` as the new run `alt`: restores the original at the
 * cursor, writes the alternative's run folder (run.json with `alternativeOf`, the snapshots, the
 * data and shared files, the log chunks up to the cursor), commits it on `alternatives/<alt>` in
 * the original's repository with the original's commit at or before the cursor as parent, writes
 * its run index entry and resumes it on the engine. The original is not touched.
 */
export async function restartFrom(
  history: History,
  engine: Engine,
  vcs: RunVcs,
  options: AlternativeOptions,
): Promise<RunHandle> {
  const { run, at, alt } = options;
  if (!vcs.worktree) throw new Error("this vcs cannot link a worktree");
  const files = engine.ports.runStore.files;
  const from = runFolder(run);
  const to = runFolder(alt);
  if (await files.exists(to)) throw new Error(`run ${alt} exists`);

  const state = await history.restore(run, at);
  if (state.run.status !== "running") {
    throw new RangeError(`run ${run} had ended (${state.run.status}) at ${at}: nothing to restart`);
  }
  const original = await vcs.open(files, from);
  const parent = state.commit;
  const repo = await vcs.worktree(files, to, {
    repo: original.branch === "main" ? from : await repoOf(files, from),
    branch: alternativeBranch(alt),
    name: alt,
  });
  const paths: string[] = [];
  const write = async (path: string, bytes: Uint8Array) => {
    await files.write(`${to}/${path}`, [bytes]);
  };

  // 1. The parent commit's files, checked out (except what the history rewrites below).
  for await (const path of treeFiles(original, parent)) {
    if (isRecordPath(path)) continue;
    const bytes = await original.read(parent, path);
    if (bytes) await write(path, bytes);
  }

  // 2. The log chunks up to the cursor: whole chunks copied as they are (same blobs), the chunk
  // the cursor falls in cut after it. Only chunks the parent commit does not hold are committed.
  const cursor = state.stamp;
  if (await files.exists(`${from}/instances`)) {
    for await (const dir of files.list(`${from}/instances`)) {
      if (dir.kind !== "directory") continue;
      const logDir = `${from}/${instancePath(dir.name)}/log`;
      if (!(await files.exists(logDir))) continue;
      const names: string[] = [];
      for await (const f of files.list(logDir)) {
        if (f.kind === "file" && f.name.endsWith(".jsonl")) names.push(f.name);
      }
      for (const name of names.sort()) {
        if (name.replace(/\.jsonl$/, "") > cursor) break;
        const bytes = await readBytes(files, `${logDir}/${name}`);
        const text = decoder.decode(bytes);
        const lines = text
          .slice(0, text.lastIndexOf("\n") + 1)
          .split("\n")
          .filter(Boolean);
        const kept = lines.filter((l) => (JSON.parse(l) as HistoryEntry).stamp <= cursor);
        if (!kept.length) continue;
        const out =
          kept.length === lines.length && text.endsWith("\n")
            ? bytes
            : encoder.encode(`${kept.join("\n")}\n`);
        const path = `${instancePath(dir.name)}/log/${name}`;
        await write(path, out);
        if (!same(await original.read(parent, path), out)) paths.push(path);
      }
    }
  }

  // 3. The data and shared files written after the parent commit, as they were at the cursor.
  for (const instance of state.instances) {
    for await (const entry of history.entries(run, instance.instance)) {
      if (entry.stamp > cursor) break;
      if (entry.type !== "write") continue;
      const path = entry.shared
        ? `shared/${entry.path}`
        : `${instancePath(entry.instance)}/data/${entry.path}`;
      if (paths.includes(path)) continue;
      const bytes = await state.readFile(path);
      const before = await original.read(parent, path);
      if (same(bytes, before)) continue;
      if (bytes) await write(path, bytes);
      else await files.remove(`${to}/${path}`);
      paths.push(path);
    }
  }

  // 4. The snapshots at the cursor, and run.json with where the alternative comes from.
  for (const snapshot of state.instances) {
    const path = `${instancePath(snapshot.instance)}/snapshot.json`;
    await write(path, encoder.encode(toJson(snapshot)));
    paths.push(path);
  }
  const { agents: _agents, endedAt: _ended, ...base } = state.run;
  const agents = options.agents ?? state.run.agents;
  const record: RunRecord & { alternativeOf: AlternativeOf } = {
    ...base,
    run: alt,
    owner: options.owner,
    status: "running",
    startedAt: engine.ports.clock.now(),
    stamp: cursor,
    ...(agents ? { agents } : {}),
    alternativeOf: { run, stamp: cursor, commit: parent },
  };
  await write("run.json", encoder.encode(toJson(record)));
  paths.push("run.json");

  // 5. The alternative's first commit, on its branch, off the original's commit.
  const commit = await repo.commit({
    paths,
    message: `${cursor} alternative of ${run} at ${cursor}`,
    time: engine.ports.clock.now(),
    parent,
  });
  const { layout: _layout, ...rest } = record;
  const entry: RunIndexEntry & { alternativeOf: AlternativeOf } = { ...rest, commit };
  await files.write(`${RUN_INDEX}/${alt}.json`, [encoder.encode(toJson(entry))]);

  // 6. It runs on, live, from there.
  return history.resume(alt, { paused: options.paused === true });
}

/** The run folder holding the repository a linked run folder's `.git` file names. */
async function repoOf(files: Engine["ports"]["runStore"]["files"], dir: string): Promise<string> {
  const text = decoder.decode(await readBytes(files, `${dir}/.git`));
  const admin = /^gitdir: (.+)$/m.exec(text)?.[1].trim() ?? "";
  // `../<orig>/.git/worktrees/<name>` → `/runs/<orig>`
  const m = /^\.\.\/([^/]+)\/\.git\/worktrees\/[^/]+$/.exec(admin);
  if (!m) throw new Error(`unexpected gitdir ${admin}`);
  return runFolder(m[1]);
}
