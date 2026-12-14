// The job-record format (statewalker-root#696, decisions 7–12 of #687): its types, its versioned
// codec, the digest that identifies a job under its key, and the reader/writer of one instance's
// records. The one owner of the format: no other code parses or builds a job record, and paths
// come from layout.ts.
//
//   /runs/<run>/instances/<instance>/jobs/<key>.json     one record per job key
//
// A record is written ahead: `started` before the effect begins, then its outcome. A record found
// `started` (or `running`) on load was interrupted; its recovery policy decides (jobs.ts).
import { childOfSegment, childSegmentOf, jobFileName, jobKeyOfFile, jobsFolder } from "./layout.ts";
import type { RunFiles } from "./ports.ts";
import { Sha256 } from "./sha256.ts";

/**
 * Version 2 (statewalker-fsm#243): a record whose handle is a child of its instance (a spawn's)
 * stores only the child's segment, `child` (`"3"`, `"0003"`), and its outcome's `instance` when it is that child;
 * both are rebuilt from the instance whose folder holds the record. Version 1 stored them whole,
 * and is still read.
 */
export const JOB_RECORD_VERSION = 2;

/**
 * What happens to a job found started with no outcome (the host died mid-call):
 * - `retry`: start it again (the effect is idempotent, or deduplicated by its dedupe key);
 * - `probe`: ask the executor whether the effect happened (a child exists);
 * - `fail`: it ends `failed`, never repeated;
 * - `ask`: it is blocked until a person decides (`retry` or `fail`).
 */
export type RecoveryPolicy = "retry" | "probe" | "fail" | "ask";

/** A job's request: data only. */
export type JobRequest = {
  kind: string;
  input: Record<string, unknown>;
  /** The effect may run twice with the same result. Default: false. */
  idempotent?: boolean;
  /** The executor sends a dedupe key (an `Idempotency-Key`), stable across retries. */
  dedupe?: boolean;
  /** Overrides the policy `idempotent` and `dedupe` imply (`retry`; `fail` otherwise). */
  recovery?: RecoveryPolicy;
};

/**
 * `started`: the effect may be under way; `running`: the effect recorded its handle (a child's
 * id) and goes on; `done` / `failed`: its outcome is recorded; `interrupted`: found started after a
 * crash, waiting for a person (policy `ask`); `cancelled`: its visit ended first.
 */
export type JobStatus = "started" | "running" | "done" | "failed" | "interrupted" | "cancelled";

export type JobAttempt = { startedAt: number; endedAt?: number; error?: string };

/** One job, as the engine holds it (stored as version 2, see `encodeJobRecord`). */
export type JobRecord = {
  /** Always stored as `JOB_RECORD_VERSION`; a record built by hand may say 1. */
  version: 1 | 2;
  key: string;
  kind: string;
  input: Record<string, unknown>;
  /** `sha256:<hex>` of the canonical kind and input: the job's identity under its key. */
  digest: string;
  recovery: RecoveryPolicy;
  /** Sent by the executor to the remote side; stable across retries. */
  dedupeKey?: string;
  /** The visit that requested this generation. */
  by: { state: string; visit: number };
  status: JobStatus;
  attempts: JobAttempt[];
  /** What the executor recorded once the effect started (a child's instance id). */
  handle?: unknown;
  outcome?: unknown;
  error?: string;
  /**
   * True once the engine applied the outcome where it goes (an agent call's files and variables,
   * written and recorded in history): applying again after a reload records nothing new.
   */
  applied?: boolean;
  /** The digests of earlier generations under this key (a new input superseded them). */
  superseded?: string[];
};

const KEY = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/;

/** Throws unless `key` is a job key: a plain name, usable as a file name. */
export function checkJobKey(key: string): void {
  if (typeof key !== "string" || !KEY.test(key) || key.includes("..")) {
    throw new Error(`"${key}" is not a job key`);
  }
}

/** The policy a request implies when it names none. */
export function recoveryOf(request: JobRequest): RecoveryPolicy {
  if (request.recovery) return request.recovery;
  return request.idempotent || request.dedupe ? "retry" : "fail";
}

/**
 * JSON with sorted keys: the digest does not depend on key order. Self-contained (generated into a
 * Worker Loader isolate, context-runtime.ts).
 */
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map((v) => canonical(v ?? null)).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

/** A request's identity under its key: the canonical text of its kind and input. */
export function jobIdentity(request: Pick<JobRequest, "kind" | "input">): string {
  return jobIdentityWith(request, canonical);
}

