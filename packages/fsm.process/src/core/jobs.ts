// An instance's recorded jobs (statewalker-root#696, decisions 7–9 of #687): the table process code
// reads (`job`, `get`: synchronous, never awaiting an effect) and the runner that starts each job
// once, records its outcome, and reports the change (the engine evaluates the triggers then).
//
// - `job(key, request)` is idempotent: the same key and input give back the same job, started
//   once. A different input under the same key supersedes it: the new generation starts once,
//   the old one is aborted and its late outcome dropped.
// - Write-ahead: the `started` record is stored before the effect begins. A record found started
//   on load was interrupted, and its recovery policy decides (job-records.ts).
// - An executor returns the outcome, or DEFERRED: the outcome comes later through `complete` (a
//   child's end, a runner elsewhere posting it back).
// - The end of the visit that requested a job cancels it while it is pending: its executor is
//   aborted and a late outcome is dropped. A later visit requesting it again starts it again.
import {
  type JobRecord,
  type JobRequest,
  type JobStore,
  jobDigest,
  jobIdentity,
  jobStore,
  newJobRecord,
} from "./job-records.ts";
import type { RunFiles } from "./ports.ts";

/** What process code sees of a job. */
export type JobView = {
  /** `blocked`: interrupted, waiting for a person's decision (policy `ask`). */
  status: "pending" | "done" | "failed" | "blocked" | "cancelled";
  outcome?: unknown;
  error?: string;
};

/** An executor's result when the outcome arrives later, through {@link Jobs.complete}. */
export const DEFERRED: unique symbol = Symbol("deferred");

export type JobExecutorContext = {
  /** The run and the instance the job belongs to. */
  run: string;
  instance: string;
  /** Aborted when the job is cancelled or superseded, or its table is dropped. */
  signal: AbortSignal;
  /**
   * Records what the effect created before it goes on (a child's id): the record turns `running`
   * with it, durably, before this resolves. A retry finds it in `record.handle`.
   */
  started(handle: unknown): Promise<void>;
};

export type ProbeResult =
  | { happened: false }
  | { happened: true; outcome: unknown }
  | { happened: true; pending: true };

/** Runs the jobs of one kind: the host's port. */
export type JobExecutor = {
  /**
   * Its `run` only hands the job over (it creates a child, enqueues the job elsewhere) and
   * resolves DEFERRED soon: until then the job counts as starting, and the instance is not
   * waiting. Otherwise a job is starting only until its `started` record is stored, and an
   * effect running in-host is something the instance waits for, like a person.
   */
  handsOver?: boolean;
  run(record: JobRecord, ctx: JobExecutorContext): Promise<unknown | typeof DEFERRED>;
  /**
   * Called when a started job stops before its `run` was called (cancelled or superseded during
   * its write-ahead): what the executor set aside for it can go.
   */
  dropped?(record: JobRecord): void;
  /** Whether an interrupted job's effect happened (policy `probe`, and `running` records). */
  probe?(record: JobRecord): Promise<ProbeResult>;
};

export type JobsOptions = {
  files: RunFiles;
  run: string;
  instance: string;
  executors: Record<string, JobExecutor>;
  now(): number;
  /** Called after a job's record changed what its view shows (an outcome, a cancel). */
  onChange?(key: string): void;
  /** Called (awaited) after each write of a record. */
  onRecord?(record: JobRecord): Promise<void> | void;
};

/** What process code sees of a record. Self-contained (generated, context-runtime.ts). */
export function jobView(r: Pick<JobRecord, "status" | "outcome" | "error">): JobView {
  switch (r.status) {
    case "done":
      return { status: "done", outcome: r.outcome };
    case "failed":
      return { status: "failed", ...(r.error ? { error: r.error } : {}) };
    case "interrupted":
      return { status: "blocked", ...(r.error ? { error: r.error } : {}) };
    case "cancelled":
      return { status: "cancelled" };
    default:
      return { status: "pending" };
  }
}

const view = jobView;

/**
 * What `job` answers without starting anything, self-contained (generated, context-runtime.ts):
 * the recorded view when the key holds the same request (`same`: equal identities) and it was not
 * cancelled; undefined when the request starts a job (pending once started).
 */
export function recordedJobView(recorded: JobView | undefined, same: boolean): JobView | undefined {
  return recorded && same && recorded.status !== "cancelled" ? recorded : undefined;
}

const ended = (r: JobRecord) =>
  r.status === "done" || r.status === "failed" || r.status === "cancelled";

