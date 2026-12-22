// Archiving finished runs (statewalker-root#664): the lifecycle of a run's archive. A finished
// run's repository goes to the host's archive store as one bundle (the vcs layer's `bundle`), its
// run index entry says `archived`, and its run folder leaves the run store. A reload brings it back
// (into the run store, or into another store for a read-only look) from the bundle, which stays.
// The bundle's bytes are the vcs layer's; this module never reads them.
import {
  archiveLfsFolder,
  archivePath,
  RUNS_ROOT,
  type RunFiles,
  type RunStore,
  runFolder,
} from "../core/index.ts";
import { checkLayout, type RunIndexEntry } from "./records.ts";
import type { RunLfsObject, RunVcs } from "./repository.ts";
import { readIndexEntry, readRunRecord, writeIndexEntry } from "./run-files.ts";

/** A run that is archived: it must be reloaded before it is read. */
export class ArchivedRunError extends Error {
  constructor(
    readonly run: string,
    readonly path: string,
  ) {
    super(`run ${run} is archived at ${path}: reload it first`);
    this.name = "ArchivedRunError";
  }
}

/** A run that cannot be archived now, and why. */
export class ArchiveRefusedError extends Error {
  constructor(run: string, why: string) {
    super(`run ${run} cannot be archived: ${why}`);
    this.name = "ArchiveRefusedError";
  }
}

/**
 * A run that cannot be archived now: alternatives restarted from it in other objects still read
 * its history lazily (statewalker-fsm#493). It can be archived once they completed.
 */
export class IncompleteAlternativesError extends ArchiveRefusedError {
  readonly alternatives: string[];
  constructor(
    readonly run: string,
    alternatives: readonly string[],
  ) {
    const sorted = [...alternatives].sort();
    super(
      run,
      `its alternatives ${sorted.join(", ")} still read its history: they must complete first`,
    );
    this.name = "IncompleteAlternativesError";
    this.alternatives = sorted;
  }
}

/**
 * What a run's history waits for before it leaves (a port, statewalker-fsm#493): the record of
 * the alternatives restarted from it that still read its history. `hold` refuses with
 * {@link IncompleteAlternativesError} while the run has one; otherwise it holds the run (no
 * alternative begins from it) until the returned release is called.
 */
export type DependentsGuard = {
  hold(run: string): Promise<() => void>;
};

/** A run that cannot be reloaded now, and why: it is not archived, or its folder is there. */
export class ReloadRefusedError extends Error {
  constructor(run: string, why: string) {
    super(`run ${run} cannot be reloaded: ${why}`);
    this.name = "ReloadRefusedError";
  }
}

/** A history without an archive store: it neither archives nor reloads a run. */
export class NoArchiveStoreError extends Error {
  constructor() {
    super("this history has no archive store");
    this.name = "NoArchiveStoreError";
  }
}

/** The host's archive store (a port): where finished runs' bundles go, cold storage or not. */
export type ArchiveStore = { files: RunFiles };

export type ArchiveContext = {
  runStore: RunStore;
  vcs: RunVcs;
  /** The host's archive store. */
  archive: ArchiveStore;
  now(): number;
  /** Whether an engine advances the run now. */
  live(run: string): boolean;
  /** The alternatives a run waits for before it is archived (none: it waits for none). */
  dependents?: DependentsGuard;
};

/**
 * Whether the file at `path` holds exactly `length` bytes: a range read of its last byte and the
 * one after it gives one byte (an empty file: none), so nothing is read back but that.
 */
async function storedLength(files: RunFiles, path: string, length: number): Promise<boolean> {
  if (!(await files.exists(path))) return false;
  let read = 0;
  for await (const part of files.read(path, { start: Math.max(length - 1, 0), length: 2 })) {
    read += part.length;
  }
  return read === Math.min(length, 1);
}

/**
 * Archives a finished run: writes its bundle as it is made, checks the stored length, marks its index entry,
 * then removes its run folder. Refused for a run that runs, is live, has no commit, has an
 * alternative linked to its repository still in the run store, or has incomplete alternatives in
 * other objects (its `dependents` guard, statewalker-fsm#493). An alternative (a branch of its
 * original's repository) is archived as its branch alone, with the history it shares: a
 * repository of its own, which reloads alone; its link and branch then leave the original's
 * repository (statewalker-fsm#458).
 */
export async function archiveRun(
  ctx: ArchiveContext,
  run: string,
): Promise<{ bytes: number; commit: string; path: string }> {
  // Held from the first check to the folder's removal: no alternative begins from it meanwhile.
  const release = ctx.dependents ? await ctx.dependents.hold(run) : undefined;
  try {
    return await archiveHeld(ctx, run);
  } finally {
    release?.();
  }
}

