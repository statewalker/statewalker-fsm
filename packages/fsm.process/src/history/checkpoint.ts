// A run's working checkpoint (statewalker-root#687, decisions 13 and 14), read and written only
// here. At every leaf entry the history appends to the log, then writes the working
// `snapshot.json` of each instance that changed, then `run.json` when it changed beyond its stamp
// (statewalker-fsm#265), in the run folder, uncommitted.
// Their shapes are layout 1's (records.ts, encoded by run-files.ts): only their meaning changes.
// The working copies are the run at its last checkpoint; the committed copies, the run at its
// last run commit. The log stays the truth: a reader folds in the log after each snapshot's stamp,
// and a checkpoint that does not read (a torn write) is ignored.
import {
  blobPath,
  blobsFolder,
  chunkPath,
  chunkStamp,
  dataPath,
  instanceIdPath,
  jobPath,
  jobStore,
  parseRunPath,
  RUN_RECORD,
  type RunFiles,
  type RunStore,
  sharedPath,
  snapshotPath,
} from "../core/index.ts";
import { mapAtOnce } from "./at-once.ts";
import { type HistoryLog, listChunks } from "./log.ts";
import { checkLayout, type RunRecord, type SnapshotRecord } from "./records.ts";
import { readRunRecord, readSnapshot, writeRunRecord, writeSnapshot } from "./run-files.ts";

/** A run's working checkpoint: its record and the snapshots that read. */
export type Checkpoint = { record: RunRecord; snapshots: Map<string, SnapshotRecord> };

/**
 * Writes a checkpoint: the snapshots given (the instances changed since the last one), then
 * `run.json`, last, so a reader never takes a run record newer than its snapshots. Resolves the
 * paths written, relative to the run folder (what the next run commit takes).
 *
 * `written` is the record the run folder holds (the last one written): when `record` differs from
 * it only by its stamp, `run.json` is not written again (statewalker-fsm#265). Rewritten at every
 * leaf entry with its `pinned` closure, it made the write traffic grow as the square of a run's
 * depth. A run.json older than its snapshots reads the same: readers fold in the log after the
 * older of its stamp and each snapshot's (history.ts), and every other field is current.
 */
export async function writeCheckpoint(
  files: RunFiles,
  run: string,
  record: RunRecord,
  snapshots: SnapshotRecord[],
  written?: RunRecord,
): Promise<string[]> {
  const paths: string[] = [];
  for (const snapshot of snapshots) paths.push(...(await writeSnapshot(files, run, snapshot)));
  if (written && sameButStamp(record, written)) return paths;
  await writeRunRecord(files, run, record);
  paths.push(RUN_RECORD);
  return paths;
}

/** A copy of a record to compare the next one with (`writeCheckpoint`'s `written`). */
export const writtenCopy = (record: RunRecord): RunRecord => structuredClone(record);

/** Whether two run records are equal but for their stamps. */
function sameButStamp(a: RunRecord, b: RunRecord): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  keys.delete("stamp");
  for (const key of keys) {
    if (!equal(a[key as keyof RunRecord], b[key as keyof RunRecord])) return false;
  }
  return true;
}

/** Equality of JSON values (what a record holds). */
function equal(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const x = a as Record<string, unknown>;
  const y = b as Record<string, unknown>;
  const keys = Object.keys(x).filter((k) => x[k] !== undefined);
  if (keys.length !== Object.keys(y).filter((k) => y[k] !== undefined).length) return false;
  return keys.every((k) => equal(x[k], y[k]));
}

/** A value read, or undefined when its file is torn (it does not decode). */
async function unlessTorn<T>(read: () => Promise<T | undefined>): Promise<T | undefined> {
  try {
    return await read();
  } catch (error) {
    if (error instanceof SyntaxError) return undefined;
    throw error;
  }
}

/**
 * The working checkpoint of a run, when its `run.json` reads; undefined otherwise (the run is then
 * read from its head commit and the log). Each of `instances` whose snapshot reads is in it.
 */
export async function readCheckpoint(
  files: RunFiles,
  run: string,
  instances: Iterable<string>,
): Promise<Checkpoint | undefined> {
  const record = await unlessTorn(() => readRunRecord(files, run, { retries: 0 }));
  if (!record) return undefined;
  checkLayout(run, record);
  const snapshots = new Map<string, SnapshotRecord>();
  const ids = [...instances];
  const read = await mapAtOnce(ids, (instance) =>
    unlessTorn(() => readSnapshot(files, run, instance)),
  );
  ids.forEach((instance, i) => {
    const snapshot = read[i];
    if (snapshot?.instance === instance) snapshots.set(instance, snapshot);
  });
  return { record, snapshots };
}

/**
 * What a run wrote after the stamp `since` (its head commit's) and no run commit took yet, from
 * the run folder alone: the next run commit's paths (the log chunks that may hold later entries,
 * the files written, the changed instances' snapshots, `run.json`) and the instances with entries
 * after it. A run resumed by another host rebuilds with it what the history kept in memory.
 */
export async function uncommitted(
  store: RunStore,
  log: HistoryLog,
  run: string,
  since: string,
  instances: Iterable<string>,
): Promise<{ paths: Set<string>; changed: Set<string> }> {
  const paths = new Set<string>([RUN_RECORD]);
  const changed = new Set<string>();
  for (const instance of instances) {
    let any = false;
    for await (const entry of log.entries(run, instance, since)) {
      any = true;
      if (entry.type !== "write") continue;
      paths.add(entry.shared ? sharedPath(entry.path) : dataPath(instance, entry.path));
    }
    if (!any) continue;
    changed.add(instance);
    paths.add(snapshotPath(instance));
    // A hashed instance folder's name for its instance (core/layout.ts).
    const idPath = instanceIdPath(instance);
    if (idPath) paths.add(idPath);
    // The blobs its working snapshots named (immutable: those already committed change nothing).
    const blobs = blobsFolder(run, instance);
    if (await store.files.exists(blobs)) {
      for await (const entry of store.files.list(blobs)) {
        const path = blobPath(instance, entry.name.replace(/\.json$/, ""));
        if (entry.kind === "file" && parseRunPath(path)?.kind === "blob") paths.add(path);
      }
    }
    // Job records are written ahead, outside the log: every one of the instance is taken.
    for (const job of await jobStore(store.files, run, instance).list()) {
      paths.add(jobPath(instance, job.key));
    }
    // The chunks after the last one that starts at or before `since`, and that one.
    const names = await listChunks(store, run, instance);
    names.forEach((name, i) => {
      const next = names[i + 1];
      if (next === undefined || (chunkStamp(next) as string) > since) {
        paths.add(chunkPath(instance, name));
      }
    });
  }
  return { paths, changed };
}
