// The history of runs over a run store. Its extension writes every instance's entries as the
// engine runs (start, steps, writes, end, each with the variables it changed) and makes the run
// commits of each run repository; its reader gives entries back, restores a run at any stamp and
// resumes a stopped one.

import type { Actor, AnswerWrite, FileReference, StateDataRecord, Timer } from "../core/index.ts";
import {
  compareInstances,
  type Engine,
  type Extension,
  exitReasons,
  FileTransferError,
  formatRunUri,
  type InstanceSnapshot,
  instancePath,
  mediaTypeOf,
  parseRunUri,
  RUN_INDEX,
  type RunHandle,
  type RunStore,
  runFolder,
  runUriPath,
  Sha256,
} from "../core/index.ts";
import { type Checkpoint, readCheckpoint, writeCheckpoint } from "./checkpoint.ts";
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
import type { ByteRange, OpenedBlob, RunRepository, RunVcs } from "./repository.ts";
import { createStamper } from "./stamps.ts";

export type HistoryOptions = LogOptions & {
  /** The git layer of run repositories; without it, runs are logged but never committed. */
  vcs?: RunVcs;
  /** A run commit happens at the next step once this many ms passed since the last (60 s). */
  logTimeout?: number;
  /**
   * PROTOTYPE (#687): what makes a leaf entry durable. `log` (today): the log append; run commits
   * at asks, data changes and every `logTimeout`. `snapshot`: the log append plus a working
   * checkpoint (`run.json`, the changed `snapshot.json`s, uncommitted) at every leaf entry; run
   * commits only every `logTimeout`, at the end, and where a committed file is referenced.
   */
  checkpoint?: "log" | "snapshot";
  /** PROTOTYPE (#687): a commit does not close the log chunks (they close by size or count). */
  keepChunks?: boolean;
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
   * The run at `at` (its last entry when absent): the last commit at or before it, plus the
   * logged entries after it folded in. Replay never runs process code.
   */
  restore(run: string, at?: string): Promise<RunState>;
  /** Continues a stopped run where its history ends, on the engine this history is plugged in. */
  resume(run: string): Promise<RunHandle>;
  /** The runs of the run index matching `query`. */
  runs(query?: RunQuery): Promise<RunIndexEntry[]>;
  /**
   * Opens a file of a run by its run URI: at the latest run commit, or with `?at=` as it was at
   * that history entry. Needs `run.read` (the engine this history is plugged in asks its policy).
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

const toJson = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

async function readText(store: RunStore, path: string): Promise<string | undefined> {
  if (!(await store.files.exists(path))) return undefined;
  let text = "";
  for await (const bytes of store.files.read(path)) text += decoder.decode(bytes, { stream: true });
  return text + decoder.decode();
}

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

/** The stamp a run commit's message starts with. */
const commitStamp = (message: string) => message.split(/\s/, 1)[0];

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
  dataChanged: boolean;
  lastCommit: number;
  /** Serializes this run's commits. */
  queue: Promise<unknown>;
};

