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
import {
  ArchivedRunError,
  type ArchiveStore,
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
   * The run folder's files outside `.git`, by path in the folder, each read as it is asked for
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
  /** PROTOTYPE #415: the working files alone (an empty bundle): the partial clone fetches the rest. */
  options: { workingOnly?: boolean } = {},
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
  const { bundle, lfs } = options.workingOnly
    ? { bundle: (async function* () {})(), lfs: undefined }
    : await vcs.bundle(files, folder);
  // The paths now (the bundle's moment); each file's bytes as the copy is read.
  const paths: string[] = [];
  for await (const file of files.list(folder, { recursive: true })) {
    const path = file.path.slice(folder.length + 1);
    if (file.kind !== "file" || path === ".git" || path.startsWith(".git/")) continue;
    paths.push(path);
  }
  async function* working(): AsyncGenerator<RunCopyFile> {
    for (const path of paths) yield { path, content: files.read(`${folder}/${path}`) };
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
    return await restartReserved(bundler, actor, run, bundleCopier(bundler, copyOf), request);
  } finally {
    pending.delete(alt);
  }
}

/** A way to copy the original's run into the alternative's object, under its run folder. */
type Copier = (actor: Actor, run: string, folder: string, at: string) => Promise<void>;

/** Today's copy: the whole repository as a bundle, its LFS objects, then the working files. */
function bundleCopier(
  { engine, vcs }: RunBundler,
  copyOf: (actor: Actor, run: string) => Promise<RunCopy>,
): Copier {
  return async (actor, run, folder) => {
    if (!vcs.unbundle) throw new Error("this vcs unbundles no run");
    const files = engine.ports.runStore.files;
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
  };
}

/**
 * PROTOTYPE #415 ("partial clone, blobs lazy"): Restart from here with the original's repository
 * as a partial clone: its commits and trees fetched eagerly (filter=blob:none), the blobs the
 * restart reads (the parent commit's tree, head's run.json) in one batch by id, the rest lazily;
 * LFS objects by oid when read; the working files shipped as today (`copyOf`, a copy of the
 * working files alone). An original that cannot be served (archived) is copied as today.
 */
export async function restartFromPartial(
  bundler: RunBundler & { api: EngineApi },
  actor: Actor,
  run: string,
  remote: {
    url: string;
    fetchImpl: (request: Request) => Promise<Response>;
    /** The working files alone (an empty bundle). */
    workingOf: (actor: Actor, run: string) => Promise<RunCopy>;
    /** The whole copy, for an original the partial clone cannot fetch. */
    copyOf: (actor: Actor, run: string) => Promise<RunCopy>;
    marker?: Record<string, unknown>;
  },
  request: RestartRequest & { runId: string },
): Promise<RunInfo> {
  const alt = request.runId;
  const pending = restarting.get(bundler.engine) ?? new Set<string>();
  restarting.set(bundler.engine, pending);
  if (pending.has(alt)) throw new RunIdError(alt, "is taken by an existing run");
  pending.add(alt);
  const files = bundler.engine.ports.runStore.files;
  const partial: Copier = async (by, original, folder, at) => {
    const { partialClone, absentBlobsOf, prefetchBlobs } = await import(
      "../adapters/vcs/partial.ts"
    );
    // The working files first, as today (one subrequest, read to its end): the log they hold
    // gives the restart's point.
    const copy = await remote.workingOf(by, original);
    for await (const _ of copy.bundle) {
      // empty
    }
    for await (const o of copy.lfs ?? []) {
      for await (const _ of o.content) {
        // none expected
      }
    }
    const working = copy.working[Symbol.asyncIterator]();
    try {
      for (let next = await working.next(); !next.done; next = await working.next()) {
        await files.write(`${folder}/${next.value.path}`, next.value.content);
      }
    } finally {
      await working.return?.();
    }
    try {
      await partialClone(files as never, folder, remote.url, remote.fetchImpl, remote.marker);
    } catch (error) {
      // Not served (an archived original): the bundle copy, as today.
      await files.remove(folder).catch(() => false);
      if (!/404|409|not found/i.test(String((error as Error)?.message))) throw error;
      return bundleCopier(bundler, remote.copyOf)(by, original, folder, at);
    }
    // The point (the engine API's: the last step at or before `at`), then its commit and head.
    let point = at;
    try {
      const page = await bundler.api.history(by, original, {});
      for (const e of page.entries) if (e.type === "step" && e.stamp <= at) point = e.stamp;
    } catch {
      // the commit at `at`
    }
    const repo = await bundler.vcs.read(files, folder);
    if (!repo) throw new Error(`the partial clone of ${original} holds no repository`);
    const head = await repo.head();
    let parent: string | undefined;
    for await (const c of repo.log()) {
      if (c.message.split(/\s/, 1)[0] <= point) {
        parent = c.id;
        break;
      }
    }
    const absent = await absentBlobsOf(
      files as never,
      folder,
      parent ? [parent] : [],
      head ? { [head]: ["run.json"] } : {},
    );
    await prefetchBlobs(files as never, folder, remote.url, remote.fetchImpl, absent);
    console.log(`PROTO415 partial clone of ${original}: ${absent.length} eager blobs at ${point}`);
  };
  try {
    return await restartReserved(bundler, actor, run, partial, request);
  } finally {
    pending.delete(alt);
  }
}

/** The alternatives' ids an engine restarts into now. */
const restarting = new WeakMap<Engine, Set<string>>();

async function restartReserved(
  { engine, api }: RunBundler & { api: EngineApi },
  actor: Actor,
  run: string,
  copyInto: Copier,
  request: RestartRequest & { runId: string },
): Promise<RunInfo> {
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
    if (copied) await copyInto(actor, run, folder, request.at);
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
