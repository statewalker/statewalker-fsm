// Restart from here across objects (statewalker/statewalker-root#770). An alternative is a branch
// of its original's run repository: its run folder is a linked worktree of the original's `.git`.
// Where each run has an object of its own, the alternative's object cannot link to a repository
// in another object, so the original's object copies the run: its repository as one git bundle
// (`RunVcs.bundle`) and its run folder's working files (the log and checkpoints since its last
// commit, which a restart at a recent step reads). The alternative's object unbundles it under the
// original's run id, beside its own run, writes the working files back, then makes the
// alternative there as in one engine. The original is never changed; its
// copy in the alternative's object is only the base of the alternative's history (the object
// advances the alternative alone).
import {
  AccessDeniedError,
  type Actor,
  type Engine,
  isRunId,
  RunIdError,
  runFolder,
  runIndexPath,
} from "../core/index.ts";
import { isStamp, type RunVcs, readIndexEntry } from "../history/index.ts";
import {
  type EngineApi,
  type RestartRequest,
  type RunInfo,
  UnknownRunError,
} from "./engine-api.ts";

/** What bundles or unbundles a run: the engine over the object's run store, and its vcs. */
export type RunBundler = { engine: Engine; vcs: RunVcs };

/** A run copied for Restart from here elsewhere: its repository and its working files. */
export type RunCopy = {
  /** The run repository as one git bundle (`RunVcs.bundle`). */
  bundle: Uint8Array;
  /** The run folder's files outside `.git`, as they are now, by path in the folder. */
  working: Array<{ path: string; content: Uint8Array }>;
};

async function bytesOf(content: AsyncIterable<Uint8Array>): Promise<Uint8Array> {
  const parts: Uint8Array[] = [];
  for await (const part of content) parts.push(part);
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

/**
 * The copy of `run` for an alternative made elsewhere: `run.restore` on the run (checked and
 * audited here: the copy holds the whole run).
 */
export async function bundleRun(
  { engine, vcs }: RunBundler,
  actor: Actor,
  run: string,
): Promise<RunCopy> {
  if (!vcs.bundle) throw new Error("this vcs bundles no run");
  const files = engine.ports.runStore.files;
  const entry = await readIndexEntry(files, run);
  const folder = runFolder(run);
  if (!entry || !(await files.exists(folder))) throw new UnknownRunError(run);
  const target = { run, process: entry.process };
  if (!(await engine.allowed(actor, "run.restore", target))) {
    throw new AccessDeniedError(`${actor.kind}:${actor.id} may not run.restore on run ${run}`);
  }
  const bundle = await vcs.bundle(files, folder);
  const working: RunCopy["working"] = [];
  for await (const file of files.list(folder, { recursive: true })) {
    const path = file.path.slice(folder.length + 1);
    if (file.kind !== "file" || path === ".git" || path.startsWith(".git/")) continue;
    working.push({ path, content: await bytesOf(files.read(file.path)) });
  }
  return { bundle, working };
}

/**
 * Restart from here in the alternative's own object: `copy` (the original's) unbundled under the
 * original's id with its working files, unless it is there already, then the alternative made by
 * the object's engine API (`request.runId` names it). Everything that can refuse the restart is
 * checked before the copy is written (the ids, the stamp, `run.restore` and, paused,
 * `run.control` on the original, the alternative's id free), and a copy this call wrote is
 * removed again when the restart fails: a refused restart leaves the object as it was.
 */
export async function restartFromBundle(
  { engine, vcs, api }: RunBundler & { api: EngineApi },
  actor: Actor,
  run: string,
  copy: RunCopy,
  request: RestartRequest & { runId: string },
): Promise<RunInfo> {
  if (!vcs.unbundle) throw new Error("this vcs unbundles no run");
  const files = engine.ports.runStore.files;
  const alt = request.runId;
  if (!isRunId(run)) throw new RangeError(`${JSON.stringify(run)} is not a run id`);
  if (!isRunId(alt) || alt === run) throw new RunIdError(alt, "is not a valid alternative's id");
  if (!isStamp(request.at)) throw new RangeError(`${JSON.stringify(request.at)} is not a stamp`);
  const entry = await readIndexEntry(files, run);
  if (!entry) throw new UnknownRunError(run);
  const target = { run, process: entry.process };
  const { policy } = engine.ports;
  for (const act of request.paused
    ? (["run.restore", "run.control"] as const)
    : (["run.restore"] as const)) {
    if (!(await policy.can(actor, act, target))) {
      throw new AccessDeniedError(`${actor.kind}:${actor.id} may not ${act} on run ${run}`);
    }
  }
  if (engine.handle(alt) || (await files.exists(runFolder(alt)))) {
    throw new RunIdError(alt, "is taken by an existing run");
  }
  const folder = runFolder(run);
  const copied = !(await files.exists(folder));
  try {
    if (copied) {
      await vcs.unbundle(files, folder, copy.bundle);
      for (const { path, content } of copy.working) {
        await files.write(`${folder}/${path}`, [content]);
      }
    }
    return await api.restartFrom(actor, run, request);
  } catch (error) {
    // A live alternative (a paused restart that failed after it resumed) keeps its copy: its
    // history is a worktree of it. Otherwise nothing of a failed restart stays: an alternative
    // it wrote (its folder, its run index entry) goes with the copy.
    if (engine.handle(alt)) throw error;
    await files.remove(runFolder(alt)).catch(() => false);
    await files.remove(runIndexPath(alt)).catch(() => false);
    if (copied) await files.remove(folder).catch(() => false);
    throw error;
  }
}

/**
 * The federation's `restart` over two of its objects' operations: the original's copy, then the
 * restart from it in the alternative's object.
 */
export function restartAcross(options: {
  bundle(actor: Actor, run: string): Promise<RunCopy>;
  restart(
    actor: Actor,
    run: string,
    copy: RunCopy,
    request: RestartRequest & { runId: string },
  ): Promise<RunInfo>;
}) {
  return async (actor: Actor, run: string, request: RestartRequest & { runId: string }) =>
    options.restart(actor, run, await options.bundle(actor, run), request);
}
