// The history of runs over a run store. Its extension writes every instance's entries as the
// engine runs (start, steps, writes, end, each with the variables it changed), a working
// checkpoint at every leaf entry (checkpoint.ts) and the run commits of each run repository; its
// reader gives entries back, restores a run at any stamp and resumes a stopped one.

import {
  type Actor,
  type AgentScript,
  type AnswerWrite,
  type ArchiveReference,
  answerRecord,
  closeRecord,
  compareInstances,
  copyCleanup,
  copyTransition,
  createStamper,
  dataPath,
  draftRecord,
  type Engine,
  type EngineEvents,
  type Extension,
  exitReasons,
  type FileReference,
  FileTransferError,
  fileNameOf,
  fileReference,
  formatRunFolderUri,
  INSTANCES,
  type InstanceSnapshot,
  instanceFolderRecords,
  instanceOfFolder,
  instancePath,
  instancesFolder,
  jobPath,
  keptCleanups,
  type MigrationPlan,
  mediaTypeOf,
  parseRunFolderUri,
  parseRunPath,
  parseRunUri,
  pathOf,
  putCleanup,
  ROOT_INSTANCE,
  RUN_RECORD,
  type RunFiles,
  type RunHandle,
  type RunStore,
  readCleanup,
  readRecords,
  readTransition,
  recordsKey,
  runFilePath,
  runFolder,
  runFolderPaths,
  runRelativePath,
  runUriPath,
  SHARED,
  Sha256,
  type StateDataRecord,
  sharedPath,
  snapshotPath,
  stampTime,
  utf8Decode,
  utf8Extents,
} from "../core/index.ts";
import { type AlternativeOptions, restartFrom } from "./alternatives.ts";
import {
  type ArchiveContext,
  type ArchiveStore,
  archiveRun,
  checkNotArchived,
  type DependentsGuard,
  NoArchiveStoreError,
  reloadRun,
} from "./archive.ts";
import { mapAtOnce } from "./at-once.ts";
import { readCheckpoint, uncommitted, writeCheckpoint, writtenCopy } from "./checkpoint.ts";
import { type EndedInstance, readEndedInstances, writeEndedInstances } from "./ended-instances.ts";
import type {
  AgentEntry,
  EditEntry,
  HistoryEntry,
  StartEntry,
  StepEntry,
  TransitionEntry,
  UnstampedEntry,
  VariableChanges,
  WriteEntry,
} from "./entries.ts";
import { below, committedFiles, folderFiles, openFolderFile } from "./folder-files.ts";
import { HistoryLog, type LogOptions, type LogWriter, type ReadOptions } from "./log.ts";
import { applyMigration } from "./migration.ts";
import { clearOutputs, dropEndedOutputs, foldOutputs, outputsEntry } from "./outputs.ts";
import {
  type HistoryPage,
  type LastPageQuery,
  type PageQuery,
  readLastPage,
  readPage,
} from "./pages.ts";
import {
  checkLayout,
  LAYOUT_VERSION,
  type RunIndexEntry,
  type RunQuery,
  type RunRecord,
  type SnapshotRecord,
} from "./records.ts";
import {
  ARCHIVE_FORMATS,
  ARCHIVE_TYPES,
  type ArchiveFile,
  type ArchiveFormat,
  type ByteRange,
  type OpenedBlob,
  type RunRepository,
  type RunRepositoryReader,
  type RunVcs,
} from "./repository.ts";
import { restoreCheckpoints } from "./restore-checkpoints.ts";
import {
  commitMessage,
  commitStamp,
  decodeRunRecord,
  decodeSnapshot,
  indexEntryOf,
  listIndexedRuns,
  readIndexEntry,
  readRunRecord,
  resolveSnapshot,
  snapshotBlobPaths,
  writeIndexEntry,
  writeRunRecord,
} from "./run-files.ts";
import { type RunIndexCacheOptions, runIndexCache } from "./run-index-cache.ts";
import {
  readVisitCheckpoints,
  type VisitCheckpoint,
  writeVisitCheckpoints,
} from "./visit-checkpoints.ts";
import { VisitFold } from "./visits.ts";
import {
  type ContentRef,
  contentFields,
  isRemoval,
  type LoggedContent,
  loggedBytes,
  loggedContent,
  loggedText,
  refersToText,
  refOf,
} from "./write-refs.ts";

export type HistoryOptions = LogOptions & {
  /** How the run index is kept in memory (run-index-cache.ts). */
  runIndex?: RunIndexCacheOptions;
  /** The git layer of run repositories; without it, runs are logged but never committed. */
  vcs?: RunVcs;
  /**
   * The host's archive store: finished runs archived there as bundles (`archive`, `reload`).
   */
  archive?: ArchiveStore;
  /**
   * The alternatives a run waits for before its archive (statewalker-fsm#493): restarted from it
   * in other objects, they still read its history. Without it, a run waits for none.
   */
  dependents?: DependentsGuard;
  /**
   * A run commit happens at the next leaf entry once this many ms passed since the last (60 s);
   * the leaf entries before it are working checkpoints, not commits. In a run whose instances
   * log at once, it waits for 4 entries per instance it takes beyond the first
   * (statewalker-fsm#289).
   */
  logTimeout?: number;
  /**
   * A run commit happens at the next leaf entry once this many entries were logged since the
   * last, as well (10,000): a fast run's restore at a stamp folds at most about that many per
   * instance (statewalker-fsm#245). In a run whose instances log at once, it waits for 4 entries
   * per instance it takes beyond the first (statewalker-fsm#289).
   */
  commitEntries?: number;
  /**
   * Entries of an instance between two snapshot checkpoints a restore at a stamp keeps in memory
   * while it folds (1,000; restore-checkpoints.ts): a later restore of the same commit starts
   * from the nearest one.
   */
  restoreCheckpoints?: number;
  /**
   * Estimated bytes those checkpoints may hold, all runs and commits together (no limit;
   * restore-checkpoints.ts). Durable Objects pass `DURABLE_OBJECT_MEMORY_PROFILE`'s
   * (statewalker-fsm#412).
   */
  restoreCheckpointBytes?: number;
  /**
   * Repacking run repositories (statewalker-fsm#414): a run's loose objects (one stored file
   * each) go into a pack every `every` commits (1,000), once `objects` are loose (25,000), and at
   * the run's end when `atEnd` are (1,000); false never repacks.
   */
  repack?: RepackSettings | false;
};

/** When a run repository is repacked, and how its CPU is paced. */
export type RepackSettings = {
  /** Commits between two repacks of a running run (1,000: one event's slice on a Durable Object). */
  every?: number;
  /** Loose objects that make a repack due as well (`REPACK_MAX_OBJECTS`: one repack's batch). */
  objects?: number;
  /**
   * Loose objects a run's end repacks from (`REPACK_AT_END`, 1,000): a short run's few stay loose,
   * as packing them costs more than they do (about 0.4 s for 800 objects on the Node store).
   */
  atEnd?: number;
  /**
   * Admits a repack at `cost` commits (the engine's pacer, `Pacer.admit`): a promise makes it
   * wait for the next slice. A repack costs the commits since the last one (packing an object
   * takes no more than the commit that wrote it: read, deflated again), and at least one commit
   * per `REPACK_OBJECTS_PER_COMMIT` objects it packs; it packs at most `REPACK_MAX_OBJECTS`, one
   * slice (statewalker-fsm#414).
   */
  pace?(cost: number): Promise<void> | undefined;
  /**
   * Told of a repack that failed (the store refused a write): the commit stands, the objects stay
   * loose (still counted), and the next repack comes `every` commits later, once `objects` more
   * are written, or at the run's end.
   * By default `console.error`.
   */
  onError?(error: unknown, run: string): void;
};

/** Commits between two repacks of a running run, by default. */
export const REPACK_EVERY = 1_000;

/** Loose objects a run's end repacks from, by default. */
export const REPACK_AT_END = 1_000;

/**
 * Loose objects one repack packs at most: a slice's 1,000 commits of 20 files and their trees
 * (25,000 objects) took 10.5-11.6 s of CPU at worst (random bytes), of an event's 30 s
 * (test/scale/repack.scale.test.ts). More are packed by the repacks after it.
 */
export const REPACK_MAX_OBJECTS = 25_000;

/** Objects a repack packs in the CPU of one commit: the measured slice's 25 per commit. */
export const REPACK_OBJECTS_PER_COMMIT = 25;

/** How a repack's failure is told, unless the host says otherwise. */
const reportRepackError = (error: unknown, run: string) =>
  console.error(`repack of run ${run} failed:`, error);

/** A repack's cost in commits, for the pacer: `REPACK_MAX_OBJECTS` cost a whole slice. */
export const repackCost = (objects: number) => Math.ceil(objects / REPACK_OBJECTS_PER_COMMIT);

/** A run as it was at a stamp: what a restore gives. */
export type RunState = {
  run: RunRecord;
  /** The last entry folded in. */
  stamp: string;
  /** The run commit the restore started from. */
  commit: string;
  instances: SnapshotRecord[];
  /** A file of an instance's own data at the stamp; undefined when it did not exist. */
  read(instance: string, path: string): Promise<string | undefined>;
  /** The version of each file of the run's shared data at the stamp. */
  shared: Record<string, string>;
  /** A file of the run's shared data at the stamp; undefined when it did not exist. */
  readShared(path: string): Promise<string | undefined>;
  /** Any file of the run repository at the stamp (a path relative to the run folder). */
  readFile(path: string): Promise<Uint8Array | undefined>;
  /** A range of a file of the run repository at the stamp, streamed. */
  openFile(path: string, range?: ByteRange): Promise<OpenedBlob | undefined>;
  /**
   * The files below a folder of the run repository at the stamp (paths relative to the run
   * folder), sorted. A file removed by then may still be listed: `openFile` finds it missing.
   */
  files(folder: string): Promise<string[]>;
};

/** A file opened for reading: its reference and its bytes (the range asked for). */
export type OpenedFile = { reference: FileReference; content: AsyncIterable<Uint8Array> };

/** A folder opened as one archive: what it is, and its bytes, streamed as they are written. */
export type OpenedArchive = { archive: ArchiveReference; content: AsyncIterable<Uint8Array> };

/** The bytes of a content reference's object, from a run repository. */
const objectContent =
  (repo: RunRepositoryReader) =>
  async (ref: ContentRef): Promise<AsyncIterable<Uint8Array> | undefined> =>
    (await repo.openObject(ref))?.content;

/**
 * What a restore will read besides the run's records (statewalker-fsm#494): paths of the run
 * folder fetched with them in one batch, where the repository is a copy that lacks them.
 */
export type RestoreOptions = { also?: readonly string[] };