/** The identity, self-contained: the canonical form is given to it. */
export function jobIdentityWith(
  request: Pick<JobRequest, "kind" | "input">,
  canonicalOf: (value: unknown) => string,
): string {
  return canonicalOf({ kind: request.kind, input: request.input });
}

/** A request's digest: the hash of its identity. */
export function jobDigest(request: Pick<JobRequest, "kind" | "input">): string {
  const text = jobIdentity(request);
  return `sha256:${new Sha256().update(new TextEncoder().encode(text)).hex()}`;
}

/**
 * Decodes a stored record of `instance`'s folder; throws on an unknown version or a malformed one.
 * A version 1 record is read as it is; a version 2 record's `child` is rebuilt into its handle.
 */
export function decodeJobRecord(text: string, instance?: string): JobRecord {
  const value = JSON.parse(text) as (Partial<JobRecord> & { child?: unknown }) | null;
  const version = value?.version as number | undefined;
  if (version !== 1 && version !== JOB_RECORD_VERSION) {
    throw new Error(`job record version ${String(value?.version)} is not supported`);
  }
  if (
    !value ||
    typeof value.key !== "string" ||
    typeof value.kind !== "string" ||
    typeof value.digest !== "string" ||
    typeof value.status !== "string" ||
    !Array.isArray(value.attempts)
  ) {
    throw new Error("malformed job record");
  }
  const { child, ...rest } = value;
  const record = { ...rest, version: JOB_RECORD_VERSION } as JobRecord;
  if (child !== undefined) {
    if (instance === undefined) throw new Error("a version 2 job record is read with its instance");
    const handle = childOfSegment(instance, child);
    if (handle === undefined) throw new Error("malformed job record");
    record.handle = handle;
    const outcome = record.outcome as Record<string, unknown> | undefined;
    if (outcome && typeof outcome === "object" && outcome.instance === undefined) {
      record.outcome = { instance: handle, ...outcome };
    }
  }
  return record;
}

/** A record of `instance`'s folder as stored: a child handle by its segment (version 2). */
export function encodeJobRecord(record: JobRecord, instance?: string): string {
  const child = instance === undefined ? undefined : childSegmentOf(instance, record.handle);
  if (child === undefined) {
    return `${JSON.stringify({ ...record, version: JOB_RECORD_VERSION }, null, 2)}\n`;
  }
  const { handle, outcome, ...rest } = record;
  let stored: unknown = outcome;
  if (
    outcome &&
    typeof outcome === "object" &&
    (outcome as { instance?: unknown }).instance === handle
  ) {
    const { instance: _instance, ...others } = outcome as Record<string, unknown>;
    stored = others;
  }
  return `${JSON.stringify({ ...rest, version: JOB_RECORD_VERSION, child, ...(outcome !== undefined ? { outcome: stored } : {}) }, null, 2)}\n`;
}

/** A new record for a request, not stored yet. */
export function newJobRecord(
  key: string,
  request: JobRequest,
  by: { state: string; visit: number },
  scope: { run: string; instance: string },
  previous?: JobRecord,
): JobRecord {
  checkJobKey(key);
  const digest = jobDigest(request);
  return {
    version: JOB_RECORD_VERSION,
    key,
    kind: request.kind,
    input: structuredClone(request.input),
    digest,
    recovery: recoveryOf(request),
    ...(request.dedupe
      ? { dedupeKey: `${scope.run}/${scope.instance}/${key}/${digest.slice(7, 23)}` }
      : {}),
    by: { ...by },
    status: "started",
    attempts: [],
    ...(previous && previous.digest !== digest
      ? { superseded: [...(previous.superseded ?? []), previous.digest] }
      : previous?.superseded
        ? { superseded: [...previous.superseded] }
        : {}),
  };
}

/** The reader and writer of one instance's job records. */
export type JobStore = {
  readonly run: string;
  readonly instance: string;
  read(key: string): Promise<JobRecord | undefined>;
  write(record: JobRecord): Promise<void>;
  /** Every record, by key order. */
  list(): Promise<JobRecord[]>;
  /** Removes a record (an alternative that drops a job); true when there was one. */
  remove(key: string): Promise<boolean>;
};

