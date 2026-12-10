// PROTOTYPE (statewalker-root#687, recorded jobs). The one owner module of the job-record format:
// its types, its codec (versioned), its place in the run repository, and its reader/writer. No other
// code builds a job path or parses a job file.
//
//   /runs/<run>/instances/<instance>/jobs/<key>.json     one record per job key
//
// A record is written twice per attempt: `started` (before the effect, write-ahead) and `done` /
// `failed` (its outcome). A record whose last attempt has no end was interrupted: the host died
// mid-call, and the recovery policy decides what happens (runner.ts).
import { instancePath, type RunFiles, runFolder, Sha256 } from "../core/index.ts";

export const JOB_RECORD_VERSION = 1;

/**
 * What happens to a job found `started` with no outcome (the host died mid-call):
 * - `retry`: start it again (the effect is idempotent, or the executor sends a dedupe key);
 * - `probe`: ask the executor whether the effect happened (a child exists, a GET by idempotency key);
 * - `fail`: it ends `failed` with `interrupted` (never repeated);
 * - `ask`: it waits for a person's decision (`retry` or `fail`), as form data.
 */
export type RecoveryPolicy = "retry" | "probe" | "fail" | "ask";

/** A job's request: data, a function of the state's data only. */
export type JobRequest = {
  kind: string;
  input: Record<string, unknown>;
  /** The effect may run twice with the same result. Default: false. */
  idempotent?: boolean;
  /**
   * The effect dedupes by a key the executor sends (an `Idempotency-Key`, a `callId`): `true`
   * derives it from the run, instance, job key and input digest.
   */
  dedupe?: boolean;
  /** Overrides the policy that `idempotent` / `dedupe` imply. */
  recovery?: RecoveryPolicy;
};

export type JobStatus = "started" | "running" | "done" | "failed" | "interrupted";

export type JobAttempt = { startedAt: number; endedAt?: number; error?: string };

/** One job, as stored (version 1). */
export type JobRecord = {
  version: 1;
  key: string;
  kind: string;
  input: Record<string, unknown>;
  /** `sha256:<hex>` of the canonical input: the job's identity under its key. */
  digest: string;
  recovery: RecoveryPolicy;
  /** Sent by the executor to the remote side; stable across retries. */
  dedupeKey?: string;
  /** The visit that first requested it. */
  by: { state: string; visit: number };
  /**
   * `started`: the effect may be under way; `running`: a long effect acknowledged its start (a
   * child instance exists, its id in `handle`); `done` / `failed`: the outcome is recorded;
   * `interrupted`: found started after a crash, waiting for a decision (policy `ask`).
   */
  status: JobStatus;
  attempts: JobAttempt[];
  /** What the executor recorded once the effect started (a child's instance id). */
  handle?: unknown;
  outcome?: unknown;
  error?: string;
  /** Earlier generations under this key (a different input superseded them): digests only. */
  superseded?: string[];
};

const KEY = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/;

export function checkJobKey(key: string): void {
  if (!KEY.test(key) || key.includes("..")) throw new Error(`"${key}" is not a job key`);
}

/** The policy a request implies when it names none. */
export function recoveryOf(request: JobRequest): RecoveryPolicy {
  if (request.recovery) return request.recovery;
  return request.idempotent || request.dedupe ? "retry" : "fail";
}

/** JSON with sorted keys: the digest does not depend on key order. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

export function digestOf(request: JobRequest): string {
  const text = canonical({ kind: request.kind, input: request.input });
  return `sha256:${new Sha256().update(new TextEncoder().encode(text)).hex()}`;
}

/** Decodes a stored record; throws on an unknown version or a malformed one. */
export function decodeJobRecord(text: string): JobRecord {
  const value = JSON.parse(text) as Partial<JobRecord>;
  if (value?.version !== JOB_RECORD_VERSION) {
    throw new Error(`job record version ${String(value?.version)} is not supported`);
  }
  if (typeof value.key !== "string" || typeof value.kind !== "string" || !value.status) {
    throw new Error("malformed job record");
  }
  return value as JobRecord;
}

export function encodeJobRecord(record: JobRecord): string {
  return `${JSON.stringify(record, null, 2)}\n`;
}

/** Where an instance's jobs live in the run store. */
export const jobsFolder = (run: string, instance: string) =>
  `${runFolder(run)}/${instancePath(instance)}/jobs`;

/** The reader/writer of one instance's job records. */
export type JobStore = {
  readonly run: string;
  readonly instance: string;
  read(key: string): Promise<JobRecord | undefined>;
  write(record: JobRecord): Promise<void>;
  list(): Promise<JobRecord[]>;
  /** Store writes so far (for measurements). */
  readonly writes: number;
};

export function jobStore(files: RunFiles, run: string, instance: string): JobStore {
  const folder = jobsFolder(run, instance);
  const path = (key: string) => {
    checkJobKey(key);
    return `${folder}/${key}.json`;
  };
  const decoder = new TextDecoder();
  const readText = async (p: string) => {
    let text = "";
    for await (const bytes of files.read(p)) text += decoder.decode(bytes, { stream: true });
    return text + decoder.decode();
  };
  let writes = 0;
  return {
    run,
    instance,
    get writes() {
      return writes;
    },
    async read(key) {
      const p = path(key);
      return (await files.exists(p)) ? decodeJobRecord(await readText(p)) : undefined;
    },
    async write(record) {
      writes++;
      await files.write(path(record.key), [new TextEncoder().encode(encodeJobRecord(record))]);
    },
    async list() {
      if (!(await files.exists(folder))) return [];
      const out: JobRecord[] = [];
      for await (const entry of files.list(folder)) {
        if (entry.kind === "file" && entry.name.endsWith(".json")) {
          out.push(decodeJobRecord(await readText(entry.path)));
        }
      }
      return out.sort((a, b) => (a.key < b.key ? -1 : 1));
    },
  };
}

/** A new record for a request (not yet stored). */
export function newJobRecord(
  key: string,
  request: JobRequest,
  by: { state: string; visit: number },
  scope: { run: string; instance: string },
  previous?: JobRecord,
): JobRecord {
  checkJobKey(key);
  const digest = digestOf(request);
  const recovery = recoveryOf(request);
  return {
    version: 1,
    key,
    kind: request.kind,
    input: structuredClone(request.input),
    digest,
    recovery,
    ...(request.dedupe
      ? { dedupeKey: `${scope.run}/${scope.instance}/${key}/${digest.slice(7, 23)}` }
      : {}),
    by,
    status: "started",
    attempts: [],
    ...(previous ? { superseded: [...(previous.superseded ?? []), previous.digest] } : {}),
  };
}
