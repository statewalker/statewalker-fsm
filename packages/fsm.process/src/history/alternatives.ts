// Alternatives (Restart from here): a new run that continues another run from a point of its
// history. Its history is a branch of the original's run repository: the alternative has its own
// run id and run folder (its working state: logs, data, snapshots), linked to the original's `.git`
// as a git linked worktree on the branch `alternatives/<alt>`; its first commit's parent is the
// original's run commit at or before the point, so the history before it is shared, not copied.
// The original is never changed (only its `.git` gains the branch and the worktree's link files).
import {
  type Actor,
  AGENT_JOB,
  type AgentBinding,
  agentCallKey,
  agentJobKey,
  branchJobRecord,
  branchPointOf,
  chunkFile,
  chunkPath,
  chunkStamp,
  dataPath,
  type Engine,
  type JobBranchPolicy,
  type JobRecord,
  jobPath,
  jobStore,
  RUN_RECORD,
  runFilePath,
  runFolder,
  runningJobRecord,
  SPAWN_JOB,
  sharedPath,
  snapshotPath,
  stampTime,
} from "../core/index.ts";
import type { History } from "./history.ts";
import { cutChunk, listChunks } from "./log.ts";
import type { RunRecord } from "./records.ts";
import type { OpenedBlob, RunRepositoryReader, RunVcs } from "./repository.ts";
import {
  commitMessage,
  indexEntryOf,
  isHistoryPath,
  writeIndexEntry,
  writeRunRecord,
  writeSnapshot,
} from "./run-files.ts";

/** The branch of an alternative in its original's run repository. */
export const alternativeBranch = (alt: string) => `alternatives/${alt}`;

/** The message of an alternative's first commit: it starts with its stamp, as every run commit. */
const alternativeMessage = (stamp: string, run: string) =>
  commitMessage(stamp, `alternative of ${run} at ${stamp}`);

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

/**
 * Whether two opened files hold the same bytes, read side by side a chunk at a time (never held
 * whole): their sizes first, then their SHA-256 when both are known (LFS objects), else the bytes.
 */
async function sameContent(a: OpenedBlob | undefined, b: OpenedBlob | undefined) {
  if (!a || !b || a.size !== b.size) return false;
  if (a.sha256 && b.sha256) return a.sha256 === b.sha256;
  const left = a.content[Symbol.asyncIterator]();
  const right = b.content[Symbol.asyncIterator]();
  let x: Uint8Array = new Uint8Array(0);
  let y: Uint8Array = new Uint8Array(0);
  try {
    for (;;) {
      if (!x.length) {
        const next = await left.next();
        x = next.done ? x : next.value;
        if (next.done) return !y.length && (await right.next()).done === true;
      }
      if (!y.length) {
        const next = await right.next();
        if (next.done) return false;
        y = next.value;
      }
      const n = Math.min(x.length, y.length);
      for (let i = 0; i < n; i++) if (x[i] !== y[i]) return false;
      x = x.subarray(n);
      y = y.subarray(n);
    }
  } finally {
    await left.return?.();
    await right.return?.();
  }
}