const message = (error: unknown) => String((error as Error)?.message ?? error);

export class Jobs {
  private readonly records = new Map<string, JobRecord>();
  /**
   * The keys of the jobs by kind and recorded handle (statewalker-fsm#272): a child finds its
   * spawn job without walking every job of its parent. An entry may outlive its handle (the job
   * started again, or was superseded); a lookup checks it against the record.
   */
  private readonly handleIndex = new Map<string, Map<unknown, string>>();
  private readonly inFlight = new Map<string, Promise<void>>();
  private readonly controllers = new Map<JobRecord, AbortController>();
  private readonly store: JobStore;
  /** The writes of records, one after another. */
  private writing: Promise<void> = Promise.resolve();
  private abandoned = false;
  /** Who waits for each job to end (`whenEnded`). */
  private readonly waiters = new Map<string, Array<(view: JobView | undefined) => void>>();
  /** Jobs being started (see {@link JobExecutor.handsOver}) or whose end is being stored. */
  private startingCount = 0;

  private constructor(private readonly options: JobsOptions) {
    this.store = jobStore(options.files, options.run, options.instance);
  }

  /**
   * Loads an instance's jobs and recovers the interrupted ones by their policy. Every record is
   * read here: `job` and `get` are synchronous after it.
   */
  static async load(options: JobsOptions): Promise<Jobs> {
    const jobs = new Jobs(options);
    for (const r of await jobs.store.list()) {
      jobs.records.set(r.key, r);
      jobs.indexHandle(r);
    }
    for (const r of [...jobs.records.values()]) {
      if (r.status === "started") await jobs.recover(r);
      // A deferred outcome may have come while no host was loaded: look again.
      else if (r.status === "running") await jobs.reprobe(r);
    }
    return jobs;
  }

  /** Requests a job: started once per key and input; never awaits its effect. */
  job(key: string, request: JobRequest, by: { state: string; visit: number }): JobView {
    const current = this.records.get(key);
    const digest = jobDigest(request);
    const kept = recordedJobView(current && view(current), current?.digest === digest);
    if (kept) return kept;
    if (current && current.digest === digest) {
      // Cancelled with its visit: a later request starts it again, afresh (a spawn gets a new
      // child, not the cancelled one).
      current.by = { ...by };
      delete current.error;
      delete current.outcome;
      delete current.handle;
      this.launch(current);
      return view(current);
    }
    if (current) this.abort(current, "superseded");
    const record = newJobRecord(key, request, by, this.options, current);
    this.records.set(key, record);
    this.indexHandle(record);
    this.launch(record);
    return view(record);
  }

  /** Resolves with the job's view once it is no longer pending (done, failed, blocked, cancelled). */
  whenEnded(key: string): Promise<JobView | undefined> {
    const current = this.get(key);
    if (!current || current.status !== "pending") return Promise.resolve(current);
    return new Promise((resolve) => {
      const waiters = this.waiters.get(key) ?? [];
      waiters.push(resolve);
      this.waiters.set(key, waiters);
    });
  }

  /** Records that the job's outcome was applied (see JobRecord.applied). */
  async markApplied(key: string): Promise<void> {
    const r = this.records.get(key);
    if (!r || r.applied) return;
    r.applied = true;
    await this.write(r);
  }

  /** Wakes the waiters of a job whose view changed. */
  private changed(key: string) {
    const view = this.get(key);
    if (view && view.status !== "pending") {
      const waiters = this.waiters.get(key);
      this.waiters.delete(key);
      for (const w of waiters ?? []) w(view);
    }
    this.options.onChange?.(key);
  }

  /** Whether `key` holds a job of this request (not cancelled): asking for it starts nothing. */
  has(key: string, request: Pick<JobRequest, "kind" | "input">): boolean {
    const r = this.records.get(key);
    return !!r && r.status !== "cancelled" && r.digest === jobDigest(request);
  }

  get(key: string): JobView | undefined {
    const r = this.records.get(key);
    return r ? view(r) : undefined;
  }

  /**
   * The recorded jobs by key, with each one's identity and view: what a handler context running
   * elsewhere (worker-loader.ts) answers `job` and `spawn` from.
   */
  recorded(): Record<string, { identity: string; view: JobView }> {
    const out: Record<string, { identity: string; view: JobView }> = {};
    for (const r of this.records.values()) {
      out[r.key] = { identity: jobIdentity(r), view: structuredClone(view(r)) };
    }
    return out;
  }

