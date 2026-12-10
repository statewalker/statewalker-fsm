// The history of runs over a run store. Its extension writes every instance's entries as the
// engine runs (start, steps, writes, end, each with the variables it changed), a working
// checkpoint at every leaf entry (checkpoint.ts) and the run commits of each run repository; its
// reader gives entries back, restores a run at any stamp and resumes a stopped one.

import type { Actor, AnswerWrite, FileReference, StateDataRecord, Timer } from "../core/index.ts";
import {
  compareInstances,
  createStamper,
  dataPath,
  type Engine,
  type Extension,
  exitReasons,
  FileTransferError,
  fileNameOf,
  fileReference,
  INSTANCES,
  type InstanceSnapshot,
  instancesFolder,
  mediaTypeOf,
  parseRunPath,
  parseRunUri,
  RUN_RECORD,
  type RunHandle,
  type RunStore,
  runFilePath,
  runFolder,
  runRelativePath,
  runUriPath,
  Sha256,
  sharedPath,
  snapshotPath,
} from "../core/index.ts";
import { type AlternativeOptions, restartFrom } from "./alternatives.ts";
import { readCheckpoint, uncommitted, writeCheckpoint } from "./checkpoint.ts";
import type {
  AgentEntry,
  EditEntry,
  HistoryEntry,
  StartEntry,
  StepEntry,
  UnstampedEntry,
  VariableChanges,
  WriteEntry,
} from "./entries.ts";
import { HistoryLog, type LogOptions, type LogWriter, type ReadOptions } from "./log.ts";
import { clearOutputs, dropEndedOutputs, foldOutputs, outputsEntry } from "./outputs.ts";
import {
  checkLayout,
  LAYOUT_VERSION,
  type RunIndexEntry,
  type RunQuery,
  type RunRecord,
  type SnapshotRecord,
} from "./records.ts";
import type {
  ByteRange,
  OpenedBlob,
  RunRepository,
  RunRepositoryReader,
  RunVcs,
} from "./repository.ts";
import {
  commitMessage,
  commitStamp,
  decodeRunRecord,
  decodeSnapshot,
  indexEntryOf,
  listIndexedRuns,
  readIndexEntry,
  readRunRecord,
  writeIndexEntry,
} from "./run-files.ts";

export type HistoryOptions = LogOptions & {
  /** The git layer of run repositories; without it, runs are logged but never committed. */
  vcs?: RunVcs;
  /**
   * A run commit happens at the next leaf entry once this many ms passed since the last (60 s);
   * the leaf entries before it are working checkpoints, not commits.
   */
  logTimeout?: number;
};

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
};

/** A file opened for reading: its reference and its bytes (the range asked for). */
export type OpenedFile = { reference: FileReference; content: AsyncIterable<Uint8Array> };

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
  restore(run: string, at?: string): Promise<RunState>;
  /** Continues a stopped run where its history ends, on the engine this history is plugged in. */
  resume(run: string, options?: { paused?: boolean }): Promise<RunHandle>;
  /** The runs of the run index matching `query`. */
  runs(query?: RunQuery): Promise<RunIndexEntry[]>;
  /** A run's `run.json` as its last checkpoint wrote it; undefined when there is no such run. */
  record(run: string): Promise<RunRecord | undefined>;
  /**
   * Restart from here: writes a new run `alt`, owned by `owner`, continuing `run` from the stamp
   * `at` on a branch of its run repository, ready to resume (`resume(alt)`). The original is not
   * changed.
   */
  alternative(options: AlternativeOptions): Promise<void>;
  /**
   * Opens a file of a run by its run URI: as the run folder holds it (the last checkpoint), or
   * with `?at=` as it was at that history entry. Needs `run.read` (the engine this history is plugged in asks its policy).
   * Rejects with a `FileTransferError`: `invalid` (not a run URI of the run), `not-readable`,
   * `not-found`.
   */
  openFile(
    run: string,
    uri: string,
    options: { actor: Actor; range?: ByteRange },
  ): Promise<OpenedFile>;
};

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const DEFAULT_LOG_TIMEOUT = 60_000;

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

/** The JSON of a timer list, to tell whether it changed (absent and empty are the same). */
function timersKey(timers: Timer[] | undefined): string {
  return JSON.stringify((timers ?? []).map((t) => [t.id, t.armingState, t.fireAt, t.event]));
}