/** Every file path of a commit's tree below `path`. */
async function* treeFiles(
  repo: RunRepositoryReader,
  commit: string,
  path = "",
): AsyncGenerator<string> {
  for (const name of await repo.list(commit, path)) {
    const full = path ? `${path}/${name}` : name;
    if (await repo.treeId(commit, full)) yield* treeFiles(repo, commit, full);
    else yield full;
  }
}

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
  /**
   * How it takes the original's jobs, by kind (`live` by default): see `branchJobRecord`. A job
   * whose outcome was recorded before the point is inherited either way.
   */
  jobs?: JobBranchPolicy;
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
): Promise<void> {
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
  const original = await vcs.read(files, from);
  if (!original) throw new Error(`run ${run} has no repository`);
  const parent = state.commit;
  const repo = await vcs.worktree(files, to, {
    repo: original.folder,
    branch: alternativeBranch(alt),
    name: alt,
  });
  const paths: string[] = [];
  const write = async (path: string, bytes: Uint8Array) => {
    await files.write(runFilePath(alt, path), [bytes]);
  };

  // 1. The parent commit's files, checked out (except what the history rewrites below), each
  // streamed from its blob or LFS object (statewalker-fsm#413: a large file is never held).
  for await (const path of treeFiles(original, parent)) {
    if (isHistoryPath(path)) continue;
    const opened = await original.open(parent, path);
    if (opened) await files.write(runFilePath(alt, path), opened.content);
  }

  // 2. The log chunks up to the cursor: whole chunks copied as they are (same blobs), the chunk
  // the cursor falls in cut after it. Only chunks the parent commit does not hold are committed.
  const cursor = state.stamp;
  for (const { instance } of state.instances) {
    for (const name of await listChunks(engine.ports.runStore, run, instance)) {
      if ((chunkStamp(name) as string) > cursor) break;
      const out = cutChunk(await readBytes(files, chunkFile(run, instance, name)), cursor);
      if (!out) continue;
      const path = chunkPath(instance, name);
      await write(path, out);
      if (!same(await original.read(parent, path), out)) paths.push(path);
    }
  }

  // 3. The data and shared files written after the parent commit, as they were at the cursor.
  for (const instance of state.instances) {
    for await (const entry of history.entries(run, instance.instance)) {
      if (entry.stamp > cursor) break;
      if (entry.type !== "write") continue;
      const path = entry.shared ? sharedPath(entry.path) : dataPath(entry.instance, entry.path);
      if (paths.includes(path)) continue;
      // compared and copied as streams: a large write's object is never held whole
      const now = await state.openFile(path);
      if (await sameContent(now, await original.open(parent, path))) continue;
      const reopened = now && (await state.openFile(path));
      if (reopened) await files.write(runFilePath(alt, path), reopened.content);
      else await files.remove(runFilePath(alt, path));
      paths.push(path);
    }
  }

  // 3b. The job records, as they stood at the point (statewalker-root#696): the parent commit's
  // copies are replaced by the original's live records, inherited, copied or dropped by where
  // each one stood in the history at the cursor.
  const snapshots = new Map(state.instances.map((i) => [i.instance, i]));
  const branchTime = stampTime(cursor);
  for (const snapshot of state.instances) {
    const { instance } = snapshot;
    const called = new Set<string>();
    for await (const entry of history.entries(run, instance)) {
      if (entry.stamp > cursor) break;
      if (entry.type === "agent") called.add(agentJobKey(entry.state, entry.visit));
    }
    const ours = jobStore(files, alt, instance);
    for (const r of await ours.list()) {
      if (await ours.remove(r.key)) paths.push(jobPath(instance, r.key));
    }
    for (const r of await jobStore(files, run, instance).list()) {
      const { state: key, visit } = r.by;
      const count = snapshot.visits[key] ?? 0;
      const active = snapshot.machine.path.includes(key) && count === visit;
      let kept: JobRecord | undefined;
      const child = typeof r.handle === "string" ? snapshots.get(r.handle) : undefined;
      if (r.kind === SPAWN_JOB && child) {
        // Its child is the alternative's: running there, or ended as it was at the point.
        kept = child.status === "running" ? runningJobRecord(r) : structuredClone(r);
      } else {
        const point = branchPointOf(r, {
          time: branchTime,
          count,
          active,
          // Every turn of a call recorded by the point (agent-jobs.ts).
          called: called.has(r.kind === AGENT_JOB ? agentCallKey(r.key) : r.key),
        });
        kept = branchJobRecord(r, point, options.jobs?.[r.kind]);
      }
      if (!kept) continue;
      await ours.write(kept);
      if (!paths.includes(jobPath(instance, r.key))) paths.push(jobPath(instance, r.key));
    }
  }

  // 4. The snapshots at the cursor, and the run record with where the alternative comes from.
  for (const snapshot of state.instances)
    paths.push(...(await writeSnapshot(files, alt, snapshot)));
  const { agents: _agents, endedAt: _ended, ...base } = state.run;
  const agents = options.agents ?? state.run.agents;
  const record: RunRecord = {
    ...base,
    run: alt,
    owner: options.owner,
    status: "running",
    startedAt: engine.ports.clock.now(),
    stamp: cursor,
    ...(agents ? { agents } : {}),
    alternativeOf: { run, stamp: cursor, commit: parent },
  };
  await writeRunRecord(files, alt, record);
  paths.push(RUN_RECORD);

  // 5. The alternative's first commit, on its branch, off the original's commit.
  const commit = await repo.commit({
    paths,
    message: alternativeMessage(cursor, run),
    time: engine.ports.clock.now(),
    parent,
  });
  await writeIndexEntry(files, indexEntryOf(record, commit));
}
