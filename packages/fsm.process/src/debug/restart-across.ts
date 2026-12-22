// Restart from here across objects (statewalker/statewalker-root#770). An alternative is a branch
// of its original's run repository: its run folder is a linked worktree of the original's `.git`.
// Where each run has an object of its own, the alternative's object cannot link to a repository
// in another object, so the original's object copies the run: its repository as one git bundle
// (`RunVcs.bundle`) and those of its run folder's working files that its last commit does not hold
// (the log and checkpoints since that commit, which a restart at a recent step reads, and the
// records kept beside the run): the unbundle checks the commit out, so the others are there. The alternative's object unbundles it under the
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
import {
  ArchivedRunError,
  type ArchiveStore,
  holdsContent,
  isStamp,
  type RunLfsObject,
  type RunVcs,
  readIndexEntry,
} from "../history/index.ts";
import {
  type EngineApi,
  type RestartRequest,
  type RunInfo,
  UnknownRunError,
} from "./engine-api.ts";

/**
 * What bundles or unbundles a run: the engine over the object's run store, its vcs, and the host's
 * archive store (where an archived run's copy is read from).
 */
export type RunBundler = { engine: Engine; vcs: RunVcs; archive?: ArchiveStore };

/** A run copied for Restart from here elsewhere: its repository and its working files. */
export type RunCopy = {
  /**
   * The run repository as one git bundle (`RunVcs.bundle`), streamed as it is written
   * (statewalker/statewalker-fsm#410: never held whole). Read once, before `working`: the files
   * skip what of it is left unread.
   */
  bundle: AsyncIterable<Uint8Array>;
  /**
   * The run's LFS objects beside the bundle (statewalker/statewalker-fsm#411), each streamed;
   * read after the bundle and before `working`. Absent: none.
   */
  lfs?: AsyncIterable<RunLfsObject>;
  /**
   * The run folder's files outside `.git` that the bundle's head commit does not hold as they are
   * (statewalker/statewalker-fsm#489: the unbundle checks that commit out), by path in the
   * folder, each read as it is asked for
   * (statewalker/statewalker-fsm#388: no file is held whole). Read once, in order: a file's
   * content is read to its end, or left, before the next file is asked for.
   */
  working: AsyncIterable<RunCopyFile>;
};

/** A working file of a {@link RunCopy}: its path in the run folder and its bytes, streamed. */
export type RunCopyFile = { path: string; content: AsyncIterable<Uint8Array> };

/**
 * The copy of `run` for an alternative made elsewhere: `run.restore` on the run (checked and
 * audited here: the copy holds the whole run). Its working files are read as the copy is. Of an
 * archived run, its archived bundle and LFS objects, read from the archive store as the copy is
 * (an archived run has no working file outside its last commit): the run stays archived
 * (statewalker-fsm#458).
 */
export async function bundleRun(
  { engine, vcs, archive }: RunBundler,
  actor: Actor,
  run: string,
): Promise<RunCopy> {
  if (!vcs.bundle) throw new Error("this vcs bundles no run");
  const files = engine.ports.runStore.files;
  const entry = await readIndexEntry(files, run);
  const folder = runFolder(run);
  const present = entry ? await files.exists(folder) : false;
  if (!entry || (!present && !entry.archived)) throw new UnknownRunError(run);
  const target = { run, process: entry.process };
  if (!(await engine.allowed(actor, "run.restore", target))) {
    throw new AccessDeniedError(`${actor.kind}:${actor.id} may not run.restore on run ${run}`);
  }
  if (!present && entry.archived) {
    const archived = entry.archived;
    if (!archive) throw new ArchivedRunError(run, archived.path);
    const lfsPath = archived.lfs?.path;
    async function* lfs(): AsyncGenerator<RunLfsObject> {
      if (!lfsPath || !archive) return;
      for await (const file of archive.files.list(lfsPath)) {
        if (file.kind !== "file") continue;
        yield { oid: file.name, content: archive.files.read(`${lfsPath}/${file.name}`) };
      }
    }
    async function* none(): AsyncGenerator<RunCopyFile> {}
    return { bundle: archive.files.read(archived.path), lfs: lfs(), working: none() };
  }
  const { bundle, lfs, head } = await vcs.bundle(files, folder);
  // The bundle's head, which its unbundle checks out (statewalker/statewalker-fsm#489): a working
  // file it holds as it is stays out of the copy. The head is the bundle's own, never the
  // branch's again (a commit since would hide a file the bundle holds older). The paths now (the
  // bundle's moment); each file's bytes, and whether its head holds them, as the copy is read.
  const repo = await vcs.read(files, folder);
  const paths: string[] = [];
  for await (const file of files.list(folder, { recursive: true })) {
    const path = file.path.slice(folder.length + 1);
    if (file.kind !== "file" || path === ".git" || path.startsWith(".git/")) continue;
    paths.push(path);
  }
  async function* working(): AsyncGenerator<RunCopyFile> {
    for (const path of paths) {
      const full = `${folder}/${path}`;
      const committed = repo ? await repo.open(head, path) : undefined;
      if (committed && (await holdsContent(committed, files.read(full)))) continue;
      yield { path, content: files.read(full) };
    }
  }
  return { bundle, lfs, working: working() };
}

/**
 * Restart from here in the alternative's own object: the original's copy, fetched by `copyOf`
 * from the original's own engine (never taken from a caller: it is the alternative's history,
 * statewalker/statewalker-fsm#387), unbundled under the original's id with its working files,
 * unless it is there already, then the alternative made by the object's engine API
 * (`request.runId` names it). Everything that can refuse the restart is checked before the copy
 * is fetched (the ids, the stamp, `run.restore` and, paused, `run.control` on the original, the
 * alternative's id free), and a copy this call wrote is removed again when the restart fails: a
 * refused restart leaves the object as it was.
 */
export async function restartFromBundle(
  bundler: RunBundler & { api: EngineApi },
  actor: Actor,
  run: string,
  copyOf: (actor: Actor, run: string) => Promise<RunCopy>,
  request: RestartRequest & { runId: string },
): Promise<RunInfo> {
  // One restart of an alternative's id at a time in an engine, reserved before the first await:
  // a second one is refused before it can remove what the first wrote.
  const alt = request.runId;
  const pending = restarting.get(bundler.engine) ?? new Set<string>();
  restarting.set(bundler.engine, pending);
  if (pending.has(alt)) throw new RunIdError(alt, "is taken by an existing run");
  pending.add(alt);
  try {
    return await restartReserved(bundler, actor, run, copyOf, request);
  } finally {
    pending.delete(alt);
  }
}

/** The alternatives' ids an engine restarts into now. */
const restarting = new WeakMap<Engine, Set<string>>();

async function restartReserved(
  { engine, vcs, api }: RunBundler & { api: EngineApi },
  actor: Actor,
  run: string,
  copyOf: (actor: Actor, run: string) => Promise<RunCopy>,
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
  for (const act of request.paused
    ? (["run.restore", "run.control"] as const)
    : (["run.restore"] as const)) {
    // Audited, as the original's engine audits them: they are checked here before it is asked.
    if (!(await engine.allowed(actor, act, target))) {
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
      const copy = await copyOf(actor, run);
      const working = copy.working[Symbol.asyncIterator]();
      try {
        await vcs.unbundle(files, folder, copy.bundle, copy.lfs);
        for (let next = await working.next(); !next.done; next = await working.next()) {
          await files.write(`${folder}/${next.value.path}`, next.value.content);
        }
      } finally {
        // A copy left unread (a failed unbundle or write) lets its source go.
        await working.return?.();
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
