// PROTOTYPE (statewalker-root#687, aspect 4): the owner module of a run's working checkpoint.
//
// A checkpoint is the run as its last leaf entry left it: `run.json` and each instance's
// `snapshot.json`, written in the run folder (the working copy of the run repository) at every leaf
// entry, outside git. Their shapes are layout 1's (records.ts): only their meaning changes. The
// committed copies are the run at its last run commit; the working copies are the run at its last
// checkpoint, never older. The log stays the ground truth: a checkpoint older than the log's tail
// is brought forward by folding the tail, and an unreadable one is ignored (commit plus log).
//
// Every read and write of the working `run.json` / `snapshot.json` goes through this module.
import { instancePath, type RunStore, runFolder } from "../core/index.ts";
import { checkLayout, type RunRecord, type SnapshotRecord } from "./records.ts";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export const RUN_RECORD = "run.json";
export const snapshotPath = (instance: string) => `${instancePath(instance)}/snapshot.json`;

/** The codec of both records: pretty JSON with a final newline (what layout 1 commits). */
export const encodeRecord = (value: RunRecord | SnapshotRecord): Uint8Array =>
  encoder.encode(`${JSON.stringify(value, null, 2)}\n`);

function decode<T>(bytes: string | undefined): T | undefined {
  if (bytes === undefined) return undefined;
  try {
    return JSON.parse(bytes) as T;
  } catch {
    return undefined; // a torn write: the checkpoint is ignored, commit plus log is used
  }
}

async function readText(store: RunStore, path: string): Promise<string | undefined> {
  if (!(await store.files.exists(path))) return undefined;
  let text = "";
  for await (const bytes of store.files.read(path)) text += decoder.decode(bytes, { stream: true });
  return text + decoder.decode();
}

export type Checkpoint = { record: RunRecord; snapshots: Map<string, SnapshotRecord> };

/**
 * Writes a checkpoint: the snapshots of the instances that changed since the last one, then
 * `run.json` (its stamp last, so a reader never sees a run record newer than its snapshots).
 * Returns the paths written, relative to the run folder.
 */
export async function writeCheckpoint(
  store: RunStore,
  run: string,
  record: RunRecord,
  snapshots: SnapshotRecord[],
): Promise<string[]> {
  const folder = runFolder(run);
  const paths: string[] = [];
  for (const snapshot of snapshots) {
    const path = snapshotPath(snapshot.instance);
    await store.files.write(`${folder}/${path}`, [encodeRecord(snapshot)]);
    paths.push(path);
  }
  await store.files.write(`${folder}/${RUN_RECORD}`, [encodeRecord(record)]);
  paths.push(RUN_RECORD);
  return paths;
}

/** The working checkpoint of a run, if its `run.json` reads; `instances` are the ones to read. */
export async function readCheckpoint(
  store: RunStore,
  run: string,
  instances: Iterable<string>,
): Promise<Checkpoint | undefined> {
  const folder = runFolder(run);
  const record = decode<RunRecord>(await readText(store, `${folder}/${RUN_RECORD}`));
  if (!record) return undefined;
  checkLayout(run, record);
  const snapshots = new Map<string, SnapshotRecord>();
  for (const instance of instances) {
    const snapshot = decode<SnapshotRecord>(
      await readText(store, `${folder}/${snapshotPath(instance)}`),
    );
    if (snapshot) snapshots.set(instance, snapshot);
  }
  return { record, snapshots };
}