async function archiveHeld(
  ctx: ArchiveContext,
  run: string,
): Promise<{ bytes: number; commit: string; path: string }> {
  const { runStore, vcs, archive } = ctx;
  const files = runStore.files;
  if (!vcs.bundle) throw new ArchiveRefusedError(run, "the vcs layer cannot write bundles");
  const record = await readRunRecord(files, run);
  const entry = await readIndexEntry(files, run);
  if (!record || !entry) throw new ArchiveRefusedError(run, "there is no such run");
  checkLayout(run, record);
  if (entry.archived) throw new ArchiveRefusedError(run, "it is archived already");
  if (record.status === "running" || ctx.live(run)) {
    throw new ArchiveRefusedError(run, "it has not ended");
  }
  const folder = runFolder(run);
  const repo = await vcs.read(files, folder);
  const commit = await repo?.head();
  if (!repo || !commit) throw new ArchiveRefusedError(run, "its folder holds no repository");
  // A shallow copy of an original still completing in the background (statewalker-fsm#492): its
  // archive would lack the history it shares.
  if (await vcs.incomplete?.(files, folder)) {
    throw new ArchiveRefusedError(run, "its copy of its original is still being completed");
  }
  // An alternative linked to its original's repository: archived as its branch alone, then
  // unlinked from it (statewalker-fsm#458).
  const linked = repo.folder !== folder;
  if (linked && (!record.alternativeOf || !vcs.unlink)) {
    throw new ArchiveRefusedError(run, "its folder holds no repository of its own");
  }
  for await (const other of files.list(RUNS_ROOT)) {
    if (other.kind !== "directory" || other.name === run) continue;
    const otherRecord = await readRunRecord(files, other.name).catch(() => undefined);
    if (!otherRecord?.alternativeOf) continue;
    // An alternative is a branch of the repository it links to (its original's, or the one its
    // original links to): refused while one is linked to this run's, or is an alternative of
    // this run (an alternative of an alternative needs its original's history).
    const otherRepo = await vcs.read(files, runFolder(other.name)).catch(() => undefined);
    if (otherRecord.alternativeOf.run === run || otherRepo?.folder === folder) {
      if (otherRepo && otherRepo.folder === runFolder(other.name)) continue;
      throw new ArchiveRefusedError(run, `its alternative ${other.name} is in the run store`);
    }
  }
  // Streamed into the archive store as it is written, counted on the way: never held whole
  // (statewalker-fsm#410). Each stored file is checked before anything is removed: as long as
  // what was written (its last byte there, nothing after it), without reading it back.
  const { bundle, lfs } = await vcs.bundle(files, folder);
  const store = async (path: string, content: AsyncIterable<Uint8Array>) => {
    let bytes = 0;
    await archive.files.write(
      path,
      (async function* () {
        for await (const chunk of content) {
          bytes += chunk.length;
          yield chunk;
        }
      })(),
    );
    if (!(await storedLength(archive.files, path, bytes))) {
      throw new Error(`the archive of ${run} did not store whole`);
    }
    return bytes;
  };
  const path = archivePath(run);
  const bytes = await store(path, bundle);
  // The LFS objects beside the bundle, one file each (statewalker-fsm#411).
  const lfsPath = archiveLfsFolder(run);
  let objects = 0;
  let lfsBytes = 0;
  for await (const object of lfs) {
    const stored = await store(`${lfsPath}/${object.oid}`, object.content);
    if (object.size !== undefined && stored !== object.size) {
      throw new Error(`the archive of ${run}: the LFS object ${object.oid} did not store whole`);
    }
    objects++;
    lfsBytes += stored;
  }
  const archived: RunIndexEntry = {
    ...entry,
    archived: {
      at: ctx.now(),
      path,
      bytes,
      ...(objects > 0 ? { lfs: { path: lfsPath, objects, bytes: lfsBytes } } : {}),
    },
  };
  await writeIndexEntry(files, archived);
  if (linked) await vcs.unlink?.(files, folder);
  await files.remove(folder);
  return { bytes, commit, path };
}

/**
 * Reloads an archived run from its bundle: into the run store (the run is no longer archived), or
 * into `into` (a store of its own, for a read-only look: the run stays archived).
 */
export async function reloadRun(
  ctx: ArchiveContext,
  run: string,
  options: { into?: RunStore } = {},
): Promise<void> {
  const { runStore, vcs, archive } = ctx;
  if (!vcs.unbundle) throw new Error("the vcs layer cannot read bundles");
  const entry = await readIndexEntry(runStore.files, run);
  if (!entry?.archived) throw new ReloadRefusedError(run, "it is not archived");
  const target = options.into ?? runStore;
  if (await target.files.exists(runFolder(run))) {
    throw new ReloadRefusedError(run, "it has a folder in the store it would be reloaded into");
  }
  // Read as it is loaded: the pack goes into the repository as it comes (statewalker-fsm#410),
  // then each LFS object beside it into the LFS store (#411).
  const lfsPath = entry.archived.lfs?.path;
  const lfs = async function* (): AsyncGenerator<RunLfsObject> {
    if (!lfsPath) return;
    for await (const file of archive.files.list(lfsPath)) {
      if (file.kind !== "file") continue;
      yield { oid: file.name, content: archive.files.read(`${lfsPath}/${file.name}`) };
    }
  };
  await vcs.unbundle(target.files, runFolder(run), archive.files.read(entry.archived.path), lfs());
  const { archived: _archived, ...reloaded } = entry;
  await writeIndexEntry(target.files, options.into ? entry : reloaded);
}

/** Throws an `ArchivedRunError` when the run is archived and its folder is not in the store. */
export async function checkNotArchived(runStore: RunStore, run: string): Promise<void> {
  if (await runStore.files.exists(runFolder(run))) return;
  const entry = await readIndexEntry(runStore.files, run);
  if (entry?.archived) throw new ArchivedRunError(run, entry.archived.path);
}