/** Whether any instance of a run waits for an answer (an open request). */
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
  writers: Map<string, LogWriter>;
  /** Each instance's variables as its last entry left them. */
  variables: Map<string, Record<string, unknown>>;
  /** Each instance's timers as its last entry left them (their JSON). */
  timers: Map<string, string>;
  record?: RunRecord;
  repo?: RunRepository;
  /** Paths (relative to the run folder) written since the last commit. */
  dirty: Set<string>;
  /** Instances with entries since the last commit. */
  changed: Set<string>;
  /** Instances with entries since the last checkpoint. */
  unsaved: Set<string>;
  /** The last run commit (the run index entry names it). */
  commitId?: string;
  /** Whether the run waited for an answer at its last checkpoint (the run index follows it). */
  waiting: boolean;
  lastCommit: number;
  /** Serializes this run's commits. */
  queue: Promise<unknown>;
};

export function createHistory(runStore: RunStore, options: HistoryOptions = {}): History {
  const log = new HistoryLog(runStore, options);
  const logTimeout = options.logTimeout ?? DEFAULT_LOG_TIMEOUT;
  const recordings = new Map<string, Recording>();
  let attached: Engine | undefined;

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
    writers: new Map(),
    variables: new Map(
      (from?.instances ?? []).map((s) => [s.instance, structuredClone(s.variables)]),
    ),
    timers: new Map((from?.instances ?? []).map((s) => [s.instance, timersKey(s.timers)])),
    ...(from ? { record: { ...from.run } } : {}),
    dirty: new Set(),
    changed: new Set(),
    unsaved: new Set(),
    waiting: from ? waitingOf(from.instances) : false,
    lastCommit: clock.now(),
    queue: Promise.resolve(),
  });

  const extension: Extension = (engine: Engine) => {
    attached = engine;
    const clock = engine.ports.clock;
    const liveSnapshot = (run: string, instance: string) =>
      engine.snapshot(run)?.find((s) => s.instance === instance);

    const recording = (run: string): Recording => {
      let state = recordings.get(run);
      if (!state) {
        state = newRecording(clock);
        recordings.set(run, state);
      }
      return state;
    };

    /**
     * Writes an entry; steps and writes carry the variables changed since the last entry.
     * Returns its stamp.
     */
    const record = async (run: string, entry: UnstampedEntry): Promise<string> => {
      const state = recording(run);
      let writer = state.writers.get(entry.instance);
      if (!writer) {
        writer = log.writer(run, entry.instance);
        state.writers.set(entry.instance, writer);
      }
      const stamped = { stamp: state.stamp(), ...entry } as HistoryEntry;
      const live = stamped.type === "start" ? undefined : liveSnapshot(run, entry.instance);
      if (stamped.type === "start") {
        state.variables.set(entry.instance, structuredClone(stamped.variables));
        state.timers.set(entry.instance, timersKey(undefined));
      } else if (stamped.type === "end") {
        state.timers.delete(entry.instance);
      } else if (live) {
        // Timers travel with the entry that changed them: the whole list, when it changed.
        const key = timersKey(live.timers);
        if (key !== state.timers.get(entry.instance)) {
          stamped.timers = structuredClone(live.timers ?? []);
          state.timers.set(entry.instance, key);
        }
      }
      if (
        stamped.type === "step" ||
        stamped.type === "write" ||
        stamped.type === "agent" ||
        stamped.type === "edit"
      ) {
        const now = live?.variables;
        const change = now
          ? variableChanges(state.variables.get(entry.instance) ?? {}, now)
          : undefined;
        if (change && now) {
          (stamped as StepEntry | WriteEntry | AgentEntry | EditEntry).variables = change;
          state.variables.set(entry.instance, now);
        }
      }
      await writer.append(stamped);
      state.lastStamp = stamped.stamp;
      state.changed.add(entry.instance);
      state.unsaved.add(entry.instance);
      const chunk = writer.chunk;
      if (chunk) state.dirty.add(runRelativePath(run, chunk) as string);
      return stamped.stamp;
    };

    /**
     * A working checkpoint (checkpoint.ts): the snapshots of the instances in `instances`, at the
     * run's last stamp, then run.json. Resolves the paths written.
     */
    const save = async (run: string, state: Recording, instances: Set<string>) => {
      const stamp = state.lastStamp;
      const record = state.record as RunRecord;
      const live = engine.snapshot(run) ?? [];
      const changed = live
        .filter((s) => instances.has(s.instance))
        .map((s): SnapshotRecord => ({ ...s, stamp }));
      state.unsaved.clear();
      state.waiting = waitingOf(live);
      record.stamp = stamp;
      const written = await writeCheckpoint(runStore.files, run, record, changed);
      for (const path of written) state.dirty.add(path);
    };

    /** A run commit: a checkpoint of the instances changed since the last commit, then git. */
    const commit = (run: string, summary: string) => {
      const state = recording(run);
      const next = state.queue.then(async () => {
        if (!options.vcs || !state.record) return;
        state.repo ??= await openRepo(run);
        const stamp = state.lastStamp;
        await save(run, state, state.changed);
        const paths = [...state.dirty];
        state.dirty.clear();
        for (const instance of state.changed) state.writers.get(instance)?.closeChunk();
        state.changed.clear();
        state.lastCommit = clock.now();
        const id = await state.repo.commit({
          paths,
          message: commitMessage(stamp, summary),
          time: clock.now(),
        });
        state.commitId = id;
        await writeIndexEntry(runStore.files, indexEntryOf(state.record, id));
        await engine.bus.emit("run.committed", { run, commit: id, stamp });
      });
      state.queue = next.catch(() => {});
      return next;
    };

    /**
     * A working checkpoint of the instances changed since the last one, uncommitted: the next run
     * commit takes it. With `index`, the run index entry is rewritten after it.
     */
    const checkpoint = (run: string, index = false) => {
      const state = recording(run);
      const next = state.queue.then(async () => {
        if (!options.vcs || !state.record) return;
        await save(run, state, state.unsaved);
        if (index) {
          await writeIndexEntry(runStore.files, indexEntryOf(state.record, state.commitId ?? ""));
        }
      });
      state.queue = next.catch(() => {});
      return next;
    };

    engine.bus.on("instance.started", async ({ run, pinned, agents, ...rest }) => {
      await record(run, { type: "start", ...rest });
      if (rest.instance !== "root") return;
      const state = recording(run);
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
      };
      await commit(run, "start");
    });
    engine.bus.on("data.written", async (event) => {
      const { run, instance, path, content, shared } = event;
      const stamp = await record(run, {
        type: "write",
        instance,
        path,
        content,
        ...(shared ? { shared: true as const } : {}),
      });
      const state = recording(run);
      if (shared) {
        event.version = stamp;
        if (state.record) state.record.shared = { ...state.record.shared, [path]: stamp };
        state.dirty.add(sharedPath(path));
      } else {
        state.dirty.add(dataPath(instance, path));
      }
    });
    engine.bus.on("data.edited", async ({ run, ...rest }) => {
      await record(run, { type: "edit", ...rest });
      const state = recording(run);
      state.changed.add(rest.instance);
      await commit(run, `${rest.instance} edited by ${rest.actor.kind}:${rest.actor.id}`);
    });
    engine.bus.on(
      "state.data",
      async ({ run, instance, change, record: data, actor, action, by }) => {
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
        // The run starts or stops waiting for someone: a checkpoint now, and the run index
        // follows it (asks no longer commit).
        if (waitingOf(engine.snapshot(run) ?? []) !== rec.waiting) await checkpoint(run, true);
      },
    );
    engine.bus.on("agent.call", async ({ run, instance, state, visit, record: call }) => {
      await record(run, { type: "agent", instance, state, visit, ...call });
    });
    engine.bus.on("outputs.read", async ({ run, instance, ...baseline }) => {
      await record(run, outputsEntry(instance, baseline));
    });
    engine.bus.on("step", async ({ run, ...rest }) => {
      await record(run, { type: "step", ...rest });
      // Every leaf entry is a checkpoint; a run commit once the log timeout passed. Awaited: the
      // visits it entered start only once it is written.
      if (clock.now() - recording(run).lastCommit >= logTimeout) {
        await commit(run, rest.step === 0 ? "entered" : `step ${rest.step}: ${rest.event}`);
      } else {
        await checkpoint(run);
      }
    });
    engine.bus.on("instance.cancel", async ({ run, ...rest }) => {
      await record(run, { type: "cancel", ...rest });
      await commit(run, `${rest.instance} cancel`);
    });
    engine.bus.on("run.terminated", async ({ run, ...rest }) => {
      await record(run, { type: "terminate", instance: "root", ...rest });
      await commit(run, "terminate");
    });
    engine.bus.on("instance.ended", async ({ run, ...rest }) => {
      await record(run, { type: "end", ...rest });
      const state = recording(run);
      if (rest.instance === "root" && state.record) {
        state.record.status = rest.status;
        state.record.endedAt = clock.now();
      }
      await commit(run, `${rest.instance} ${rest.status}`);
      // Recording stops once no instance runs (children may outlive the root; a child waiting
      // its turn, with no states entered yet, does not count).
      const running = (engine.snapshot(run) ?? []).some(
        (s) => s.status === "running" && s.machine.path.length > 0,
      );
      if (!running) recordings.delete(run);
    });
  };

  /** The instances of a run: those committed at `commit`, and those only logged since. */
  async function instancesAt(run: string, repo: RunRepositoryReader, commit: string) {
    const committed = new Set(await repo.list(commit, INSTANCES));
    const all = new Set(committed);
    const folder = instancesFolder(run);
    if (await runStore.files.exists(folder)) {
      for await (const f of runStore.files.list(folder)) {
        if (f.kind === "directory") all.add(f.name);
      }
    }
    return { committed, all: [...all].sort() };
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
    const record = saved.record;
    const instances: SnapshotRecord[] = [];
    const writes: WriteEntry[] = [];
    const overlay = new Map<string, string | null>();
    let last = record.stamp;
    for (const instance of all) {
      let snapshot = saved.snapshots.get(instance);
      if (!snapshot && committed.has(instance)) {
        const bytes = await repo.read(head, snapshotPath(instance));
        if (bytes) snapshot = decodeSnapshot(bytes);
      }
      // Shared writes count from the run record's stamp, which may be older than the snapshot's.
      let since = snapshot?.stamp;
      if (since !== undefined && since > record.stamp) since = record.stamp;
      for await (const entry of log.entries(run, instance, since)) {
        if (entry.type === "write" && entry.shared && entry.stamp > record.stamp) {
          writes.push(entry);
        }
        if (snapshot && entry.stamp <= snapshot.stamp) continue;
        if (!snapshot) {
          if (entry.type !== "start") break;
          snapshot = startedSnapshot(entry);
        }
        fold(snapshot, entry, overlay);
        if (entry.stamp > last) last = entry.stamp;
      }
      if (snapshot) instances.push(snapshot);
    }
    const shared = { ...record.shared };
    const sharedOverlay = new Map<string, string | null>();
    writes.sort((a, b) => (a.stamp < b.stamp ? -1 : 1));
    for (const entry of writes) {
      sharedOverlay.set(entry.path, entry.content);
      if (entry.content === null) delete shared[entry.path];
      else shared[entry.path] = entry.stamp;
    }
    instances.sort((a, b) => compareInstances(a.instance, b.instance));
    record.stamp = last;
    record.shared = shared;
    const root = instances.find((s) => s.instance === "root");
    record.status = root?.status ?? "running";
    if (record.status === "running") delete record.endedAt;
    /** Writes logged after the checkpoint come first; the run folder has the rest. */
    const bytesOf = async (path: string) => {
      const parsed = parseRunPath(path);
      const key = parsed?.kind === "data" ? `${parsed.instance}/${parsed.path}` : undefined;
      const sharedKey = parsed?.kind === "shared" ? parsed.path : undefined;
      const logged =
        key !== undefined && overlay.has(key)
          ? overlay.get(key)
          : sharedKey !== undefined && sharedOverlay.has(sharedKey)
            ? sharedOverlay.get(sharedKey)
            : undefined;
      if (logged === null) return undefined;
      return logged !== undefined ? encoder.encode(logged) : folderBytes(run, path);
    };
    const textOf = async (path: string) => {
      const bytes = await bytesOf(path);
      return bytes ? decoder.decode(bytes) : undefined;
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
        const bytes = await bytesOf(path);
        return bytes ? blobOf(bytes, range) : undefined;
      },
    };
  }

  async function restore(run: string, at?: string): Promise<RunState> {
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
    const record = decodeRunRecord((await repo.read(commit, RUN_RECORD)) ?? "{}");
    checkLayout(run, record);
    // Instances with a snapshot at the commit, and those started after it (only logged yet).
    const { committed, all } = await instancesAt(run, repo, commit);
    const instances: SnapshotRecord[] = [];
    let last = record.stamp;
    const overlay = new Map<string, string | null>();
    const shared = { ...record.shared };
    const sharedOverlay = new Map<string, string | null>();
    const writes: WriteEntry[] = [];
    for (const instance of all) {
      let snapshot: SnapshotRecord | undefined;
      if (committed.has(instance)) {
        const bytes = await repo.read(commit, snapshotPath(instance));
        if (bytes) snapshot = decodeSnapshot(bytes);
      }
      for await (const entry of log.entries(run, instance, snapshot?.stamp)) {
        if (at !== undefined && entry.stamp > at) break;
        if (!snapshot) {
          if (entry.type !== "start") break;
          snapshot = startedSnapshot(entry);
        }
        if (entry.type === "write" && entry.shared) writes.push(entry);
        fold(snapshot, entry, overlay);
        if (entry.stamp > last) last = entry.stamp;
      }
      if (snapshot) instances.push(snapshot);
    }
    // Shared writes of every instance, in the run's order: the last one makes each file.
    writes.sort((a, b) => (a.stamp < b.stamp ? -1 : 1));
    for (const entry of writes) {
      sharedOverlay.set(entry.path, entry.content);
      if (entry.content === null) delete shared[entry.path];
      else shared[entry.path] = entry.stamp;
    }
    instances.sort((a, b) => compareInstances(a.instance, b.instance));
    record.stamp = last;
    record.shared = shared;
    const root = instances.find((s) => s.instance === "root");
    record.status = root?.status ?? "running";
    if (record.status === "running") delete record.endedAt;
    const from = commit;
    /** Writes logged after the commit (text inline) come before what is committed. */
    const loggedAt = (path: string): string | null | undefined => {
      const parsed = parseRunPath(path);
      const key = parsed?.kind === "data" ? `${parsed.instance}/${parsed.path}` : undefined;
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
        const key = `${instance}/${path}`;
        if (overlay.has(key)) return overlay.get(key) ?? undefined;
        const bytes = await repo.read(from, dataPath(instance, path));
        return bytes ? decoder.decode(bytes) : undefined;
      },
      shared,
      async readShared(path) {
        if (sharedOverlay.has(path)) return sharedOverlay.get(path) ?? undefined;
        const bytes = await repo.read(from, sharedPath(path));
        return bytes ? decoder.decode(bytes) : undefined;
      },
      async readFile(path) {
        const logged = loggedAt(path);
        if (logged !== undefined) return logged === null ? undefined : encoder.encode(logged);
        return repo.read(from, path);
      },
      async openFile(path, range = {}) {
        const logged = loggedAt(path);
        if (logged === undefined) return repo.open(from, path, range);
        if (logged === null) return undefined;
        return blobOf(encoder.encode(logged), range);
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
      // The run folder: the file as the last checkpoint (or a later write) left it.
      const bytes = await folderBytes(run, path);
      opened = bytes ? blobOf(bytes, options.range) : undefined;
      read = async () => bytes;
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
  function fold(snapshot: SnapshotRecord, entry: HistoryEntry, files: Map<string, string | null>) {
    snapshot.stamp = entry.stamp;
    if (entry.timers) {
      if (entry.timers.length) snapshot.timers = structuredClone(entry.timers);
      else delete snapshot.timers;
    }
    switch (entry.type) {
      case "write":
        // Shared files are folded across instances, in the run's order (see restore).
        if (!entry.shared) files.set(`${entry.instance}/${entry.path}`, entry.content);
        applyVariableChanges(snapshot.variables, entry.variables);
        break;
      case "edit":
        applyVariableChanges(snapshot.variables, entry.variables);
        break;
      case "step":
        snapshot.step = entry.step;
        snapshot.machine = {
          ...(entry.event ? { event: entry.event } : {}),
          path: [...entry.to],
        };
        Object.assign(snapshot.visits, entry.visits);
        applyVariableChanges(snapshot.variables, entry.variables);
        dropEndedData(snapshot);
        dropEndedOutputs(snapshot);
        foldReasons(snapshot, entry);
        break;
      case "end":
        snapshot.status = entry.status;
        snapshot.machine = { ...snapshot.machine, path: [] };
        delete snapshot.stateData;
        delete snapshot.agentCalls;
        delete snapshot.timers;
        clearOutputs(snapshot);
        break;
      case "close": {
        const record = findData(snapshot, entry.state, entry.id);
        if (record?.type === "request") record.request.status = entry.status;
        break;
      }
      case "cancel":
        snapshot.cancel = {
          ...(entry.actor ? { actor: structuredClone(entry.actor) } : {}),
          at: entry.at,
          handled: entry.handled,
        };
        break;
      case "outputs":
        foldOutputs(snapshot, entry);
        break;
      case "agent": {
        applyVariableChanges(snapshot.variables, entry.variables);
        const marks = (snapshot.agentCalls ?? []).filter(
          (m) => m.state !== entry.state || m.visit !== entry.visit,
        );
        marks.push({
          state: entry.state,
          visit: entry.visit,
          calls: entry.call,
          ...(entry.error ? { failure: entry.error } : {}),
        });
        snapshot.agentCalls = marks;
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
        if (record?.type !== "request") break;
        Object.assign(record.request, {
          status: entry.answer.action === "accept" ? "answered" : "declined",
          answer: structuredClone(entry.answer),
          answeredBy: structuredClone(entry.actor),
          answeredAt: entry.at,
          ...(entry.uploadedBy ? { uploadedBy: structuredClone(entry.uploadedBy) } : {}),
        });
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
    }
  }

  /** After a step: the reasons of the states it left, and the agent calls of ended visits gone. */
  function foldReasons(snapshot: SnapshotRecord, entry: StepEntry) {
    const reasons = { ...snapshot.reasons };
    exitReasons(reasons, entry, snapshot.visits);
    if (Object.keys(reasons).length) snapshot.reasons = reasons;
    else delete snapshot.reasons;
    if (!snapshot.agentCalls) return;
    const path = new Set(snapshot.machine.path);
    const kept = snapshot.agentCalls.filter(
      (m) => path.has(m.state) && snapshot.visits[m.state] === m.visit,
    );
    if (kept.length) snapshot.agentCalls = kept;
    else delete snapshot.agentCalls;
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

  async function resume(run: string, resumeOptions: { paused?: boolean } = {}): Promise<RunHandle> {
    if (!attached) throw new Error("this history is not plugged into an engine");
    const state = await restore(run);
    if (state.run.status !== "running") {
      throw new Error(`run ${run} has ended (${state.run.status}): it cannot be resumed`);
    }
    const recording = newRecording(attached.ports.clock, state);
    // What was written after the head commit (checkpoints, log, files) is in the run folder only:
    // the next run commit takes it, as the history that wrote it would have.
    recording.commitId = state.commit;
    const repo = await readRepo(run);
    const headBytes = await repo?.read(state.commit, RUN_RECORD);
    const headStamp = headBytes ? decodeRunRecord(headBytes).stamp : "";
    if (state.stamp > headStamp) {
      const instances = state.instances.map((s) => s.instance);
      const { paths, changed } = await uncommitted(runStore, log, run, headStamp, instances);
      for (const path of paths) recording.dirty.add(path);
      for (const instance of changed) recording.changed.add(instance);
    }
    recordings.set(run, recording);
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
    });
  }

  async function runs(query: RunQuery = {}): Promise<RunIndexEntry[]> {
    const found: RunIndexEntry[] = [];
    for (const id of await listIndexedRuns(runStore.files)) {
      const entry = await readIndexEntry(runStore.files, id);
      if (!entry) continue;
      if (query.status && entry.status !== query.status) continue;
      if (query.pinned && !entry.pinned.includes(query.pinned)) continue;
      const owner = query.owner;
      if (owner && (entry.owner.kind !== owner.kind || entry.owner.id !== owner.id)) continue;
      found.push(entry);
    }
    return found.sort((a, b) => (a.run < b.run ? -1 : a.run > b.run ? 1 : 0));
  }

  const history: History = {
    extension,
    record: (run) => readRunRecord(runStore.files, run),
    alternative(alternative) {
      if (!attached) throw new Error("this history is not plugged into an engine");
      if (!options.vcs) throw new Error("this history has no vcs: runs are not committed");
      return restartFrom(history, attached, options.vcs, alternative);
    },
    writer: (run, instance) => log.writer(run, instance),
    entries: (run, instance, since, readOptions) => log.entries(run, instance, since, readOptions),
    restore,
    resume,
    runs,
    openFile,
  };
  return history;
}
