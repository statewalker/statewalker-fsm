// PROTOTYPE (statewalker-root#687, recorded jobs). An instance's jobs: the table process code reads
// (`job`, `get`, never awaiting an effect) and the engine-run runner that starts each job once,
// records its outcome, and tells the engine to re-evaluate the observing trigger.
//
// Rules:
// - `job(key, request)` is idempotent: the same key and the same input give back the same job,
//   started once. A different input under the same key supersedes it (a new generation, started
//   once in its turn); the outcome of a superseded generation is dropped.
// - The `started` record is written before the effect starts (write-ahead). A record found
//   `started` on load was interrupted: its recovery policy decides (records.ts).
// - An executor returns the outcome (in-host), or `DEFERRED`: the outcome arrives later through
//   `complete` (a child's end, a queue worker, a callback into a Durable Object).
import {
  digestOf,
  type JobRecord,
  type JobRequest,
  type JobStore,
  newJobRecord,
} from "./records.ts";

/** What process code sees of a job. */
export type JobView = {
  /** `blocked`: interrupted, waiting for a person's decision (policy `ask`). */
  status: "pending" | "done" | "failed" | "blocked";
  outcome?: unknown;
  error?: string;
};

/** The outcome arrives later, through `Jobs.complete`. */
export const DEFERRED: unique symbol = Symbol("deferred");

export type JobExecutorContext = {
  signal: AbortSignal;
  /** Records what the effect created before it goes on (a child's id): the record turns `running`. */
  started(handle: unknown): Promise<void>;
  /** The job's owner: for executors that deliver their outcome later. */
  readonly jobs: Jobs;
};

export type ProbeResult =
  | { happened: false }
  | { happened: true; outcome: unknown }
  | { happened: true; pending: true };

export type JobExecutor = {
  /**
   * The executor only hands the job over (to a queue, a runner elsewhere) with a dedupe key, and
   * the outcome comes back through `complete`: a `started` record is handed over again on reload,
   * whatever the job's policy (the policy applies where the effect runs).
   */
  handoff?: boolean;
  run(record: JobRecord, ctx: JobExecutorContext): Promise<unknown | typeof DEFERRED>;
  /** Whether an interrupted job's effect happened (policy `probe`). */
  probe?(record: JobRecord): Promise<ProbeResult>;
};

export type JobsOptions = {
  store: JobStore;
  executors: Record<string, JobExecutor>;
  now(): number;
  /** Called after a job's record changed (an outcome, a decision): re-evaluate the triggers. */
  onChange?(key: string): void;
};

const view = (r: JobRecord): JobView => {
  if (r.status === "done") return { status: "done", outcome: r.outcome };
  if (r.status === "failed") return { status: "failed", ...(r.error ? { error: r.error } : {}) };
  if (r.status === "interrupted") return { status: "blocked", error: r.error };
  return { status: "pending" };
};

export class Jobs {
  private readonly records = new Map<string, JobRecord>();
  private readonly inFlight = new Map<string, Promise<void>>();
  private readonly controller = new AbortController();
  /** Effects started by this table (for measurements). */
  effects = 0;

  private constructor(private readonly options: JobsOptions) {}

  /** Store writes of this table (for measurements). */
  get writes(): number {
    return this.options.store.writes;
  }

  get scope(): { run: string; instance: string } {
    return { run: this.options.store.run, instance: this.options.store.instance };
  }

  /**
   * Loads an instance's jobs and recovers the interrupted ones by their policy. Every record is
   * read here: `job` and `get` are synchronous after it.
   */
  static async load(options: JobsOptions): Promise<Jobs> {
    const jobs = new Jobs(options);
    for (const r of await options.store.list()) jobs.records.set(r.key, r);
    for (const r of [...jobs.records.values()]) {
      if (r.status === "started") await jobs.recover(r);
      // A deferred outcome may have happened while no host was loaded: look again.
      else if (r.status === "running") await jobs.reprobe(r);
    }
    return jobs;
  }

  /** Requests a job: started once per key and input; never awaits its effect. */
  job(key: string, request: JobRequest, by: { state: string; visit: number }): JobView {
    const current = this.records.get(key);
    if (current && current.digest === digestOf(request)) return view(current);
    const scope = { run: this.options.store.run, instance: this.options.store.instance };
    const record = newJobRecord(key, request, by, scope, current);
    this.records.set(key, record);
    this.launch(record);
    return view(record);
  }

  get(key: string): JobView | undefined {
    const r = this.records.get(key);
    return r ? view(r) : undefined;
  }