export type History = {
  /** Plug into an engine: entries are written and runs committed as it runs. */
  extension: Extension;
  /** A writer of one instance's log. */
  writer(run: string, instance: string): LogWriter;
  /** One instance's entries after `since`, across its chunks; follows a live one on request. */
  entries(
    run: string,
    instance: string,
    since?: string,
    options?: ReadOptions,
  ): AsyncIterable<HistoryEntry>;
  /**
   * The run at `at`: the last commit at or before it, plus the logged entries after it folded in.
   * Without `at`, the run at its last entry: its working checkpoint (when it reads) plus the log
   * after it. Replay never runs process code.
   */
  restore(run: string, at?: string, options?: RestoreOptions): Promise<RunState>;
  /**
   * Chosen instances of the run at its last entry (#279): each one's snapshot of the working
   * checkpoint (else of the head commit, else its `start` entry) with its log after it folded in,
   * without the others'. In the order asked; an instance the run does not have is left out.
   */
  restoreInstances(run: string, instances: string[]): Promise<SnapshotRecord[]>;
  /**
   * The run's ended-instances summary (ended-instances.ts), by instance; what it names also
   * becomes known to `endedInstances` (#279).
   */
  endedSummary(run: string): Promise<Map<string, EndedInstance>>;
  /** Continues a stopped run where its history ends, on the engine this history is plugged in. */
  resume(run: string, options?: { paused?: boolean }): Promise<RunHandle>;
  /**
   * Resolves once the run tree rests on the engine this history is plugged in: every instance
   * has ended or waits (for its turn, an answer to an open request or an offered action, a timer,
   * a running child or a held proposal), and the history wrote the run's last checkpoint (its
   * last run commit, once every instance ended). Resolves at once for a run that engine does not
   * advance. Code still working outside the engine is not seen, nor a leaf waiting only for a
   * forced event: those never rest.
   */
  settled(run: string): Promise<void>;
  /**
   * Runs `task` between the run's commits (statewalker-fsm#476): once the run commits and
   * working checkpoints this history is writing are written, and before any it queues meanwhile.
   * The run's repository and working checkpoint do not move while `task` reads them (a copy of
   * the run store is whole). The run's logs and data files are written as usual. `task` must not
   * wait for a commit of the run: that commit waits for it.
   */
  betweenCommits<T>(run: string, task: () => Promise<T>): Promise<T>;
  /**
   * A page of the run's history: the entries of its instances (or those asked) after `since`,
   * merged by stamp, up to `limit`. Reads only as far as the page needs.
   */
  page(run: string, query?: PageQuery): Promise<HistoryPage>;
  /**
   * How far the run's history is stored without a gap (statewalker-fsm#466): every entry this
   * history stamped at or before the stamp given is in the logs, and every entry it stamps from
   * now on is stamped after it. Its instances log at once, each through its own log: an entry
   * may be stored after one stamped later, so a page read now may lack an entry before its last.
   * Undefined when this history has stamped no entry of the run since it took it up (it does not
   * know who else writes it), or once an append of the run failed (its line may be stored later).
   */
  storedThrough(run: string): string | undefined;
  /**
   * The last page of the run's history: the last `limit` entries of its instances (or those
   * asked), merged by stamp, oldest first. Reads backwards only as far as the page needs.
   */
  lastPage(run: string, query?: LastPageQuery & { instances?: string[] }): Promise<HistoryPage>;
  /**
   * The instances of a run known to have ended, each with its last entry's stamp: learned in
   * memory from the pages read so far, and the whole-run restores that read its `end` (an ended
   * instance writes nothing more). An instance not in it may have ended too.
   */
  endedInstances(run: string): ReadonlyMap<string, string>;
  /**
   * Each instance's open visits at the run's commits (visit-checkpoints.ts), in stamp order: the
   * debugger's visit index folds a log from the last one before a window.
   */
  visitCheckpoints(run: string): Promise<Map<string, VisitCheckpoint[]>>;
  /** One instance's entries before `before` (all when absent), newest first. */
  entriesBefore(run: string, instance: string, before?: string): AsyncIterable<HistoryEntry>;
  /**
   * Archives a finished run off the run store into the archive store, as one bundle; its run
   * index entry stays, marked `archived`. Refused for a run that has not ended, or that has an
   * alternative linked to its repository in the run store. An alternative is archived as its
   * branch alone, a repository of its own (statewalker-fsm#458).
   */
  archive(run: string): Promise<{ bytes: number; commit: string; path: string }>;
  /**
   * Reloads an archived run from its bundle: into the run store, or into `into` (a store of its
   * own, for a read-only look; the run stays archived).
   */
  reload(run: string, options?: { into?: RunStore }): Promise<void>;
  /**
   * Starts the continuation a run named at its end (`continuedAs`) when it never started (the
   * engine stopped between the two): once, on the engine this history is plugged in. Undefined
   * when there is nothing to start. A host calls it for ended runs when it starts.
   */
  continuation(run: string): Promise<RunHandle | undefined>;
  /** The runs of the run index matching `query`. */
  runs(query?: RunQuery): Promise<RunIndexEntry[]>;
  /**
   * A run's `run.json` as last written; undefined when there is no such run. Every field is the
   * last checkpoint's but its `stamp`, which may be older (statewalker-fsm#265): `restore(run)`
   * gives the run's last stamp.
   */
  record(run: string): Promise<RunRecord | undefined>;
  /**
   * Restart from here: writes a new run `alt`, owned by `owner`, continuing `run` from the stamp
   * `at` on a branch of its run repository, ready to resume (`resume(alt)`). The original is not
   * changed.
   */
  alternative(options: AlternativeOptions): Promise<void>;
  /**
   * Applies a clean migration plan (statewalker-root#663) to a run at rest that no engine
   * advances, planned at the stamp `base`: its entries, records, checkpoint and a run commit
   * (history/migration.ts). Replay folds what it wrote and never runs a migration again.
   */
  migrate(
    plan: MigrationPlan,
    options: { actor: Actor; script?: AgentScript; base: string },
  ): Promise<void>;
  /**
   * Opens a file of a run by its run URI: as the run folder holds it (the last checkpoint), or
   * with `?at=` as it was at that history entry. Needs `run.read` (the engine this history is
   * plugged in asks its policy).
   * Rejects with a `FileTransferError`: `invalid` (not a run URI of the run), `not-readable`,
   * `not-found`.
   */
  openFile(
    run: string,
    uri: string,
    options: { actor: Actor; range?: ByteRange },
  ): Promise<OpenedFile>;
  /**
   * Opens a folder of a run by its run folder URI (an instance whole, a folder of its data or
   * inputs, the shared data) as one archive of `format`, made on the fly and streamed (#649): as
   * the run folder holds it, or with `?at=` as it was at that history entry. Needs `run.read`.
   * Rejects with a `FileTransferError`: `invalid` (not a run folder URI, or not a format),
   * `not-readable`, `not-found` (no file there).
   */
  openArchive(
    run: string,
    uri: string,
    options: { actor: Actor; format: ArchiveFormat },
  ): Promise<OpenedArchive>;
  /**
   * The text a `write` entry of `run` wrote, `null` for a removal: its own `content`, or, for a
   * large file's write (run layout 3), its object's, read whole.
   */
  writeContent(run: string, entry: WriteEntry): Promise<string | null>;
};

const encoder = new TextEncoder();
const DEFAULT_LOG_TIMEOUT = 60_000;
/**
 * Entries logged between two run commits, as well as the time (#245); more in a run whose
 * instances log at once ({@link COMMIT_ENTRIES_PER_INSTANCE}).
 */
const DEFAULT_COMMIT_ENTRIES = 10_000;
/**
 * A run commit takes every instance that logged since the last one (its snapshot, its log chunk,
 * its subtree): one is due (by time or by entries) only once the entries since then are this many
 * per instance it takes beyond the first. A wide run's interleaved children were otherwise each
 * taken by nearly every commit while they ran, and its store calls bent upwards with their number
 * (statewalker-fsm#289). A run of one instance at a time commits as before.
 */
const COMMIT_ENTRIES_PER_INSTANCE = 4;

/** What changed between two variable sets, compared as JSON. */
function variableChanges(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
): VariableChanges | undefined {
  const set: Record<string, unknown> = {};
  const unset: string[] = [];
  for (const [key, value] of Object.entries(after)) {
    if (!(key in before) || JSON.stringify(before[key]) !== JSON.stringify(value)) set[key] = value;
  }
  for (const key of Object.keys(before)) if (!(key in after)) unset.push(key);
  if (!Object.keys(set).length && !unset.length) return undefined;
  return { ...(Object.keys(set).length ? { set } : {}), ...(unset.length ? { unset } : {}) };
}

function applyVariableChanges(
  variables: Record<string, unknown>,
  change: VariableChanges | undefined,
) {
  for (const [key, value] of Object.entries(change?.set ?? {})) {
    variables[key] = structuredClone(value);
  }
  for (const key of change?.unset ?? []) delete variables[key];
}

/** Whether any instance of a run waits for an answer (an open request). */
/**
 * What a restore at the stamp `at` does with an entry after it: a migration's act `at` falls
 * inside moves the restore to the act's end (never half migrated); the act's own `close` and
 * `write` entries may come before its `migrate`, so they are skipped; any other entry ends it.
 */
function afterStamp(entry: HistoryEntry, at: string): { actEnd: string } | "skip" | "stop" {
  if (entry.type === "migrate" && entry.act.first <= at) return { actEnd: entry.act.last };
  if (entry.type === "close" || entry.type === "write") return "skip";
  return "stop";
}

const waitingOf = (instances: InstanceSnapshot[]) =>
  instances.some((s) =>
    (s.stateData ?? []).some((r) => r.type === "request" && r.request.status === "open"),
  );

/** A range of bytes, as a streamed blob. */
function blobOf(bytes: Uint8Array, range: ByteRange = {}): OpenedBlob {
  const start = Math.min(bytes.length, Math.max(0, range.start ?? 0));
  const end =
    range.length === undefined ? bytes.length : Math.min(bytes.length, start + range.length);
  const slice = bytes.subarray(start, end);
  return {
    size: bytes.length,
    content: (async function* () {
      yield slice;
    })(),
  };
}

/** Everything the extension tracks of one run it records. */
type Recording = {
  stamp: () => string;
  lastStamp: string;
  /** The last stamp this recording gave an entry (the run's last when it resumed one). */
  issued?: string;
  /**
   * The entries stamped and not stored yet, oldest first, each with the stamp given before it:
   * every entry stamped up to that one is stored (statewalker-fsm#466).
   */
  storing: { stamp: string; before?: string }[];
  /**
   * An append failed: its line may still be stored with the instance's next entry (a store
   * without `append` rewrites the whole chunk), after entries stamped later. What is stored
   * without a gap is not known from then on.
   */
  storedUnknown?: boolean;
  writers: Map<string, LogWriter>;
  /** Each instance's variables as its last entry left them. */
  variables: Map<string, Record<string, unknown>>;
  /** Each instance's trigger records as its last entry left them (their JSON). */
  triggers: Map<string, string>;
  record?: RunRecord;
  /** The record run.json holds, as this history last wrote it (checkpoint.ts, #265). */
  written?: RunRecord;
  repo?: RunRepository;
  /** Paths (relative to the run folder) written since the last commit. */
  dirty: Set<string>;
  /** Instances with entries since the last commit. */
  changed: Set<string>;
  /** Instances with entries since the last checkpoint. */
  unsaved: Set<string>;
  /** The last run commit (the run index entry names it). */
  commitId?: string;
  /** Whether the run waited for an answer when its run index entry was last written. */
  waiting: boolean;
  lastCommit: number;
  /** Entries logged since the last commit. */
  logged: number;
  /** The statuses of the instances that ended while recording. */
  endedStatus: Map<string, InstanceSnapshot["status"]>;
  /** The instances this recording started: their process, definition and parent (#279). */
  started: Map<string, Pick<EndedInstance, "process" | "hash" | "parent">>;
  /** Ended instances with entries since the last commit: its summary (ended-instances.ts). */
  ended: Map<string, EndedInstance>;
  /** Each instance's visits, folded as it records; not for instances it did not start. */
  visits: VisitFold;
  /** Instances recorded before this recording began (a resumed run): their visits are unknown. */
  visitsUnknown: Set<string>;
  /** Instances with entries since the last commit, and each one's last stamp. */
  visitsChanged: Set<string>;
  lastOf: Map<string, string>;
  /** Serializes this run's commits. */
  queue: Promise<unknown>;
  /** Commits since the repository's last repack (or since it was opened here). */
  sinceRepack?: number;
  /** Loose objects the repository held beyond what its commits here wrote: counted once. */
  looseBase?: number;
  /** `objectsWritten` at the last repack. */
  writtenAtRepack?: number;
  /** `objectsWritten` when the last repack failed: the loose objects make the next one due only
   * once as many again are written. */
  failedAt?: number;
};