  /** The keys of the jobs. */
  keys(): string[] {
    return [...this.records.keys()].sort();
  }

  /** The key and generation of the job of `kind` whose recorded handle is `handle`. */
  byHandle(kind: string, handle: unknown): { key: string; digest: string } | undefined {
    const key = this.handleIndex.get(kind)?.get(handle);
    const r = key === undefined ? undefined : this.records.get(key);
    return r && r.kind === kind && r.handle === handle
      ? { key: r.key, digest: r.digest }
      : undefined;
  }

  /** Indexes the record's handle, if it has one (`byHandle`). */
  private indexHandle(r: JobRecord) {
    if (r.handle === undefined) return;
    let handles = this.handleIndex.get(r.kind);
    if (!handles) {
      handles = new Map();
      this.handleIndex.set(r.kind, handles);
    }
    handles.set(r.handle, r.key);
  }

  /** A copy of the stored record (for views, executors and tests). */
  record(key: string): JobRecord | undefined {
    const r = this.records.get(key);
    return r ? structuredClone(r) : undefined;
  }

  /** Copies of every record. */
  list(): JobRecord[] {
    return this.keys().map((k) => structuredClone(this.records.get(k) as JobRecord));
  }

  /**
   * Delivers a deferred outcome (or a failure). Dropped when the job's generation was superseded
   * (`digest` differs), it was cancelled, or its outcome is already recorded: deliveries are
   * idempotent. True when it was recorded.
   */
  async complete(
    key: string,
    digest: string,
    result: { outcome: unknown } | { error: string },
  ): Promise<boolean> {
    const r = this.records.get(key);
    if (!r || r.digest !== digest || ended(r) || this.abandoned) return false;
    const attempt = r.attempts[r.attempts.length - 1];
    if (attempt) attempt.endedAt = this.options.now();
    if ("error" in result) {
      r.status = "failed";
      r.error = result.error;
      if (attempt) attempt.error = result.error;
    } else {
      r.status = "done";
      r.outcome = structuredClone(result.outcome);
    }
    this.controllers.delete(r);
    await this.storeEnd(r);
    return true;
  }

  /** A person's decision on an interrupted job (policy `ask`). */
  async decide(key: string, decision: "retry" | "fail"): Promise<void> {
    const r = this.records.get(key);
    if (r?.status !== "interrupted") return;
    if (decision === "retry") {
      delete r.error;
      this.launch(r);
      return;
    }
    r.status = "failed";
    await this.storeEnd(r);
  }

  /**
   * Stores a job's end, then tells the instance. Until it is told the job counts as work under
   * way (`starting`): an instance unloaded in between would go on twice, once as this object and
   * once loaded anew (statewalker-fsm#535).
   */
  private async storeEnd(r: JobRecord): Promise<void> {
    this.startingCount++;
    try {
      await this.write(r);
    } finally {
      // Told even when its record cannot be stored (statewalker-fsm#216): a store error must not
      // leave the instance waiting for an outcome it already has. A reload recovers the job by
      // its policy from what was stored.
      try {
        this.changed(r.key);
      } finally {
        this.startingCount--;
      }
    }
  }

  /** Cancels the pending jobs a visit requested: their executors are aborted. */
  async cancelVisit(state: string, visit: number): Promise<void> {
    for (const r of this.records.values()) {
      if (r.by.state !== state || r.by.visit !== visit || ended(r)) continue;
      this.abort(r, "cancelled");
      const attempt = r.attempts[r.attempts.length - 1];
      if (attempt && attempt.endedAt === undefined) {
        attempt.endedAt = this.options.now();
        attempt.error = "cancelled";
      }
      r.status = "cancelled";
      await this.write(r);
      this.changed(r.key);
    }
  }

  /**
   * The number of jobs being started, or whose end is being stored: the instance is not resting
   * while any is.
   */
  get starting(): number {
    return this.startingCount;
  }

  /**
   * The number of effects this table started that are still being started or awaited in-host (an
   * agent call at work); a handed-over one counts only until it is handed over.
   */
  get inFlightCount(): number {
    return this.inFlight.size;
  }

  /** Resolves when no effect this table started is still being started or awaited in-host. */
  async idle(): Promise<void> {
    while (this.inFlight.size) await Promise.all([...this.inFlight.values()]);
    await this.writing;
  }

  /** Drops the table: in-host effects are aborted, nothing more is recorded (a crash, a stop). */
  abandon(): void {
    this.abandoned = true;
    for (const [r] of this.controllers) this.abort(r, "abandoned");
  }