export function createHistory(runStore: RunStore, options: HistoryOptions = {}): History {
  const log = new HistoryLog(runStore, options);
  const logTimeout = options.logTimeout ?? DEFAULT_LOG_TIMEOUT;
  const snapshotMode = options.checkpoint === "snapshot";
  const recordings = new Map<string, Recording>();
  let attached: Engine | undefined;

  const openRepo = (run: string) => {
    if (!options.vcs) throw new Error("this history has no vcs: runs are not committed");
    return options.vcs.open(runStore.files, runFolder(run));
  };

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
    dataChanged: false,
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
      if (chunk) state.dirty.add(chunk.slice(runFolder(run).length + 1));
      return stamped.stamp;
    };

    /** A run commit: run.json, the changed instances' snapshots, their chunks and data. */
    const commit = (run: string, summary: string) => {
      const state = recording(run);
      const next = state.queue.then(async () => {
        if (!options.vcs || !state.record) return;
        state.repo ??= await openRepo(run);
        const stamp = state.lastStamp;
        const live = engine.snapshot(run) ?? [];
        // Snapshots of every instance changed since the last commit (a checkpoint may already
        // have written them: they are written again at the commit's stamp).
        const changed = live.filter((s) => state.changed.has(s.instance));
        state.record.stamp = stamp;
        const written = await writeCheckpoint(
          runStore,
          run,
          state.record,
          changed.map((s) => ({ ...s, stamp }) as SnapshotRecord),
        );
        for (const path of written) state.dirty.add(path);
        state.unsaved.clear();
        const paths = [...state.dirty];
        state.dirty.clear();
        if (!options.keepChunks) {
          for (const instance of state.changed) state.writers.get(instance)?.closeChunk();
        }
        state.changed.clear();
        state.dataChanged = false;
        state.lastCommit = clock.now();
        const id = await state.repo.commit({
          paths,
          message: `${stamp} ${summary}`,
          time: clock.now(),
        });
        const { layout: _layout, ...rest } = state.record;
        const entry: RunIndexEntry = { ...rest, commit: id };
        await runStore.files.write(`${RUN_INDEX}/${run}.json`, [encoder.encode(toJson(entry))]);
        await engine.bus.emit("run.committed", { run, commit: id, stamp });
      });
      state.queue = next.catch(() => {});
      return next;
    };

    /** PROTOTYPE (#687): a working checkpoint of the instances changed since the last one. */
    const checkpoint = (run: string) => {
      const state = recording(run);
      const next = state.queue.then(async () => {
        if (!state.record) return;
        const stamp = state.lastStamp;
        const live = engine.snapshot(run) ?? [];
        const changed = live.filter((s) => state.unsaved.has(s.instance));
        state.unsaved.clear();
        state.record.stamp = stamp;
        await writeCheckpoint(
          runStore,
          run,
          state.record,
          changed.map((s) => ({ ...s, stamp }) as SnapshotRecord),
        );
        // Not committed yet: the next run commit takes them.
        state.dirty.add("run.json");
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
        state.dirty.add(`shared/${path}`);
      } else {
        state.dirty.add(`${instancePath(instance)}/data/${path}`);
      }
      state.dataChanged = true;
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
        // An answer, a show and an action run are worth a commit at the next step; an open request
        // is committed at once: the run now waits for someone, maybe for long.
        rec.dataChanged = true;
        if (change === "opened" && !snapshotMode) {
          await commit(run, `asked ${data.state}/${data.key}`);
        }
      },
    );
    engine.bus.on("agent.call", async ({ run, instance, state, visit, record: call }) => {
      await record(run, { type: "agent", instance, state, visit, ...call });
      const rec = recording(run);
      rec.changed.add(instance);
      rec.dataChanged = true;
    });
    engine.bus.on("outputs.read", async ({ run, instance, ...baseline }) => {
      await record(run, outputsEntry(instance, baseline));
    });
    engine.bus.on("step", async ({ run, ...rest }) => {
      await record(run, { type: "step", ...rest });
      const state = recording(run);
      if (snapshotMode && clock.now() - state.lastCommit < logTimeout) {
        await checkpoint(run);
        return;
      }
      if (state.dataChanged || clock.now() - state.lastCommit >= logTimeout) {
        await commit(run, rest.step === 0 ? "entered" : `step ${rest.step}: ${rest.event}`);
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

  async function restore(run: string, at?: string): Promise<RunState> {
    const repo = await openRepo(run);
    const head = await repo.head();
    if (!head) throw new Error(`run ${run} has no commits`);
    const headRecord = JSON.parse(decoder.decode(await repo.read(head, "run.json"))) as RunRecord;
    checkLayout(run, headRecord);
    if (at === undefined) {
      const latest = await restoreLatest(run, repo, head, headRecord);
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
    const record = JSON.parse(decoder.decode(await repo.read(commit, "run.json"))) as RunRecord;
    checkLayout(run, record);
    // Instances with a snapshot at the commit, and those started after it (only logged yet).
    const committed = new Set(await repo.list(commit, "instances"));
    const logged = new Set<string>();
    const folder = `${runFolder(run)}/instances`;
    if (await runStore.files.exists(folder)) {
      for await (const f of runStore.files.list(folder)) {
        if (f.kind === "directory") logged.add(f.name);
      }
    }
    const instances: SnapshotRecord[] = [];
    let last = record.stamp;
    const overlay = new Map<string, string | null>();
    const shared = { ...record.shared };
    const sharedOverlay = new Map<string, string | null>();
    const writes: WriteEntry[] = [];
    for (const instance of [...new Set([...committed, ...logged])].sort()) {
      let snapshot: SnapshotRecord | undefined;
      if (committed.has(instance)) {
        const bytes = await repo.read(commit, `${instancePath(instance)}/snapshot.json`);
        if (bytes) snapshot = JSON.parse(decoder.decode(bytes)) as SnapshotRecord;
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
      const data = /^instances\/([^/]+)\/data\/(.+)$/.exec(path);
      const key = data ? `${data[1]}/${data[2]}` : undefined;
      const shared = path.startsWith("shared/") ? path.slice("shared/".length) : undefined;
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
        const bytes = await repo.read(from, `${instancePath(instance)}/data/${path}`);
        return bytes ? decoder.decode(bytes) : undefined;
      },
      shared,
      async readShared(path) {
        if (sharedOverlay.has(path)) return sharedOverlay.get(path) ?? undefined;
        const bytes = await repo.read(from, `shared/${path}`);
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
        const bytes = encoder.encode(logged);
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
      },
    };
  }

  /** The instances of a run: those committed at `commit`, and those only logged yet. */
  async function instancesOf(run: string, repo: RunRepository, commit: string) {
    const committed = new Set(await repo.list(commit, "instances"));
    const all = new Set(committed);
    const folder = `${runFolder(run)}/instances`;
    if (await runStore.files.exists(folder)) {
      for await (const f of runStore.files.list(folder)) {
        if (f.kind === "directory") all.add(f.name);
      }
    }
    return { committed, all: [...all].sort() };
  }

  /**
   * PROTOTYPE (#687): the run at its last entry from its working checkpoint, when that is newer
   * than the head commit: each instance's checkpoint snapshot (else the committed one, else its
   * start entry) with the log after it folded in. Its files are the run folder's.
   */
  async function restoreLatest(
    run: string,
    repo: RunRepository,
    head: string,
    headRecord: RunRecord,
  ): Promise<RunState | undefined> {
    const { committed, all } = await instancesOf(run, repo, head);
    const saved: Checkpoint | undefined = await readCheckpoint(runStore, run, all);
    if (!saved || saved.record.stamp <= headRecord.stamp) return undefined;
    const record = saved.record;
    const instances: SnapshotRecord[] = [];
    const writes: WriteEntry[] = [];
    const overlay = new Map<string, string | null>();
    let last = record.stamp;
    for (const instance of all) {
      let snapshot = saved.snapshots.get(instance);
      if (!snapshot && committed.has(instance)) {
        const bytes = await repo.read(head, `${instancePath(instance)}/snapshot.json`);
        if (bytes) snapshot = JSON.parse(decoder.decode(bytes)) as SnapshotRecord;
      }
      for await (const entry of log.entries(run, instance, snapshot?.stamp)) {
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
    const shared = { ...record.shared };
    writes.sort((a, b) => (a.stamp < b.stamp ? -1 : 1));
    for (const entry of writes) {
      if (entry.content === null) delete shared[entry.path];
      else shared[entry.path] = entry.stamp;
    }
    instances.sort((a, b) => compareInstances(a.instance, b.instance));
    record.stamp = last;
    record.shared = shared;
    const root = instances.find((s) => s.instance === "root");
    record.status = root?.status ?? "running";
    if (record.status === "running") delete record.endedAt;
    const folder = runFolder(run);
    const readBytes = async (path: string) => {
      const text = await readText(runStore, `${folder}/${path}`);
      return text === undefined ? undefined : encoder.encode(text);
    };
    return {
      run: record,
      stamp: last,
      commit: head,
      instances,
      read: (instance, path) =>
        readText(runStore, `${folder}/${instancePath(instance)}/data/${path}`),
      shared,
      readShared: (path) => readText(runStore, `${folder}/shared/${path}`),
      readFile: readBytes,
      async openFile(path, range = {}) {
        const bytes = await readBytes(path);
        if (!bytes) return undefined;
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
      const repo = await openRepo(run);
      const head = await repo.head();
      opened = head ? await repo.open(head, path, options.range) : undefined;
      read = async () => (head ? repo.read(head, path) : undefined);
    }
    if (!opened) throw new FileTransferError("not-found", `no file ${uri}`);
    // An LFS file's hash is its oid; a small file is hashed whole.
    const hash = opened.sha256 ?? new Sha256().update((await read()) ?? new Uint8Array()).hex();
    const name = parsed.path.split("/").pop() as string;
    return {
      reference: {
        uri: formatRunUri(parsed),
        name,
        size: opened.size,
        type: mediaTypeOf(name),
        hash,
      },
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

  async function resume(run: string): Promise<RunHandle> {
    if (!attached) throw new Error("this history is not plugged into an engine");
    const state = await restore(run);
    if (state.run.status !== "running") {
      throw new Error(`run ${run} has ended (${state.run.status}): it cannot be resumed`);
    }
    const recording = newRecording(attached.ports.clock, state);
    // PROTOTYPE (#687): what was written after the head commit (checkpoints, log, data) is in the
    // run folder only; the next run commit takes all of it. Unchanged paths cost a hash each.
    const repo = await openRepo(run);
    const head = await repo.head();
    const headStamp = head
      ? (JSON.parse(decoder.decode(await repo.read(head, "run.json"))) as RunRecord).stamp
      : "";
    if (state.stamp > headStamp) {
      const folder = runFolder(run);
      for await (const f of runStore.files.list(folder, { recursive: true } as never)) {
        const path = (f as { path: string }).path.replace(/^\/?/, "/").slice(folder.length + 1);
        if (f.kind !== "file" || path.startsWith(".git/")) continue;
        recording.dirty.add(path);
      }
      for (const s of state.instances) recording.changed.add(s.instance);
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
    });
  }

  async function runs(query: RunQuery = {}): Promise<RunIndexEntry[]> {
    const found: RunIndexEntry[] = [];
    if (!(await runStore.files.exists(RUN_INDEX))) return found;
    for await (const file of runStore.files.list(RUN_INDEX)) {
      if (file.kind !== "file" || !file.name.endsWith(".json")) continue;
      const text = await readText(runStore, `${RUN_INDEX}/${file.name}`);
      if (!text) continue;
      const entry = JSON.parse(text) as RunIndexEntry;
      if (query.status && entry.status !== query.status) continue;
      if (query.pinned && !entry.pinned.includes(query.pinned)) continue;
      const owner = query.owner;
      if (owner && (entry.owner.kind !== owner.kind || entry.owner.id !== owner.id)) continue;
      found.push(entry);
    }
    return found.sort((a, b) => (a.run < b.run ? -1 : a.run > b.run ? 1 : 0));
  }

  return {
    extension,
    writer: (run, instance) => log.writer(run, instance),
    entries: (run, instance, since, readOptions) => log.entries(run, instance, since, readOptions),
    restore,
    resume,
    runs,
    openFile,
  };
}