/** The engine events of a run: `settled` looks again after each. */
const RUN_EVENTS = [
  "instance.started",
  "agent.call",
  "job.recorded",
  "outputs.read",
  "cleanup",
  "trigger.evaluated",
  "step",
  "instance.ended",
  "instance.cancel",
  "run.terminated",
  "data.written",
  "run.committed",
  "proposal.dropped",
  "state.data",
  "data.edited",
  "state.data.removed",
  "log",
] as const;

export function createHistory(store: RunStore, options: HistoryOptions = {}): History {
  // Every write of this history goes through the index cache's files: it sees its own index writes.
  const index = runIndexCache(store.files, options.runIndex);
  /** Where a restore at a stamp starts each instance from (#245). */
  const checkpoints = restoreCheckpoints({
    ...(options.restoreCheckpoints !== undefined ? { every: options.restoreCheckpoints } : {}),
    ...(options.restoreCheckpointBytes !== undefined
      ? { bytes: options.restoreCheckpointBytes }
      : {}),
  });
  const runStore: RunStore = { ...store, files: index.files };
  const log = new HistoryLog(runStore, options);
  const logTimeout = options.logTimeout ?? DEFAULT_LOG_TIMEOUT;
  const repackSettings = options.repack === false ? undefined : (options.repack ?? {});
  const commitEntries = options.commitEntries ?? DEFAULT_COMMIT_ENTRIES;
  const recordings = new Map<string, Recording>();
  let attached: Engine | undefined;
  /** The history's handlers at work, by run. */
  const busy = new Map<string, number>();
  /** Wakes `settled` callers at each event of their run. */
  const watchers = new Map<string, Set<() => void>>();
  const wake = (run: string) => {
    const set = watchers.get(run);
    watchers.delete(run);
    for (const w of set ?? []) w();
  };
  /**
   * Wakes a run's `settled` callers on the next turn: one timeout per run at a time (a runtime
   * may cap the timeouts pending, and a run can emit thousands of events in one turn).
   */
  const wakeQueued = new Set<string>();
  const wakeSoon = (run: string) => {
    if (wakeQueued.has(run)) return;
    wakeQueued.add(run);
    setTimeout(() => {
      wakeQueued.delete(run);
      wake(run);
    }, 0);
  };

  const vcs = (): RunVcs => {
    if (!options.vcs) throw new Error("this history has no vcs: runs are not committed");
    return options.vcs;
  };
  /** The run's repository, to record into (created when absent). */
  const openRepo = (run: string) => vcs().open(runStore.files, runFolder(run));
  /** The run's repository, to read (never written); undefined when the run has none. */
  const readRepo = (run: string): Promise<RunRepositoryReader | undefined> =>
    vcs().read(runStore.files, runFolder(run));

  const newRecording = (clock: { now(): number }, from?: RunState): Recording => ({
    stamp: createStamper(clock, from ? { start: from.stamp } : {}),
    lastStamp: from?.stamp ?? "",
    ...(from ? { issued: from.stamp } : {}),
    storing: [],
    writers: new Map(),
    variables: new Map(
      (from?.instances ?? []).map((s) => [s.instance, structuredClone(s.variables)]),
    ),
    triggers: new Map((from?.instances ?? []).map((s) => [s.instance, recordsKey(s.triggers)])),
    ...(from ? { record: { ...from.run } } : {}),
    dirty: new Set(),
    changed: new Set(),
    unsaved: new Set(),
    waiting: from ? waitingOf(from.instances) : false,
    lastCommit: clock.now(),
    logged: 0,
    endedStatus: new Map(),
    started: new Map(),
    ended: new Map(),
    visits: new VisitFold([], false),
    visitsUnknown: new Set((from?.instances ?? []).map((s) => s.instance)),
    visitsChanged: new Set(),
    lastOf: new Map(),
    queue: Promise.resolve(),
  });

  const extension: Extension = (engine: Engine) => {
    attached = engine;
    const clock = engine.ports.clock;
    /** A handler of the history, counted while it works (`settled` waits for it). */
    const on = <K extends keyof EngineEvents>(
      type: K,
      handler: (event: EngineEvents[K]) => Promise<void>,
    ) =>
      engine.bus.on(type, async (event) => {
        const { run } = event as { run: string };
        busy.set(run, (busy.get(run) ?? 0) + 1);
        try {
          await handler(event);
        } finally {
          const left = (busy.get(run) ?? 1) - 1;
          if (left) busy.set(run, left);
          else {
            busy.delete(run);
            if (watchers.has(run)) wakeSoon(run);
          }
        }
      });
    for (const type of RUN_EVENTS) {
      engine.bus.on(type, ({ run }: { run: string }) => {
        // After the emit: the engine acts on it (a run ends once its last instance's is done).
        if (watchers.has(run)) wakeSoon(run);
      });
    }
    /** Whether the live run waits for an answer (its state data, without a whole snapshot). */
    const waitsNow = (run: string) => engine.data(run)?.hasOpenRequest() ?? false;
    const liveSnapshot = (run: string, instance: string) => engine.instance(run, instance);

    const recording = (run: string): Recording => {
      let state = recordings.get(run);
      if (!state) {
        state = newRecording(clock);
        recordings.set(run, state);
      }
      return state;
    };

    /**
     * Drops the run's recording once the engine let go of the run (every instance ended: children
     * may outlive the root) and no entry of it is being written (two ends may come at once).
     */
    const dropSoon = (run: string, state: Recording) =>
      setTimeout(() => {
        if (!engine.handle(run) && !busy.has(run) && recordings.get(run) === state) {
          recordings.delete(run);
        }
      }, 0);

    /** Recordings being rebuilt from the run store, by run (late writes, statewalker-fsm#291). */
    const reopening = new Map<string, Promise<Recording>>();
    /**
     * The recording of a run an entry comes for. A handler's write in flight when its visit was
     * cancelled may land after the history dropped the run's recording: it goes on from the run
     * as stored, so the entry is stamped after the run's last one and committed with its record
     * (statewalker-fsm#291).
     */
    const recordingFor = async (run: string): Promise<Recording> => {
      if (recordings.has(run) || engine.handle(run) || !options.vcs) return recording(run);
      let next = reopening.get(run);
      if (!next) {
        next = (async () => {
          const reopened = await reopenRecording(run, await restore(run), clock);
          // A recording made meanwhile (the run resumed) wins.
          if (!recordings.has(run)) recordings.set(run, reopened);
          return recording(run);
        })().finally(() => reopening.delete(run));
        reopening.set(run, next);
      }
      return next;
    };

    /**
     * Writes an entry; steps and writes carry the variables changed since the last entry.
     * Returns its stamp.
     */
    const record = async (run: string, entry: UnstampedEntry): Promise<string> => {
      const state = recording(run);
      state.logged++;
      let writer = state.writers.get(entry.instance);
      if (!writer) {
        writer = log.writer(run, entry.instance);
        state.writers.set(entry.instance, writer);
      }
      const stamped = { stamp: state.stamp(), ...entry } as HistoryEntry;
      const live = stamped.type === "start" ? undefined : liveSnapshot(run, entry.instance);
      if (stamped.type === "start") {
        state.variables.set(entry.instance, structuredClone(stamped.variables));
        state.triggers.set(entry.instance, recordsKey(undefined));
      } else if (stamped.type === "end") {
        state.triggers.delete(entry.instance);
      } else if (live) {
        // Trigger records travel with the entry that changed them: the whole list, when it changed.
        const key = recordsKey(live.triggers);
        if (key !== state.triggers.get(entry.instance)) {
          stamped.triggers = readRecords(live.triggers);
          state.triggers.set(entry.instance, key);
        }
      }
      if (
        stamped.type === "step" ||
        stamped.type === "transition" ||
        stamped.type === "write" ||
        stamped.type === "agent" ||
        stamped.type === "edit"
      ) {
        const now = live?.variables;
        const change = now
          ? variableChanges(state.variables.get(entry.instance) ?? {}, now)
          : undefined;
        if (change && now) {
          (stamped as StepEntry | TransitionEntry | WriteEntry | AgentEntry | EditEntry).variables =
            change;
          state.variables.set(entry.instance, now);
        }
      }
      // Stamped now (nothing above waits): stored once appended, maybe after entries other
      // instances stamped later.
      const storing = { stamp: stamped.stamp, ...(state.issued ? { before: state.issued } : {}) };
      state.issued = stamped.stamp;
      state.storing.push(storing);
      try {
        await writer.append(stamped);
      } catch (error) {
        state.storedUnknown = true;
        throw error;
      } finally {
        state.storing.splice(state.storing.indexOf(storing), 1);
      }
      // Its visits, for the next commit's checkpoints (visit-checkpoints.ts), once in its log.
      if (!state.visitsUnknown.has(entry.instance)) {
        state.visits.add(stamped);
        state.visitsChanged.add(entry.instance);
        state.lastOf.set(entry.instance, stamped.stamp);
      }
      if (stamped.type === "start") {
        state.started.set(entry.instance, {
          process: stamped.process,
          hash: stamped.hash,
          ...(stamped.parent ? { parent: stamped.parent } : {}),
        });
      }
      // An instance's end, and anything it logs after: its line in the next commit's summary,
      // once the entry is in its log.
      if (entry.type === "end") state.endedStatus.set(entry.instance, entry.status);
      const endedAs = state.endedStatus.get(entry.instance);
      if (endedAs) {
        const known = state.ended.get(entry.instance);
        if (!known || known.stamp < stamped.stamp) {
          state.ended.set(entry.instance, {
            instance: entry.instance,
            stamp: stamped.stamp,
            status: endedAs,
            ...state.started.get(entry.instance),
          });
        }
      }
      state.lastStamp = stamped.stamp;
      state.changed.add(entry.instance);
      state.unsaved.add(entry.instance);
      const chunk = writer.chunk;
      if (chunk) state.dirty.add(runRelativePath(run, chunk) as string);
      return stamped.stamp;
    };

    /**
     * A working checkpoint (checkpoint.ts): the snapshots of the instances in `instances`, at the
     * run's last stamp, then run.json; the paths it wrote join the next run commit's.
     */
    const save = async (run: string, state: Recording, instances: Set<string>) => {
      const stamp = state.lastStamp;
      const record = state.record as RunRecord;
      const changed: SnapshotRecord[] = [];
      for (const instance of [...instances].sort(compareInstances)) {
        const live = engine.instance(run, instance);
        if (live) changed.push({ ...live, stamp });
      }
      state.unsaved.clear();
      record.stamp = stamp;
      const written = await writeCheckpoint(runStore.files, run, record, changed, state.written);
      if (written.includes(RUN_RECORD)) state.written = writtenCopy(record);
      for (const path of written) state.dirty.add(path);
    };

    /** A run commit: a checkpoint of the instances changed since the last commit, then git. */
    const commit = (run: string, summary: string) => {
      const state = recording(run);
      // Counted from the commit's queueing: steps coming meanwhile do not queue another.
      state.logged = 0;
      const next = state.queue.then(async () => {
        if (!options.vcs || !state.record) return;
        state.repo ??= await openRepo(run);
        const stamp = state.lastStamp;
        await save(run, state, state.changed);
        const paths = [...state.dirty];
        state.dirty.clear();
        // Only what the commit holds: an end stamped after it (while it was saved) waits for the next.
        const ended = [...state.ended.values()].filter((e) => e.stamp <= stamp);
        for (const e of ended) state.ended.delete(e.instance);
        if (ended.length) {
          paths.push(await writeEndedInstances(runStore.files, run, stamp, ended));
        }
        // The open visits of the instances that logged since and still run (#246); one that
        // logged after the commit's stamp (while it was saved) waits for the next.
        const visits = [...state.visitsChanged]
          .filter((instance) => !state.endedStatus.has(instance))
          .map((instance) => ({
            instance,
            stamp: state.lastOf.get(instance) as string,
            open: state.visits.openIn(instance),
          }))
          .filter((line) => line.stamp <= stamp);
        for (const line of visits) state.visitsChanged.delete(line.instance);
        for (const instance of state.visitsChanged) {
          if (state.endedStatus.has(instance)) state.visitsChanged.delete(instance);
        }
        if (visits.length) {
          paths.push(await writeVisitCheckpoints(runStore.files, run, stamp, visits));
        }
        for (const instance of state.changed) state.writers.get(instance)?.closeChunk();
        state.changed.clear();
        state.lastCommit = clock.now();
        const id = await state.repo.commit({
          paths,
          message: commitMessage(stamp, summary),
          time: clock.now(),
        });
        state.commitId = id;
        state.waiting = waitsNow(run);
        await writeIndexEntry(runStore.files, indexEntryOf(state.record, id));
        await engine.bus.emit("run.committed", { run, commit: id, stamp });
        // Part of the commit: a run's `finished` still means its history writes no more.
        await repackIfDue(run, state);
      });
      state.queue = next.catch(() => {});
      return next;
    };

    /**
     * Repacks the run's repository when due (statewalker-fsm#414): its loose objects go into a
     * pack once `every` commits were made since the last repack, and at the commit of the run's
     * end (once no instance of it runs). Admitted by `pace` at its cost first: a repack never takes
     * a slice's whole CPU on top of its commits.
     */
    const repackIfDue = async (run: string, state: Recording) => {
      const repo = state.repo;
      if (!repackSettings || !repo?.repack) return;
      const every = repackSettings.every ?? REPACK_EVERY;
      const commits = (state.sinceRepack ?? 0) + 1;
      // Its loose objects: those a repository this history did not start held (counted once, up
      // to a batch), and those its commits wrote since.
      const written = repo.objectsWritten?.() ?? 0;
      if (state.looseBase === undefined) {
        const loose = (await repo.looseObjects?.(REPACK_MAX_OBJECTS)) ?? 0;
        state.looseBase = Math.max(0, loose - written);
      }
      const objects = state.looseBase + written - (state.writtenAtRepack ?? 0);
      // The run's end: no commit follows (children outliving the root commit their ends first).
      const ended =
        state.record?.status !== "running" &&
        !engine
          .handle(run)
          ?.snapshot()
          .some((instance) => instance.status === "running");
      state.sinceRepack = commits;
      const threshold = repackSettings.objects ?? REPACK_MAX_OBJECTS;
      const due =
        commits >= every ||
        (objects >= threshold &&
          (state.failedAt === undefined || written - state.failedAt >= threshold)) ||
        (ended && objects >= (repackSettings.atEnd ?? REPACK_AT_END));
      if (!due) return;
      // Packed by repacks of at most a slice's cost each, each admitted first (the commits since
      // the last repack counted once).
      state.sinceRepack = 0;
      let unpacked = commits;
      let removed = 0;
      let failed = false;
      try {
        for (;;) {
          const stats = await repo.repack({
            maxObjects: REPACK_MAX_OBJECTS,
            admit: (objects) => {
              const cost = Math.max(repackCost(objects), unpacked);
              unpacked = 0;
              return repackSettings.pace?.(cost);
            },
          });
          removed += stats?.looseRemoved ?? 0;
          // Done, or nothing it could remove: no pass again over the same objects.
          if (!stats?.more || stats.looseRemoved === 0) break;
        }
      } catch (error) {
        failed = true;
        (repackSettings.onError ?? reportRepackError)(error, run);
      }
      // One that failed leaves what it did not remove counted (the run's end packs it), and backs
      // off: the loose objects make the next one due only once as many again are written.
      state.looseBase = failed ? Math.max(0, objects - removed) : 0;
      state.writtenAtRepack = written;
      state.failedAt = failed ? written : undefined;
    };

    /** A working checkpoint of the instances changed since the last one, uncommitted. */
    const checkpoint = (run: string) => {
      const state = recording(run);
      const next = state.queue.then(async () => {
        if (!options.vcs || !state.record) return;
        await save(run, state, state.unsaved);
      });
      state.queue = next.catch(() => {});
      return next;
    };

    /**
     * The run index entry, rewritten when the run starts or stops waiting for an answer: the run
     * as its last checkpoint wrote it, and its last run commit.
     */
    const reindex = (run: string) => {
      const state = recording(run);
      const next = state.queue.then(async () => {
        if (!options.vcs || !state.record) return;
        const waiting = waitsNow(run);
        if (waiting === state.waiting) return;
        state.waiting = waiting;
        await writeIndexEntry(runStore.files, indexEntryOf(state.record, state.commitId ?? ""));
      });
      state.queue = next.catch(() => {});
      return next;
    };

    on("instance.started", async ({ run, pinned, agents, continuedFrom, carried, ...rest }) => {
      await record(run, { type: "start", ...rest });
      if (rest.instance !== ROOT_INSTANCE) return;
      const state = recording(run);
      // A continuation's carried files are committed with its start.
      for (const path of carried ?? []) state.dirty.add(path);
      // A run started here: its repository's loose objects are its commits'.
      state.looseBase ??= 0;
      state.record = {
        layout: LAYOUT_VERSION,
        run,
        process: rest.process,
        hash: rest.hash,
        pinned: pinned ?? [rest.hash],
        owner: rest.actor,
        status: "running",
        startedAt: clock.now(),
        stamp: state.lastStamp,
        ...(agents ? { agents } : {}),
        ...(continuedFrom ? { continuedFrom } : {}),
      };
      await commit(run, continuedFrom ? `start, continuing ${continuedFrom}` : "start");
    });
    on("data.written", async (event) => {
      const { run, instance, path, content, shared } = event;
      const state = await recordingFor(run);
      // A large file's content is stored once, as the run's object, and logged by reference
      // (write-refs.ts); the commit finds the object there.
      let logged: LoggedContent = content;
      if (options.vcs && state.record && refersToText(state.record.layout, content)) {
        state.repo ??= await openRepo(run);
        // From the event's text, not the file: another write may have replaced it already.
        const text = content as string;
        logged = await state.repo.storeObject(() => utf8Extents(text));
      }
      const stamp = await record(run, {
        type: "write",
        instance,
        path,
        ...contentFields(logged),
        ...(shared ? { shared: true as const } : {}),
      });
      if (shared) {
        event.version = stamp;
        if (state.record) state.record.shared = { ...state.record.shared, [path]: stamp };
        state.dirty.add(sharedPath(path));
      } else {
        state.dirty.add(dataPath(instance, path));
      }
      // A write landing once the run ended (a handler's write in flight when its visit was
      // cancelled) is committed: no later run commit would take it (statewalker-fsm#272).
      if (state.record && state.record.status !== "running") {
        await commit(run, `${instance} write`);
        dropSoon(run, state);
      }
    });
    // A job record is durable in the run folder already (written ahead): the next commit takes it.
    on("job.recorded", async ({ run, instance, record }) => {
      recording(run).dirty.add(jobPath(instance, record.key));
    });
    on("data.edited", async ({ run, ...rest }) => {
      await record(run, { type: "edit", ...rest });
      const state = recording(run);
      state.changed.add(rest.instance);
      await commit(run, `${rest.instance} edited by ${rest.actor.kind}:${rest.actor.id}`);
    });
    on("state.data", async ({ run, instance, change, record: data, actor, action, by }) => {
      const { state, visit } = data;
      if (change === "shown" && data.type === "view") {
        const actions = data.actions
          ? Object.fromEntries(
              Object.entries(data.actions).map(([name, a]) => [name, { label: a.label }]),
            )
          : undefined;
        await record(run, {
          type: "show",
          instance,
          state,
          visit,
          key: data.key,
          blocks: data.blocks,
          ...(actions ? { actions } : {}),
        });
      } else if (change === "opened" && data.type === "request") {
        await record(run, { type: "request", instance, state, visit, request: data.request });
      } else if (change === "answered" && data.type === "request") {
        const { answer, answeredBy, answeredAt, uploadedBy } = data.request;
        await record(run, {
          type: "answer",
          instance,
          state,
          visit,
          id: data.key,
          answer: answer as AnswerWrite,
          actor: (actor ?? answeredBy) as Actor,
          ...(by ? { by } : {}),
          at: answeredAt as number,
          ...(uploadedBy ? { uploadedBy } : {}),
        });
      } else if (change === "drafted" && data.type === "request" && data.draft && actor) {
        await record(run, {
          type: "draft",
          instance,
          state,
          visit,
          id: data.key,
          draft: data.draft,
          actor,
          at: clock.now(),
        });
      } else if ((change === "expired" || change === "withdrawn") && data.type === "request") {
        await record(run, {
          type: "close",
          instance,
          state,
          visit,
          id: data.key,
          status: change,
        });
      } else if (change === "ran" && data.type === "view" && action) {
        const ran = data.actions?.[action]?.run;
        if (!ran) return;
        await record(run, {
          type: "action",
          instance,
          state,
          visit,
          key: data.key,
          name: action,
          input: ran.input,
          actor: ran.actor,
          at: ran.at,
        });
      }
      const rec = recording(run);
      rec.changed.add(instance);
      // A files answer's uploads were moved into the instance's inputs: committed with it.
      const files =
        change === "answered" && data.type === "request" && data.request.kind === "files"
          ? ((data.request.answer?.action === "accept"
              ? data.request.answer.value.files
              : undefined) as FileReference[] | undefined)
          : undefined;
      for (const f of files ?? []) {
        const parsed = parseRunUri(f.uri);
        if (parsed) rec.dirty.add(runUriPath(parsed));
      }
      if (files?.length) {
        await commit(run, `answered ${data.state}/${data.key}`);
        return;
      }
      // A file block names a committed file: what it shows is committed before it is published.
      if (
        change === "shown" &&
        data.type === "view" &&
        data.blocks.some((b) => b.kind === "file")
      ) {
        await commit(run, `shown ${data.state}/${data.key}`);
        return;
      }
      // The run may start or stop waiting for someone: the run index follows (asks no longer
      // commit; the log holds the request until the next checkpoint).
      if (waitsNow(run) !== rec.waiting) await reindex(run);
    });
    on("agent.call", async ({ run, instance, state, visit, record: call }) => {
      await record(run, { type: "agent", instance, state, visit, ...call });
    });
    on("outputs.read", async ({ run, instance, ...baseline }) => {
      await record(run, outputsEntry(instance, baseline));
    });
    on("cleanup", async ({ run, instance, record: cleanup }) => {
      await record(run, { type: "cleanup", instance, record: copyCleanup(cleanup) });
    });
    on("transition", async ({ run, instance, transition }) => {
      await record(run, { type: "transition", instance, transition: copyTransition(transition) });
      // A checkpoint before the first exit and after each one (statewalker-root#695).
      await checkpoint(run);
    });
    on("step", async ({ run, commit: asked, ...rest }) => {
      await record(run, { type: "step", ...rest });
      // Every leaf entry is a checkpoint; a run commit once the log timeout passed, or when the
      // chart asks for one (statewalker-fsm#381: a file declared to commit on write changed, a
      // state declared to commit on exit was left). Awaited: the visits it entered start only
      // once it is written.
      const state = recording(run);
      const due = clock.now() - state.lastCommit >= logTimeout || state.logged >= commitEntries;
      if (
        asked ||
        (due && state.logged >= COMMIT_ENTRIES_PER_INSTANCE * (state.changed.size - 1))
      ) {
        await commit(run, rest.step === 0 ? "entered" : `step ${rest.step}: ${rest.event}`);
      } else {
        await checkpoint(run);
      }
    });
    on("instance.cancel", async ({ run, ...rest }) => {
      await record(run, { type: "cancel", ...rest });
      // A run commit for the root's cancel, and for a child's once the root ended. A child's while
      // the root runs is a checkpoint (stored: a stopped run goes on with it on resume), committed
      // with the next run commit: a commit per cancelled child rewrote the run's instances tree
      // once per child (statewalker-fsm#271, as ends did in statewalker-root#664).
      if (rest.instance === ROOT_INSTANCE || recording(run).record?.status !== "running") {
        await commit(run, `${rest.instance} cancel`);
      } else {
        await checkpoint(run);
      }
    });
    on("run.terminated", async ({ run, ...rest }) => {
      await record(run, { type: "terminate", instance: ROOT_INSTANCE, ...rest });
      await commit(run, "terminate");
    });
    on("instance.ended", async ({ run, continuedAs, commit: asked, ...rest }) => {
      await record(run, { type: "end", ...rest });
      const state = recording(run);
      if (rest.instance === ROOT_INSTANCE && state.record) {
        state.record.status = rest.status;
        state.record.endedAt = clock.now();
        // Written ahead: the continuation starts only once this commit holds its id.
        if (continuedAs) state.record.continuedAs = continuedAs;
      }
      // A run commit at the run's end: the root's, and those of children outliving it. A child's
      // end while the root runs is a checkpoint (its snapshot is frozen from there), committed with
      // the next run commit (statewalker-root#664: a commit per child end rewrote the run's
      // instances tree once per child).
      // A child's end the chart asks a run commit for (statewalker-fsm#381) is one as well.
      if (asked || rest.instance === ROOT_INSTANCE || state.record?.status !== "running") {
        await commit(run, `${rest.instance} ${rest.status}`);
      } else {
        await checkpoint(run);
      }
      dropSoon(run, state);
    });
  };

  /** The instances of a run: those committed at `commit`, and those only logged since. */
  async function instancesAt(run: string, repo: RunRepositoryReader, commit: string) {
    const committed = new Set<string>();
    for (const name of await repo.list(commit, INSTANCES)) {
      const id = await instanceOfFolder(name, (p) => repo.read(commit, p));
      if (id) committed.add(id);
    }
    const all = new Set([...committed, ...(await runFolderInstances(run))]);
    return { committed, all: [...all].sort() };
  }

  /** The instances of the run folder: every instance with a log is one. */
  async function runFolderInstances(run: string): Promise<string[]> {
    const found: string[] = [];
    const folder = instancesFolder(run);
    if (!(await runStore.files.exists(folder))) return found;
    for await (const f of runStore.files.list(folder)) {
      if (f.kind !== "directory") continue;
      const id = await instanceOfFolder(f.name, (p) => runStore.files.read(runFilePath(run, p)));
      if (id) found.push(id);
    }
    return found.sort();
  }

  /**
   * The end of the migration act the stamp `at` falls inside, if it does: a restore at `at`
   * reads the run there, never half migrated. Read before the restore fetches anything, so that
   * what it fetches is at the commit it reads (statewalker-fsm#521).
   */
  async function actEndAt(run: string, at: string): Promise<string | undefined> {
    for (const instance of await runFolderInstances(run)) {
      for await (const entry of log.entries(run, instance, at)) {
        const after = afterStamp(entry, at);
        if (after === "skip") continue;
        if (after !== "stop") return after.actEnd;
        break;
      }
    }
    return undefined;
  }

  /**
   * A range of a file of the run folder, streamed; undefined when absent. Its size and sha256 come
   * from one streamed pass over the file, so it is never held whole in memory.
   */
  async function folderBlob(
    run: string,
    path: string,
    range: ByteRange = {},
  ): Promise<OpenedBlob | undefined> {
    const full = runFilePath(run, path);
    if (!(await runStore.files.exists(full))) return undefined;
    const sha = new Sha256();
    let size = 0;
    for await (const part of runStore.files.read(full)) {
      sha.update(part);
      size += part.length;
    }
    const start = Math.min(size, Math.max(0, range.start ?? 0));
    const length = range.length === undefined ? size - start : Math.min(size - start, range.length);
    const files = runStore.files;
    return {
      size,
      sha256: sha.hex(),
      content: (async function* () {
        if (length > 0) yield* files.read(full, { start, length });
      })(),
    };
  }

  /** A file of the run folder, whole; undefined when absent. */
  async function folderBytes(run: string, path: string): Promise<Uint8Array | undefined> {
    const full = runFilePath(run, path);
    if (!(await runStore.files.exists(full))) return undefined;
    const parts: Uint8Array[] = [];
    let size = 0;
    for await (const part of runStore.files.read(full)) {
      parts.push(part);
      size += part.length;
    }
    const out = new Uint8Array(size);
    let offset = 0;
    for (const part of parts) {
      out.set(part, offset);
      offset += part.length;
    }
    return out;
  }

  /**
   * The last stamp of each ended instance a page read through to its end, or a whole-run restore
   * read to its `end` entry, by run. An ended instance writes nothing more, so a page after that stamp skips its
   * log, and a last page reads it only once it reaches back there (#247).
   */
  const endedAt = new Map<string, Map<string, string>>();
  const endsOf = (run: string) => {
    let ends = endedAt.get(run);
    if (!ends) {
      ends = new Map();
      endedAt.set(run, ends);
    }
    return ends;
  };

  /** The stamp of a run commit: the last entry it covers, from its message. */
  async function commitStampOf(repo: RunRepositoryReader, commit: string): Promise<string> {
    for await (const c of repo.log(commit)) return commitStamp(c.message);
    return "";
  }

  const maxStamp = (a: string, b: string) => (a > b ? a : b);

  /**
   * The run at its last entry from its working checkpoint (checkpoint.ts): each instance's working
   * snapshot (else its head commit's, else its `start` entry) with the log after it folded in.
   * Its files are the run folder's. Undefined when the checkpoint does not read.
   */
  async function restoreLatest(
    run: string,
    repo: RunRepositoryReader,
    head: string,
  ): Promise<RunState | undefined> {
    const { committed, all } = await instancesAt(run, repo, head);
    const saved = await readCheckpoint(runStore.files, run, all);
    if (!saved) return undefined;
    // The instances the run's commits summed up as ended, and their last entries (#247).
    await endedSummary(run);
    const record = saved.record;
    // The record's shared versions hold every shared write up to its stamp and up to the head
    // commit's (a commit writes run.json whenever they changed): the log is read back from there.
    // run.json is written only when it changes beyond its stamp (#265), so its stamp may lag.
    const sharedFrom = maxStamp(record.stamp, await commitStampOf(repo, head));
    const instances: SnapshotRecord[] = [];
    const writes: WriteEntry[] = [];
    const overlay = new Map<string, LoggedContent>();
    let last = record.stamp;
    // Each instance's snapshot and log, a few instances at once (#247); each one's entries in
    // order. What they gather is ordered after: instances by id, shared writes by stamp.
    await mapAtOnce(all, async (instance) => {
      let snapshot = saved.snapshots.get(instance);
      if (!snapshot && committed.has(instance)) {
        const bytes = await repo.read(head, snapshotPath(instance));
        if (bytes) {
          snapshot = await resolveSnapshot(decodeSnapshot(bytes, instance), (path) =>
            repo.read(head, path),
          );
        }
      }
      // Shared writes count from `sharedFrom`, which may be older than the snapshot's stamp.
      let since = snapshot?.stamp;
      if (since !== undefined && since > sharedFrom) since = sharedFrom;
      let lastType: string | undefined;
      let lastStamp: string | undefined;
      for await (const entry of log.entries(run, instance, since)) {
        lastType = entry.type;
        lastStamp = entry.stamp;
        if (entry.type === "write" && entry.shared && entry.stamp > sharedFrom) {
          writes.push(entry);
        }
        if (snapshot && entry.stamp <= snapshot.stamp) continue;
        if (!snapshot) {
          if (entry.type !== "start") {
            lastType = undefined;
            break;
          }
          snapshot = startedSnapshot(entry);
        }
        fold(snapshot, entry, overlay);
        if (entry.stamp > last) last = entry.stamp;
      }
      if (snapshot) {
        instances.push(snapshot);
        // run.json may be older than the snapshots (written only when it changes, #265).
        if (snapshot.stamp > last) last = snapshot.stamp;
      }
      // Its log read to the end: an `end` there is its last entry (#247).
      if (lastType === "end" && lastStamp !== undefined) endsOf(run).set(instance, lastStamp);
    });
    const shared = { ...record.shared };
    const sharedOverlay = new Map<string, LoggedContent>();
    writes.sort((a, b) => (a.stamp < b.stamp ? -1 : 1));
    for (const entry of writes) {
      sharedOverlay.set(entry.path, loggedContent(entry));
      if (isRemoval(entry)) delete shared[entry.path];
      else shared[entry.path] = entry.stamp;
    }
    instances.sort((a, b) => compareInstances(a.instance, b.instance));
    record.stamp = last;
    record.shared = shared;
    const root = instances.find((s) => s.instance === ROOT_INSTANCE);
    record.status = root?.status ?? "running";
    if (record.status === "running") delete record.endedAt;
    /** Writes logged after the checkpoint come first; the run folder has the rest. */
    const loggedOf = (path: string): LoggedContent | undefined => {
      const parsed = parseRunPath(path);
      const key = parsed?.kind === "data" ? path : undefined;
      const sharedKey = parsed?.kind === "shared" ? parsed.path : undefined;
      return key !== undefined && overlay.has(key)
        ? overlay.get(key)
        : sharedKey !== undefined && sharedOverlay.has(sharedKey)
          ? sharedOverlay.get(sharedKey)
          : undefined;
    };
    const bytesOf = async (path: string) => {
      const logged = loggedOf(path);
      if (logged === undefined) return folderBytes(run, path);
      return loggedBytes(logged, objectContent(repo));
    };
    const textOf = async (path: string) => {
      const bytes = await bytesOf(path);
      return bytes ? utf8Decode(bytes) : undefined;
    };
    return {
      run: record,
      stamp: last,
      commit: head,
      instances,
      read: (instance, path) => textOf(dataPath(instance, path)),
      shared,
      readShared: (path) => textOf(sharedPath(path)),
      readFile: bytesOf,
      async openFile(path, range) {
        const logged = loggedOf(path);
        const ref = logged ? refOf(logged) : undefined;
        // A large write's object, by range, never read whole.
        if (ref) return repo.openObject(ref, range);
        const bytes = await bytesOf(path);
        return bytes ? blobOf(bytes, range) : undefined;
      },
      async files(folder) {
        const logged = [...overlay.keys(), ...[...sharedOverlay.keys()].map(sharedPath)];
        const listed = new Set([
          ...below(logged, folder),
          ...(await folderFiles(runStore.files, run, folder)),
        ]);
        return [...listed].sort();
      },
    };
  }

  async function endedSummary(run: string): Promise<Map<string, EndedInstance>> {
    const summary = await readEndedInstances(runStore.files, run);
    const ends = endsOf(run);
    for (const [instance, e] of summary) {
      const known = ends.get(instance);
      if (known === undefined || known < e.stamp) ends.set(instance, e.stamp);
    }
    return summary;
  }

  async function restoreInstances(run: string, ids: string[]): Promise<SnapshotRecord[]> {
    await checkNotArchived(runStore, run);
    const repo = await readRepo(run);
    const head = await repo?.head();
    if (!repo || !head) throw new Error(`run ${run} has no commits`);
    const saved = await readCheckpoint(runStore.files, run, ids);
    // No working checkpoint to read from: the whole run, then the ones asked.
    if (!saved) {
      const whole = await restore(run);
      const byId = new Map(whole.instances.map((s) => [s.instance, s]));
      return ids.flatMap((id) => byId.get(id) ?? []);
    }
    const found = await mapAtOnce(ids, async (instance) => {
      let snapshot = saved.snapshots.get(instance);
      if (!snapshot) {
        const bytes = await repo.read(head, snapshotPath(instance));
        if (bytes) {
          snapshot = await resolveSnapshot(decodeSnapshot(bytes, instance), (path) =>
            repo.read(head, path),
          );
        }
      }
      const files = new Map<string, string | null>();
      for await (const entry of log.entries(run, instance, snapshot?.stamp)) {
        if (!snapshot) {
          if (entry.type !== "start") break;
          snapshot = startedSnapshot(entry);
        }
        fold(snapshot, entry, files);
      }
      return snapshot;
    });
    return found.flatMap((s) => (s ? [s] : []));
  }

  async function restore(
    run: string,
    at?: string,
    options: RestoreOptions = {},
  ): Promise<RunState> {
    await checkNotArchived(runStore, run);
    const repo = await readRepo(run);
    const head = await repo?.head();
    if (!repo || !head) throw new Error(`run ${run} has no commits`);
    checkLayout(run, decodeRunRecord((await repo.read(head, RUN_RECORD)) ?? "{}"));
    if (at === undefined) {
      const latest = await restoreLatest(run, repo, head);
      if (latest) return latest;
    }
    let commit: string | undefined;
    for await (const c of repo.log()) {
      if (at === undefined || commitStamp(c.message) <= at) {
        commit = c.id;
        break;
      }
    }
    if (!commit) throw new Error(`run ${run} has no commit at or before ${at}`);
    if (at !== undefined) {
      const end = await actEndAt(run, at);
      if (end !== undefined) return restore(run, end, options);
    }
    /** The checkpoint each instance restores from, by instance (#245); none from the commit. */
    const points = new Map<string, NonNullable<ReturnType<typeof checkpoints.before>>>();
    if (at !== undefined) {
      for (const instance of await runFolderInstances(run)) {
        const point = checkpoints.before(run, commit, instance, at);
        if (point) points.set(instance, point);
      }
    }
    // A copy that lacks the commit's records (below an alternative's branch point) fetches them,
    // and what the caller will read, in one batch (statewalker-fsm#494); not the snapshots of
    // instances restored from a checkpoint (statewalker-fsm#521).
    if (repo.prefetch) {
      const fromPoints = new Set([...points.keys()].map(snapshotPath));
      const folders = await repo.list(commit, INSTANCES);
      await repo.prefetch(commit, [
        RUN_RECORD,
        ...folders.flatMap(instanceFolderRecords).filter((p) => !fromPoints.has(p)),
        ...(options.also ?? []),
      ]);
    }
    const record = decodeRunRecord((await repo.read(commit, RUN_RECORD)) ?? "{}");
    checkLayout(run, record);
    // Instances with a snapshot at the commit, and those started after it (only logged yet).
    const { committed, all } = await instancesAt(run, repo, commit);
    const instances: SnapshotRecord[] = [];
    let last = record.stamp;
    const overlay = new Map<string, LoggedContent>();
    const shared = { ...record.shared };
    const sharedOverlay = new Map<string, LoggedContent>();
    const writes: WriteEntry[] = [];
    /** The snapshots at the commit of the instances not restored from a checkpoint. */
    const stored = new Map<string, SnapshotRecord>();
    for (const instance of committed) {
      if (points.has(instance)) continue;
      const bytes = await repo.read(commit, snapshotPath(instance));
      if (bytes) stored.set(instance, decodeSnapshot(bytes, instance));
    }
    // Their large inline data, in one more batch (statewalker-fsm#521).
    const blobs = [...stored.values()].flatMap(snapshotBlobPaths);
    if (repo.prefetch && blobs.length) await repo.prefetch(commit, blobs);
    for (const instance of all) {
      let snapshot: SnapshotRecord | undefined;
      /** The instance's data files and shared writes logged since the commit. */
      const files = new Map<string, string | null>();
      const shared: WriteEntry[] = [];
      let since: string | undefined;
      // From the nearest checkpoint a restore from this commit took (#245), else from the commit.
      const point = points.get(instance);
      if (point) {
        snapshot = point.snapshot;
        for (const [path, content] of point.files) files.set(path, content);
        shared.push(...point.shared);
        since = point.stamp;
        if (point.stamp > last) last = point.stamp;
      } else {
        const committedSnapshot = stored.get(instance);
        if (committedSnapshot) {
          const at = commit;
          snapshot = await resolveSnapshot(committedSnapshot, (path) => repo.read(at, path));
        }
        since = snapshot?.stamp;
      }
      let furthest = checkpoints.furthest(run, commit, instance);
      let folded = 0;
      /** The data files written since the start or the last checkpoint taken: a checkpoint's changes. */
      const written = new Set<string>();
      for await (const entry of log.entries(run, instance, since)) {
        if (at !== undefined && entry.stamp > at) {
          // A stamp inside a migration's act was moved to its end (actEndAt) before this.
          if (afterStamp(entry, at) === "skip") continue;
          break;
        }
        if (!snapshot) {
          if (entry.type !== "start") break;
          snapshot = startedSnapshot(entry);
        }
        if (entry.type === "write") {
          if (entry.shared) shared.push(entry);
          else written.add(dataPath(entry.instance, entry.path));
        }
        fold(snapshot, entry, files);
        if (entry.stamp > last) last = entry.stamp;
        if (
          ++folded % checkpoints.every === 0 &&
          (furthest === undefined || entry.stamp > furthest)
        ) {
          checkpoints.add(
            run,
            commit,
            instance,
            {
              stamp: entry.stamp,
              snapshot,
              files: [...written].map((path) => [path, files.get(path) ?? null]),
              shared,
            },
            furthest ?? null,
          );
          written.clear();
          furthest = entry.stamp;
        }
      }
      for (const [path, content] of files) overlay.set(path, content);
      writes.push(...shared);
      if (snapshot) {
        instances.push(snapshot);
        // run.json may be older than the snapshots (written only when it changes, #265).
        if (snapshot.stamp > last) last = snapshot.stamp;
      }
    }
    // Shared writes of every instance, in the run's order: the last one makes each file.
    writes.sort((a, b) => (a.stamp < b.stamp ? -1 : 1));
    for (const entry of writes) {
      sharedOverlay.set(entry.path, loggedContent(entry));
      if (isRemoval(entry)) delete shared[entry.path];
      else shared[entry.path] = entry.stamp;
    }
    instances.sort((a, b) => compareInstances(a.instance, b.instance));
    record.stamp = last;
    record.shared = shared;
    const root = instances.find((s) => s.instance === ROOT_INSTANCE);
    record.status = root?.status ?? "running";
    if (record.status === "running") delete record.endedAt;
    const from = commit;
    /** Writes logged after the commit (text inline) come before what is committed. */
    const loggedAt = (path: string): LoggedContent | undefined => {
      const parsed = parseRunPath(path);
      const key = parsed?.kind === "data" ? path : undefined;
      const shared = parsed?.kind === "shared" ? parsed.path : undefined;
      if (key !== undefined && overlay.has(key)) return overlay.get(key);
      if (shared !== undefined && sharedOverlay.has(shared)) return sharedOverlay.get(shared);
      return undefined;
    };
    return {
      run: record,
      stamp: last,
      commit: from,
      instances,
      async read(instance, path) {
        const key = dataPath(instance, path);
        if (overlay.has(key)) {
          return (await loggedText(overlay.get(key) ?? null, objectContent(repo))) ?? undefined;
        }
        const bytes = await repo.read(from, dataPath(instance, path));
        return bytes ? utf8Decode(bytes) : undefined;
      },
      shared,
      async readShared(path) {
        if (sharedOverlay.has(path)) {
          const logged = sharedOverlay.get(path) ?? null;
          return (await loggedText(logged, objectContent(repo))) ?? undefined;
        }
        const bytes = await repo.read(from, sharedPath(path));
        return bytes ? utf8Decode(bytes) : undefined;
      },
      async readFile(path) {
        const logged = loggedAt(path);
        if (logged !== undefined) return loggedBytes(logged, objectContent(repo));
        return repo.read(from, path);
      },
      async openFile(path, range = {}) {
        const logged = loggedAt(path);
        if (logged === undefined) return repo.open(from, path, range);
        if (logged === null) return undefined;
        const ref = refOf(logged);
        // A large write's object, by range; a text logged inline, from the entry.
        if (ref) return repo.openObject(ref, range);
        return blobOf(encoder.encode(logged as string), range);
      },
      async files(folder) {
        const logged = [...overlay.keys(), ...[...sharedOverlay.keys()].map(sharedPath)];
        const listed = new Set([
          ...below(logged, folder),
          ...(await committedFiles(repo, from, folder)),
        ]);
        return [...listed].sort();
      },
    };
  }

  async function openFile(
    run: string,
    uri: string,
    options: { actor: Actor; range?: ByteRange },
  ): Promise<OpenedFile> {
    const parsed = parseRunUri(uri);
    if (!parsed) throw new FileTransferError("invalid", `${uri} is not a run URI of a run file`);
    if (!attached) throw new Error("this history is not plugged into an engine");
    const { actor } = options;
    if (!(await attached.ports.policy.can(actor, "run.read", { run }))) {
      throw new FileTransferError("not-readable", `${actor.kind}:${actor.id} may not read ${run}`);
    }
    const path = runUriPath(parsed);
    let opened: OpenedBlob | undefined;
    let read: () => Promise<Uint8Array | undefined>;
    if (parsed.at) {
      const state = await restore(run, parsed.at);
      opened = await state.openFile(path, options.range);
      read = () => state.readFile(path);
    } else {
      // The file as the last checkpoint (or a later write) left it. A file its live recording has
      // not written since the last commit is the commit's: served from it (an LFS file by range,
      // its oid as hash). Otherwise from the run folder, streamed by range and hashed by streaming,
      // never held whole in memory.
      const recording = recordings.get(run);
      const repo = recording && !recording.dirty.has(path) ? await readRepo(run) : undefined;
      const head = await repo?.head();
      opened = repo && head ? await repo.open(head, path, options.range) : undefined;
      if (opened) {
        read = async () => (repo && head ? repo.read(head, path) : undefined);
      } else {
        opened = await folderBlob(run, path, options.range);
        read = async () => undefined;
      }
    }
    if (!opened) throw new FileTransferError("not-found", `no file ${uri}`);
    // An LFS file's hash is its oid; a small file is hashed whole.
    const hash = opened.sha256 ?? new Sha256().update((await read()) ?? new Uint8Array()).hex();
    return {
      reference: fileReference(parsed, {
        size: opened.size,
        type: mediaTypeOf(fileNameOf(parsed)),
        hash,
      }),
      content: opened.content,
    };
  }

  async function openArchive(
    run: string,
    uri: string,
    options: { actor: Actor; format: ArchiveFormat },
  ): Promise<OpenedArchive> {
    const parsed = parseRunFolderUri(uri);
    if (!parsed) throw new FileTransferError("invalid", `${uri} is not a run URI of a run folder`);
    const { actor, format } = options;
    if (!ARCHIVE_FORMATS.includes(format)) {
      throw new FileTransferError("invalid", `${String(format)} is not an archive format`);
    }
    if (!attached) throw new Error("this history is not plugged into an engine");
    if (!(await attached.ports.policy.can(actor, "run.read", { run }))) {
      throw new FileTransferError("not-readable", `${actor.kind}:${actor.id} may not read ${run}`);
    }
    const write = vcs().archive;
    if (!write) throw new Error("this history's vcs writes no archives");
    const folders = runFolderPaths(parsed);
    // The files as the run folder holds them (what openFile serves), or at the history entry.
    let state: RunState | undefined;
    let time = Date.now();
    if (parsed.at) {
      state = await restore(run, parsed.at);
      time = stampTime(state.stamp);
    } else {
      await checkNotArchived(runStore, run);
    }
    const listed: string[] = [];
    for (const folder of folders) {
      listed.push(
        ...(state ? await state.files(folder) : await folderFiles(runStore.files, run, folder)),
      );
    }
    if (!listed.length) throw new FileTransferError("not-found", `no files in ${uri}`);
    // Paths in the archive start at the folder named: `data/…` for `run:root/data`, the
    // instance's id for an instance whole (`root/data/…`, `root/inputs/…`), `shared/…`.
    const top = parsed.path
      ? folders[0]
      : parsed.scope === SHARED
        ? SHARED
        : instancePath(parsed.scope);
    const cut = top.lastIndexOf("/") + 1;
    const rename = (path: string) =>
      parsed.path || parsed.scope === SHARED
        ? path.slice(cut)
        : `${parsed.scope}/${path.slice(top.length + 1)}`;
    const files = (async function* (): AsyncGenerator<ArchiveFile> {
      for (const path of listed) {
        yield {
          path: rename(path),
          open: () => (state ? state.openFile(path) : openFolderFile(runStore.files, run, path)),
        };
      }
    })();
    const name = [run, parsed.scope, ...(parsed.path ? parsed.path.split("/") : [])].join("-");
    return {
      archive: {
        uri: formatRunFolderUri(parsed),
        name: `${name}${parsed.at ? `-${parsed.at}` : ""}.${format}`,
        type: ARCHIVE_TYPES[format],
        format,
      },
      content: write(format, files, { time }),
    };
  }

  /** The snapshot of an instance that started after the last commit, from its start entry. */
  function startedSnapshot(entry: StartEntry): SnapshotRecord {
    return {
      instance: entry.instance,
      process: entry.process,
      hash: entry.hash,
      step: 0,
      status: "running",
      machine: { path: [] },
      visits: {},
      variables: structuredClone(entry.variables),
      ...(entry.parent ? { parent: entry.parent } : {}),
      ...(entry.item !== undefined ? { item: structuredClone(entry.item) } : {}),
      stamp: entry.stamp,
    };
  }

  /** Applies one logged entry to an instance's snapshot (and the files it wrote). */
  function fold(snapshot: SnapshotRecord, entry: HistoryEntry, files: Map<string, LoggedContent>) {
    snapshot.stamp = entry.stamp;
    if (entry.triggers) {
      const records = readRecords(entry.triggers);
      if (records.length) snapshot.triggers = records;
      else delete snapshot.triggers;
    }
    switch (entry.type) {
      case "write":
        // Shared files are folded across instances, in the run's order (see restore).
        if (!entry.shared) files.set(dataPath(entry.instance, entry.path), loggedContent(entry));
        applyVariableChanges(snapshot.variables, entry.variables);
        break;
      case "edit":
        applyVariableChanges(snapshot.variables, entry.variables);
        break;
      case "step":
        snapshot.step = entry.step;
        delete snapshot.transition;
        snapshot.machine = {
          ...(entry.event ? { event: entry.event } : {}),
          path: [...entry.to],
        };
        Object.assign(snapshot.visits, entry.visits);
        applyVariableChanges(snapshot.variables, entry.variables);
        dropEndedData(snapshot);
        dropEndedOutputs(snapshot);
        dropEndedCleanups(snapshot);
        foldReasons(snapshot, entry);
        break;
      case "end":
        snapshot.status = entry.status;
        snapshot.machine = { ...snapshot.machine, path: [] };
        delete snapshot.stateData;
        delete snapshot.triggers;
        // Failed cleanups stay visible after the end; nothing else is left.
        dropEndedCleanups(snapshot);
        delete snapshot.transition;
        clearOutputs(snapshot);
        break;
      case "close": {
        const record = findData(snapshot, entry.state, entry.id);
        if (record) closeRecord(record, entry.status);
        break;
      }
      case "draft": {
        const record = findData(snapshot, entry.state, entry.id);
        if (record) draftRecord(record, entry.draft);
        break;
      }
      case "cancel":
        snapshot.cancel = {
          ...(entry.actor ? { actor: structuredClone(entry.actor) } : {}),
          at: entry.at,
          handled: entry.handled,
          ...(entry.graceUntil !== undefined ? { graceUntil: entry.graceUntil } : {}),
        };
        break;
      case "outputs":
        foldOutputs(snapshot, entry);
        break;
      case "transition": {
        const transition = readTransition(entry.transition);
        snapshot.transition = transition;
        snapshot.machine = { ...snapshot.machine, path: pathOf(transition) };
        applyVariableChanges(snapshot.variables, entry.variables);
        dropEndedData(snapshot);
        dropEndedOutputs(snapshot);
        dropEndedCleanups(snapshot);
        break;
      }
      case "cleanup": {
        const cleanups = snapshot.cleanups ?? [];
        putCleanup(cleanups, readCleanup(entry.record));
        snapshot.cleanups = cleanups;
        break;
      }
      case "agent": {
        // A call's memory is its job record (statewalker-root#696), not the snapshot.
        applyVariableChanges(snapshot.variables, entry.variables);
        break;
      }
      case "show": {
        const { state, visit, key, blocks, actions } = entry;
        const before = findData(snapshot, state, key);
        const ran = before?.type === "view" && before.visit === visit ? before.actions : undefined;
        const record: StateDataRecord = {
          type: "view",
          state,
          visit,
          key,
          blocks: structuredClone(blocks),
          ...(actions
            ? {
                actions: Object.fromEntries(
                  Object.entries(actions).map(([name, a]) => [
                    name,
                    { label: a.label, ...(ran?.[name]?.run ? { run: ran[name].run } : {}) },
                  ]),
                ),
              }
            : {}),
        };
        putData(snapshot, record);
        break;
      }
      case "request":
        putData(snapshot, {
          type: "request",
          state: entry.state,
          visit: entry.visit,
          key: entry.request.id,
          request: structuredClone(entry.request),
        });
        break;
      case "answer": {
        const record = findData(snapshot, entry.state, entry.id);
        if (record) answerRecord(record, entry.answer, entry.actor, entry.at, entry.uploadedBy);
        break;
      }
      case "action": {
        const record = findData(snapshot, entry.state, entry.key);
        const offered = record?.type === "view" ? record.actions?.[entry.name] : undefined;
        if (offered) {
          offered.run = { input: structuredClone(entry.input), actor: entry.actor, at: entry.at };
        }
        break;
      }
      case "start":
        snapshot.variables = structuredClone(entry.variables);
        break;
      case "migrate": {
        // The instance as the migration left it, whole (statewalker-root#663).
        const { stamp } = snapshot;
        for (const key of Object.keys(snapshot)) delete (snapshot as Record<string, unknown>)[key];
        Object.assign(snapshot, structuredClone(entry.snapshot), {
          instance: entry.instance,
          stamp,
        });
        break;
      }
    }
  }

  /** After a step: the reasons of the states it left. */
  function foldReasons(snapshot: SnapshotRecord, entry: StepEntry) {
    const reasons = { ...snapshot.reasons };
    exitReasons(reasons, entry, snapshot.visits);
    if (Object.keys(reasons).length) snapshot.reasons = reasons;
    else delete snapshot.reasons;
  }

  function findData(snapshot: SnapshotRecord, state: string, key: string) {
    return snapshot.stateData?.find((r) => r.state === state && r.key === key);
  }

  /** Puts a record in place of the one at its state and key, or last. */
  function putData(snapshot: SnapshotRecord, record: StateDataRecord) {
    const data = snapshot.stateData ?? [];
    const i = data.findIndex((r) => r.state === record.state && r.key === record.key);
    if (i >= 0) data[i] = record;
    else data.push(record);
    snapshot.stateData = data;
  }

  /**
   * After a step: the cleanups of visits no longer active are gone once done; pending ones (a
   * failed attempt) and failed ones stay (core's exit-records.ts).
   */
  function dropEndedCleanups(snapshot: SnapshotRecord) {
    const path = new Set(snapshot.machine.path);
    const kept = keptCleanups(
      snapshot.cleanups ?? [],
      (state, visit) => path.has(state) && snapshot.visits[state] === visit,
    );
    if (kept.length) snapshot.cleanups = kept;
    else delete snapshot.cleanups;
  }

  /** After a step: the records of visits no longer active are gone (their states exited). */
  function dropEndedData(snapshot: SnapshotRecord) {
    if (!snapshot.stateData) return;
    const path = new Set(snapshot.machine.path);
    const kept = snapshot.stateData.filter(
      (r) => path.has(r.state) && snapshot.visits[r.state] === r.visit,
    );
    if (kept.length) snapshot.stateData = kept;
    else delete snapshot.stateData;
  }

  /**
   * A recording that goes on from a stored run (`restore`'s state): its stamps after the run's
   * last one, its record as run.json holds it, and what was written after the head commit
   * (checkpoints, log, files) is in the run folder only: the next run commit takes it, as the
   * history that wrote it would have.
   */
  async function reopenRecording(
    run: string,
    state: RunState,
    clock: { now(): number },
  ): Promise<Recording> {
    const recording = newRecording(clock, state);
    recording.commitId = state.commit;
    // An instance that ended and logs again (a late write): its ended line in the next commit's
    // summary carries that entry's stamp (statewalker-fsm#291).
    for (const s of state.instances) {
      if (s.status !== "running") recording.endedStatus.set(s.instance, s.status);
    }
    const repo = await readRepo(run);
    // The head commit's stamp is its message's (its run.json's may be older, #265).
    const headStamp = repo ? await commitStampOf(repo, state.commit) : "";
    if (state.stamp > headStamp) {
      const instances = state.instances.map((s) => s.instance);
      const { paths, changed } = await uncommitted(runStore, log, run, headStamp, instances);
      for (const path of paths) recording.dirty.add(path);
      for (const instance of changed) recording.changed.add(instance);
    }
    return recording;
  }

  async function resume(run: string, resumeOptions: { paused?: boolean } = {}): Promise<RunHandle> {
    if (!attached) throw new Error("this history is not plugged into an engine");
    const state = await restore(run);
    if (state.run.status !== "running") {
      throw new Error(`run ${run} has ended (${state.run.status}): it cannot be resumed`);
    }
    // A run of an older layout moves to this one before anything of this layout is written to it
    // (log lines, job records): from then on an engine of the older layout refuses it.
    if (state.run.layout !== LAYOUT_VERSION) {
      await writeRunRecord(runStore.files, run, state.run);
      state.run.layout = LAYOUT_VERSION;
    }
    recordings.set(run, await reopenRecording(run, state, attached.ports.clock));
    // Failed children whose parent committed no childFailed for them after their end.
    const undelivered: string[] = [];
    for (const child of state.instances) {
      if (child.status !== "failed" || !child.parent) continue;
      let delivered = false;
      for await (const e of log.entries(run, child.parent.instance, child.stamp)) {
        if (
          e.type === "step" &&
          (e.facts as { child?: string } | undefined)?.child === child.instance
        ) {
          delivered = true;
          break;
        }
      }
      if (!delivered) undelivered.push(child.instance);
    }
    return attached.resume({
      undelivered,
      run,
      owner: state.run.owner,
      snapshot: state.instances.map(({ stamp: _stamp, ...rest }) => rest as InstanceSnapshot),
      shared: state.shared,
      ...(state.run.agents ? { agents: state.run.agents } : {}),
      ...(resumeOptions.paused ? { paused: true } : {}),
      ...(state.run.continuedFrom ? { continuedFrom: state.run.continuedFrom } : {}),
    });
  }

  async function settled(run: string): Promise<void> {
    const engine = attached;
    if (!engine) throw new Error("this history is not plugged into an engine");
    // The run's end may come with no later event of the run (its root's continuation starts
    // while its last commit holds the gate): its end wakes this too, once per call.
    void engine.handle(run)?.finished.then(
      () => wakeSoon(run),
      () => {},
    );
    for (;;) {
      let woken: () => void = () => {};
      const next = new Promise<void>((resolve) => {
        woken = resolve;
      });
      const set = watchers.get(run) ?? new Set();
      set.add(woken);
      watchers.set(run, set);
      const handle = engine.handle(run);
      const offHeld = handle?.control.onHeld(() => wake(run));

      // What the history is writing for the run, then a turn for anything it set off.
      let queue: Promise<unknown> | undefined;
      while (recordings.get(run)?.queue !== queue) {
        queue = recordings.get(run)?.queue;
        await queue;
      }
      await new Promise((resolve) => setTimeout(resolve, 0));
      const held = (handle?.control.held.length ?? 0) > 0;
      const rec = recordings.get(run);
      const quiet =
        !busy.has(run) && (rec === undefined || rec.queue === queue) && !engine.isBusy(run);
      if (quiet && (!handle || held || engine.rests(run))) {
        offHeld?.();
        watchers.get(run)?.delete(woken);
        return;
      }
      // The engine's work may end with no event of the run (the end of a job nobody watches, whose
      // record the store refused): while it is at work, look again soon.
      const again = engine.isBusy(run) ? setTimeout(woken, 10) : undefined;
      await next;
      clearTimeout(again);
      watchers.get(run)?.delete(woken);
      offHeld?.();
    }
  }

  async function runs(query: RunQuery = {}): Promise<RunIndexEntry[]> {
    const found: RunIndexEntry[] = [];
    for (const entry of await index.entries()) {
      if (query.status && entry.status !== query.status) continue;
      if (query.pinned && !entry.pinned.includes(query.pinned)) continue;
      const owner = query.owner;
      if (owner && (entry.owner.kind !== owner.kind || entry.owner.id !== owner.id)) continue;
      found.push(entry);
    }
    return found.sort((a, b) => (a.run < b.run ? -1 : a.run > b.run ? 1 : 0));
  }

  /** The instances of a run with a folder in the run store (logged or committed). */
  async function instanceFolders(run: string): Promise<string[]> {
    const folder = instancesFolder(run);
    const out: string[] = [];
    if (!(await runStore.files.exists(folder))) return out;
    for await (const f of runStore.files.list(folder)) {
      if (f.kind !== "directory") continue;
      const id = await instanceOfFolder(f.name, (p) => runStore.files.read(runFilePath(run, p)));
      if (id) out.push(id);
    }
    return out.sort(compareInstances);
  }

  /**
   * Where the last pages cut stood, by run and `next` stamp: each instance with entries left, by
   * its next entry's stamp. A page from that `next` opens such an instance only once its entry is
   * due, so paging through a run reads each log about once, not once per page
   * (statewalker-fsm#289). Still true when the run logged more since (from this engine or another):
   * stamps only grow, and a logged entry stays. Instances not named are opened as before. A few
   * kept, the oldest dropped.
   */
  const cursors = new Map<string, Map<string, string>>();
  const CURSORS = 8;
  const cursorKey = (run: string, next: string) => `${run}\n${next}`;

  async function page(run: string, query: PageQuery = {}): Promise<HistoryPage> {
    const ended = endsOf(run);
    const since = query.since;
    const known = ended;
    const ahead = since !== undefined ? cursors.get(cursorKey(run, since)) : undefined;
    const instances = (query.instances ?? (await instanceFolders(run))).filter((instance) => {
      const last = known.get(instance);
      return since === undefined || last === undefined || last > since;
    });
    const { ahead: left, ...page } = await readPage(
      instances,
      async function* (instance, after) {
        for await (const entry of log.entries(run, instance, after)) {
          if (entry.type === "end") known.set(instance, entry.stamp);
          yield entry;
        }
      },
      query,
      ahead,
    );
    if (left && page.next !== undefined) {
      cursors.set(cursorKey(run, page.next), left);
      if (cursors.size > CURSORS) cursors.delete(cursors.keys().next().value as string);
    }
    return page;
  }

  async function lastPage(
    run: string,
    query: LastPageQuery & { instances?: string[] } = {},
  ): Promise<HistoryPage> {
    const ended = endsOf(run);
    const known = ended;
    const instances = query.instances ?? (await instanceFolders(run));
    return readLastPage(
      instances,
      async function* (instance) {
        let first = true;
        for await (const entry of log.entriesBefore(run, instance)) {
          if (first && entry.type === "end") known.set(instance, entry.stamp);
          first = false;
          yield entry;
        }
      },
      { ...(query.limit !== undefined ? { limit: query.limit } : {}), last: known },
    );
  }

  const archiveContext = (): ArchiveContext => {
    if (!options.archive) throw new NoArchiveStoreError();
    return {
      runStore,
      vcs: vcs(),
      archive: options.archive,
      now: () => attached?.ports.clock.now() ?? Date.now(),
      live: (run) => attached?.handle(run) !== undefined,
      ...(options.dependents ? { dependents: options.dependents } : {}),
    };
  };

  async function continuation(run: string): Promise<RunHandle | undefined> {
    const engine = attached;
    if (!engine) throw new Error("this history is not plugged into an engine");
    const record = await readRunRecord(runStore.files, run);
    const next = record?.continuedAs;
    if (!record || !next || engine.handle(next)) return undefined;
    const started = await readIndexEntry(runStore.files, next);
    if (started) {
      if (started.continuedFrom !== run) {
        throw new Error(`run ${next} exists but does not continue ${run}`);
      }
      return undefined;
    }
    // A start that carried files over but never committed: none of it is history yet.
    if (await runStore.files.exists(runFolder(next))) {
      await runStore.files.remove(runFolder(next));
      log.forget(next);
    }
    const end = await restore(run);
    const root = end.instances.find((i) => i.instance === ROOT_INSTANCE);
    return engine.start({
      process: record.hash,
      actor: record.owner,
      parameters: structuredClone(root?.variables ?? {}),
      runId: next,
      ...(record.agents ? { agents: record.agents } : {}),
      continuedFrom: run,
    });
  }

  const history: History = {
    extension,
    continuation,
    archive: async (run) => {
      const archived = await archiveRun(archiveContext(), run);
      log.forget(run);
      return archived;
    },
    reload: (run, reloadOptions) => reloadRun(archiveContext(), run, reloadOptions),
    page,
    lastPage,
    restoreInstances,
    endedSummary,
    endedInstances: (run) => endsOf(run),
    visitCheckpoints: (run) => readVisitCheckpoints(runStore.files, run),
    entriesBefore: (run, instance, before) => log.entriesBefore(run, instance, before),
    record: (run) => readRunRecord(runStore.files, run),
    alternative(alternative) {
      if (!attached) throw new Error("this history is not plugged into an engine");
      if (!options.vcs) throw new Error("this history has no vcs: runs are not committed");
      // Written on the engine's own store: the run index cache is told of the new entry.
      return restartFrom(history, attached, options.vcs, alternative).finally(() =>
        index.changed(alternative.alt),
      );
    },
    migrate(plan, migrateOptions) {
      if (!attached) throw new Error("this history is not plugged into an engine");
      if (attached.handle(plan.run)) throw new Error(`run ${plan.run} is live: release it first`);
      recordings.delete(plan.run);
      const deps = { runStore, log, vcs: vcs(), clock: attached.ports.clock };
      return applyMigration(history, deps, plan, migrateOptions);
    },
    writer: (run, instance) => log.writer(run, instance),
    entries: (run, instance, since, readOptions) => log.entries(run, instance, since, readOptions),
    restore,
    resume,
    settled,
    betweenCommits(run, task) {
      const state = recordings.get(run);
      if (!state) return task();
      const next = state.queue.then(task);
      state.queue = next.catch(() => {});
      return next;
    },
    storedThrough(run) {
      const state = recordings.get(run);
      if (!state || state.storedUnknown) return undefined;
      const [first] = state.storing;
      // Nothing before the first entry being stored is known stored when this recording gave it
      // its first stamp: "" is before every stamp.
      return first ? (first.before ?? "") : state.issued;
    },
    runs,
    openFile,
    openArchive,
    async writeContent(run, entry) {
      const logged = loggedContent(entry);
      const repo = refOf(logged) ? await readRepo(run) : undefined;
      if (refOf(logged) && !repo) throw new Error(`run ${run} has no repository`);
      return loggedText(logged, async (ref) =>
        repo ? (await repo.openObject(ref))?.content : undefined,
      );
    },
  };
  return history;
}