  private abort(r: JobRecord, why: string) {
    const controller = this.controllers.get(r);
    this.controllers.delete(r);
    controller?.abort(new Error(why));
  }

  /**
   * Stores a copy of the record. Writes run one after another, in the order they were asked
   * for, so effects begin in the order the jobs were requested.
   */
  private write(r: JobRecord): Promise<void> {
    if (this.abandoned) return Promise.resolve();
    const copy = structuredClone(r);
    const next = this.writing.then(async () => {
      if (this.abandoned) return;
      await this.store.write(copy);
      await this.options.onRecord?.(copy);
    });
    this.writing = next.catch(() => {});
    return next;
  }

  private launch(record: JobRecord) {
    const key = record.key;
    this.startingCount++;
    let counted = true;
    const done = () => {
      if (counted) this.startingCount--;
      counted = false;
    };
    const run = this.start(record, done)
      .finally(done)
      .catch(() => {})
      .finally(() => {
        if (this.inFlight.get(key) === run) this.inFlight.delete(key);
      });
    this.inFlight.set(key, run);
  }

  private async start(r: JobRecord, startedUp: () => void): Promise<void> {
    if (this.abandoned) return;
    const executor = this.options.executors[r.kind];
    const controller = new AbortController();
    this.controllers.set(r, controller);
    const signal = controller.signal;
    r.status = r.handle === undefined ? "started" : "running";
    r.attempts.push({ startedAt: this.options.now() });
    if (!executor) {
      await this.complete(r.key, r.digest, { error: `no executor for job kind "${r.kind}"` });
      return;
    }
    // Write-ahead: the record says `started` before the effect can happen. A job whose record
    // cannot be stored never starts: it fails with the store's error (statewalker-fsm#216).
    try {
      await this.write(r);
    } catch (error) {
      startedUp();
      // Its executor never runs: what it set aside for the job (a spawn's reservation) goes.
      executor.dropped?.(structuredClone(r));
      if (signal.aborted || this.abandoned) return;
      await this.complete(r.key, r.digest, { error: message(error) });
      return;
    }
    if (!executor.handsOver) startedUp();
    if (signal.aborted || this.abandoned) {
      executor.dropped?.(structuredClone(r));
      return;
    }
    let result: unknown;
    try {
      result = await executor.run(structuredClone(r), {
        run: this.options.run,
        instance: this.options.instance,
        signal,
        started: async (handle) => {
          if (signal.aborted || this.abandoned) throw new Error("the job was stopped");
          if (ended(r)) return; // its outcome came first (a fast runner): it stays recorded
          r.handle = structuredClone(handle);
          this.indexHandle(r);
          r.status = "running";
          await this.write(r);
        },
      });
    } catch (error) {
      if (signal.aborted || this.abandoned) return; // nothing recorded: stopped first
      await this.complete(r.key, r.digest, { error: message(error) });
      return;
    }
    if (signal.aborted || this.abandoned || result === DEFERRED) return;
    await this.complete(r.key, r.digest, { outcome: result });
  }

  /** A `running` record on load: whether its effect ended while no host was loaded. */
  private async reprobe(r: JobRecord) {
    const probe = await this.options.executors[r.kind]?.probe?.(structuredClone(r));
    if (!probe) return;
    // Its handle was recorded, but the effect never happened: start it again (same handle).
    if (!probe.happened) this.launch(r);
    else if ("outcome" in probe) await this.complete(r.key, r.digest, { outcome: probe.outcome });
  }

  private async recover(r: JobRecord) {
    const last = r.attempts[r.attempts.length - 1];
    if (last) {
      last.endedAt = this.options.now();
      last.error = "interrupted";
    }
    const interrupted = `interrupted: the host stopped during attempt ${r.attempts.length}`;
    switch (r.recovery) {
      case "retry":
        this.launch(r);
        return;
      case "probe": {
        const probe = await this.options.executors[r.kind]?.probe?.(structuredClone(r));
        if (!probe?.happened) {
          this.launch(r);
          return;
        }
        if ("pending" in probe) {
          r.status = "running";
          await this.write(r);
          return;
        }
        r.status = "done";
        r.outcome = probe.outcome;
        await this.write(r);
        return;
      }
      case "ask":
        r.status = "interrupted";
        r.error = interrupted;
        await this.write(r);
        return;
      default:
        r.status = "failed";
        r.error = interrupted;
        await this.write(r);
    }
  }
}