export function jobStore(files: RunFiles, run: string, instance: string): JobStore {
  const folder = jobsFolder(run, instance);
  const path = (key: string) => {
    checkJobKey(key);
    return `${folder}/${jobFileName(key)}`;
  };
  const readText = async (p: string) => {
    const decoder = new TextDecoder();
    let text = "";
    for await (const bytes of files.read(p)) text += decoder.decode(bytes, { stream: true });
    return text + decoder.decode();
  };
  return {
    run,
    instance,
    async read(key) {
      const p = path(key);
      return (await files.exists(p)) ? decodeJobRecord(await readText(p), instance) : undefined;
    },
    async write(record) {
      await files.write(path(record.key), [
        new TextEncoder().encode(encodeJobRecord(record, instance)),
      ]);
    },
    async list() {
      if (!(await files.exists(folder))) return [];
      const out: JobRecord[] = [];
      for await (const entry of files.list(folder)) {
        if (entry.kind !== "file" || !jobKeyOfFile(entry.name)) continue;
        out.push(decodeJobRecord(await readText(`${folder}/${entry.name}`), instance));
      }
      return out.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
    },
    remove: (key) => files.remove(path(key)),
  };
}

/**
 * How an alternative (Restart from here, statewalker-root#662) takes a job of its original, per job
 * kind: `live` (the default) runs a job again unless its outcome was recorded before the branch
 * point; `recorded` copies an outcome recorded after it too.
 */
export type BranchMode = "recorded" | "live";

/**
 * How an alternative takes its original's jobs: a {@link BranchMode} per job kind, `live` for a
 * kind it does not name. The one definition `restartFrom` takes, in the history and the engine API.
 */
export type JobBranchPolicy = Record<string, BranchMode>;

const BRANCH_MODES: readonly string[] = ["recorded", "live"] satisfies BranchMode[];

/** `value` as a {@link JobBranchPolicy}; a RangeError when it is not one (it may come off a wire). */
export function jobBranchPolicy(value: unknown): JobBranchPolicy {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new RangeError(
      `${JSON.stringify(value)} is not a job policy: an object of modes by kind`,
    );
  }
  const policy: JobBranchPolicy = {};
  for (const [kind, mode] of Object.entries(value)) {
    if (typeof mode !== "string" || !BRANCH_MODES.includes(mode)) {
      throw new RangeError(
        `the job policy of ${JSON.stringify(kind)} is ${JSON.stringify(mode)}, not one of ${BRANCH_MODES.join(", ")}`,
      );
    }
    policy[kind] = mode as BranchMode;
  }
  return policy;
}

/** Where an original's job stands at an alternative's branch point. */
export type BranchPoint = {
  /** Its visit had started by the point. */
  requested: boolean;
  /** Its outcome was in the history by the point (its visit ended, its agent call was recorded). */
  ended: boolean;
};

/**
 * Where an original's job stood at a branch point at time `at`, from its visit at the point:
 * `count` visits of its state by then, `active` when its visit is the one active at the point,
 * `called` when the history holds its outcome by then (an agent call's entry). A job of a visit
 * still active at the point ended by then when its outcome was recorded before `at`.
 */
export function branchPointOf(
  record: JobRecord,
  at: { time: number; count: number; active: boolean; called?: boolean },
): BranchPoint {
  const { visit } = record.by;
  const last = record.attempts[record.attempts.length - 1];
  const settled = record.status === "done" || record.status === "failed";
  const ended =
    at.count > visit ||
    (at.count === visit && !at.active) ||
    at.called === true ||
    (settled && last?.endedAt !== undefined && last.endedAt < at.time);
  return { requested: at.count >= visit, ended };
}

/**
 * The record an alternative keeps of an original's job (decision 12 of statewalker-root#687), or
 * undefined when it drops it. A kind taken `recorded` keeps every outcome, also of jobs requested
 * after the point: the alternative's visits get them back (a different input still supersedes
 * one, and runs). Otherwise (`live`): one that ended by the point is kept, never repeated; one
 * requested after it, or still under way at it, is dropped and runs again.
 */
export function branchJobRecord(
  record: JobRecord,
  point: BranchPoint,
  mode: BranchMode = "live",
): JobRecord | undefined {
  if (mode === "recorded" && record.status === "done") return structuredClone(record);
  if (!point.requested) return undefined;
  if (point.ended) return structuredClone(record);
  return undefined;
}

/** A record whose effect is under way (a spawn's child running at the point): no outcome yet. */
export function runningJobRecord(record: JobRecord): JobRecord {
  const { outcome: _outcome, error: _error, applied: _applied, ...rest } = structuredClone(record);
  const attempts = rest.attempts.map((a) => ({ startedAt: a.startedAt }));
  return { ...rest, attempts, status: "running" };
}