  /** The stored record (read-only; for views and tests). */
  record(key: string): JobRecord | undefined {
    const r = this.records.get(key);
    return r ? structuredClone(r) : undefined;
  }

  /**
   * Delivers a deferred outcome (or a failure). Dropped when the job's generation was superseded
   * (`digest` differs) or its outcome is already recorded: deliveries are idempotent.
   */
  async complete(
    key: string,
    digest: string,
    result: { outcome: unknown } | { error: string },
  ): Promise<boolean> {
    const r = this.records.get(key);
    if (!r || r.digest !== digest || r.status === "done" || r.status === "failed") return false;
    const attempt = r.attempts[r.attempts.length - 1];
    if (attempt) attempt.endedAt = this.options.now();
    if ("error" in result) {
      r.status = "failed";
      r.error = result.error;
      if (attempt) attempt.error = result.error;
    } else {
      r.status = "done";
      r.outcome = result.outcome;
    }
    await this.options.store.write(r);
    this.options.onChange?.(key);
    return true;
  }

  /** A person's decision on an interrupted job (policy `ask`): a data update. */
  async decide(key: string, decision: "retry" | "fail"): Promise<void> {
    const r = this.records.get(key);
    if (!r || r.status !== "interrupted") return;
    if (decision === "retry") this.launch(r);
    else {
      r.status = "failed";
      await this.options.store.write(r);
      this.options.onChange?.(key);
    }
  }

  /** Resolves when no effect this table started is still being started or awaited in-host. */
  async idle(): Promise<void> {
    while (this.inFlight.size) await Promise.all([...this.inFlight.values()]);
  }

  /** Stops the table: in-host effects are aborted, their outcomes not recorded (a crash, a stop). */
  abandon(): void {
    this.controller.abort(new Error("abandoned"));
  }

  private launch(record: JobRecord) {
    const key = record.key;
    const run = this.start(record).finally(() => {
      if (this.inFlight.get(key) === run) this.inFlight.delete(key);
    });
    this.inFlight.set(key, run);
  }

  private async start(r: JobRecord): Promise<void> {
    const executor = this.options.executors[r.kind];
    r.status = "started";
    r.attempts.push({ startedAt: this.options.now() });
    if (!executor) {
      await this.complete(r.key, r.digest, { error: `no executor for job kind "${r.kind}"` });
      return;
    }
    // Write-ahead: the record says `started` before the effect can happen.
    await this.options.store.write(r);
    if (this.controller.signal.aborted || this.records.get(r.key) !== r) return;
    const signal = this.controller.signal;
    let result: unknown;
    try {
      this.effects++;
      result = await executor.run(structuredClone(r), {
        signal,
        jobs: this,
        started: async (handle) => {
          if (signal.aborted || this.records.get(r.key) !== r) return;
          r.handle = handle;
          r.status = "running";
          await this.options.store.write(r);
        },
      });
    } catch (error) {
      if (signal.aborted) return; // a crash: nothing recorded, the record stays `started`
      await this.complete(r.key, r.digest, { error: String((error as Error)?.message ?? error) });
      return;
    }
    if (signal.aborted || result === DEFERRED) return;
    await this.complete(r.key, r.digest, { outcome: result });
  }

  private async reprobe(r: JobRecord) {
    const probe = await this.options.executors[r.kind]?.probe?.(structuredClone(r));
    if (!probe) return;
    // Its handle was recorded, but the effect never happened: start it again (same handle).
    if (!probe.happened) this.launch(r);
    else if ("outcome" in probe) await this.complete(r.key, r.digest, { outcome: probe.outcome });
  }

  private async recover(r: JobRecord) {
    const last = r.attempts[r.attempts.length - 1];
    const interrupted = `interrupted: the host stopped during attempt ${r.attempts.length}`;
    if (last) {
      last.endedAt = this.options.now();
      last.error = "interrupted";
    }
    if (this.options.executors[r.kind]?.handoff) {
      this.launch(r);
      return;
    }
    switch (r.recovery) {
      case "retry":
        this.launch(r);
        return;
      case "probe": {
        const probe = await this.options.executors[r.kind]?.probe?.(structuredClone(r));
        if (!probe || !probe.happened) return this.launch(r);
        if ("pending" in probe) {
          r.status = "running";
          await this.options.store.write(r);
          return;
        }
        r.status = "done";
        r.outcome = probe.outcome;
        await this.options.store.write(r);
        return;
      }
      case "fail":
        r.status = "failed";
        r.error = interrupted;
        await this.options.store.write(r);
        return;
      case "ask":
        r.status = "interrupted";
        r.error = interrupted;
        await this.options.store.write(r);
        return;
    }
  }
}
