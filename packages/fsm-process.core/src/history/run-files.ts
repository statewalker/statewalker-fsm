// The files history writes beside the logs, read and written only here: a run folder's `run.json`
// (the run record), each instance's `snapshot.json`, and the run's entry in the run index. Their
// shapes are records.ts's, their paths core/layout.ts's; their JSON encoding is this module's.
// When they are written, and what the working copies mean, is checkpoint.ts's.
import {
  blobPath,
  encodeInstanceId,
  type InstanceNumbers,
  instanceIdPath,
  instanceNumbers,
  parseRunPath,
  RUN_INDEX,
  RUN_RECORD,
  type RunFiles,
  runFilePath,
  runIndexPath,
  runOfIndexFile,
  snapshotPath,
} from "../core/index.ts";
import type { RunIndexEntry, RunRecord, SnapshotRecord } from "./records.ts";
import { externalize, resolveRefs } from "./snapshot-blobs.ts";

/** A run commit's message: its stamp (the last entry it covers), then what it is. */
export const commitMessage = (stamp: string, summary: string) => `${stamp} ${summary}`;

/** The stamp a run commit's message starts with. */
export const commitStamp = (message: string) => message.split(/\s/, 1)[0];

/** Whether a path relative to a run folder is one history writes itself (record, snapshot, log). */
export const isHistoryPath = (path: string) => {
  const kind = parseRunPath(path)?.kind;
  return kind === "record" || kind === "snapshot" || kind === "log" || kind === "numbers";
};

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** A record file's bytes: indented JSON, one trailing newline. */
export const encodeRecordFile = (value: RunRecord | SnapshotRecord | RunIndexEntry) =>
  encoder.encode(`${JSON.stringify(value, null, 2)}\n`);

const decode = <T>(bytes: Uint8Array | string): T =>
  JSON.parse(typeof bytes === "string" ? bytes : decoder.decode(bytes)) as T;

export const decodeRunRecord = (bytes: Uint8Array | string) => decode<RunRecord>(bytes);
export const decodeSnapshot = (bytes: Uint8Array | string) => decode<SnapshotRecord>(bytes);
export const decodeIndexEntry = (bytes: Uint8Array | string) => decode<RunIndexEntry>(bytes);

/** The index entry of a run record at a run commit. */
export function indexEntryOf(record: RunRecord, commit: string): RunIndexEntry {
  const { layout: _layout, ...rest } = record;
  return { ...rest, commit };
}

async function readText(files: RunFiles, path: string): Promise<string | undefined> {
  if (!(await files.exists(path))) return undefined;
  let text = "";
  for await (const bytes of files.read(path)) text += decoder.decode(bytes, { stream: true });
  return text + decoder.decode();
}

/**
 * A record file read and decoded; undefined when absent. A torn read (a writer rewriting it at
 * that moment) is tried again `retries` times, then thrown.
 */
async function readRecordFile<T>(
  files: RunFiles,
  path: string,
  decodeText: (text: string) => T,
  retries: number,
): Promise<T | undefined> {
  for (let attempt = 0; ; attempt++) {
    const text = await readText(files, path);
    if (text === undefined) return undefined;
    try {
      return decodeText(text);
    } catch (error) {
      if (attempt >= retries) throw error;
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
  }
}

/** Writes a run's record into its run folder. */
export const writeRunRecord = (files: RunFiles, run: string, record: RunRecord) =>
  files.write(runFilePath(run, RUN_RECORD), [encodeRecordFile(record)]);

/**
 * A run's record as its folder holds it (its last checkpoint's); undefined when absent. A torn
 * read is tried again (`retries`, 20 by default), then thrown.
 */
export const readRunRecord = (
  files: RunFiles,
  run: string,
  options: { retries?: number } = {},
): Promise<RunRecord | undefined> =>
  readRecordFile(files, runFilePath(run, RUN_RECORD), decodeRunRecord, options.retries ?? 20);

/**
 * Writes an instance's snapshot into its run folder: the blobs of its large inline data first
 * (snapshot-blobs.ts; one already there is not written again), then `snapshot.json`. Resolves the
 * paths written, relative to the run folder.
 */
export async function writeSnapshot(
  files: RunFiles,
  run: string,
  snapshot: SnapshotRecord,
): Promise<string[]> {
  const { record: full, blobs } = externalize(snapshot);
  const record = await storedSnapshot(full, instanceNumbers(files, run));
  const paths: string[] = [];
  for (const [hash, bytes] of blobs) {
    const path = blobPath(snapshot.instance, hash);
    if (!(await files.exists(runFilePath(run, path)))) {
      await files.write(runFilePath(run, path), [bytes]);
    }
    paths.push(path);
  }
  // A hashed instance folder names its instance in every commit that holds it (core/layout.ts).
  const idPath = instanceIdPath(snapshot.instance);
  if (idPath) {
    if (!(await files.exists(runFilePath(run, idPath)))) {
      await files.write(runFilePath(run, idPath), [encodeInstanceId(snapshot.instance)]);
    }
    paths.push(idPath);
  }
  await files.write(runFilePath(run, snapshotPath(snapshot.instance)), [encodeRecordFile(record)]);
  paths.push(snapshotPath(snapshot.instance));
  return paths;
}

/**
 * A snapshot as stored: its instance and its parent by their numbers (core/instance-numbers.ts,
 * statewalker-fsm#243), not their paths.
 */
async function storedSnapshot(
  snapshot: SnapshotRecord,
  numbers: InstanceNumbers,
): Promise<SnapshotRecord> {
  const out = { ...snapshot } as Record<string, unknown>;
  out.instance = await numbers.numberOf(snapshot.instance);
  if (snapshot.parent) {
    out.parent = { ...snapshot.parent, instance: await numbers.numberOf(snapshot.parent.instance) };
  }
  return out as unknown as SnapshotRecord;
}

/**
 * A stored snapshot with its instance numbers back as paths (a snapshot stored before: as it is)
 * and its large inline data back in place; `read` gives a file of the run folder (a path relative
 * to it) as the snapshot's source holds it: the folder, or a commit. `numbers` are the run's
 * (instance-numbers.ts): append-only, so the run folder's know every number a commit uses.
 */
export async function resolveSnapshot(
  stored: SnapshotRecord,
  read: (path: string) => Promise<Uint8Array | string | undefined>,
  numbers: InstanceNumbers,
): Promise<SnapshotRecord> {
  const ref = stored as unknown as { instance: unknown; parent?: { instance: unknown } };
  if (typeof ref.instance === "number") stored.instance = await numbers.instanceOf(ref.instance);
  if (ref.parent && typeof ref.parent.instance === "number") {
    ref.parent.instance = await numbers.instanceOf(ref.parent.instance);
  }
  return resolveRefs(stored, async (hash) => {
    const bytes = await read(blobPath(stored.instance, hash));
    return bytes === undefined || typeof bytes === "string" ? bytes : decoder.decode(bytes);
  });
}

/** An instance's snapshot as its run folder holds it; undefined when absent; throws when torn. */
export async function readSnapshot(
  files: RunFiles,
  run: string,
  instance: string,
): Promise<SnapshotRecord | undefined> {
  const stored = await readRecordFile(
    files,
    runFilePath(run, snapshotPath(instance)),
    decodeSnapshot,
    0,
  );
  return (
    stored &&
    resolveSnapshot(
      stored,
      (path) => readText(files, runFilePath(run, path)),
      instanceNumbers(files, run),
    )
  );
}

/** Writes a run's entry in the run index. */
export const writeIndexEntry = (files: RunFiles, entry: RunIndexEntry) =>
  files.write(runIndexPath(entry.run), [encodeRecordFile(entry)]);

/**
 * A run's entry in the run index; undefined when absent. A torn read (another writer rewriting it)
 * is tried again.
 */
export const readIndexEntry = (files: RunFiles, run: string): Promise<RunIndexEntry | undefined> =>
  readRecordFile(files, runIndexPath(run), decodeIndexEntry, 20);

/**
 * The entries of the run index as its folder lists them: each run, and its file's version when the
 * store's list gives one (`<size>:<last modified>`), which changes when the entry is rewritten.
 */
export async function listIndexFiles(
  files: RunFiles,
): Promise<Array<{ run: string; version?: string }>> {
  const out: Array<{ run: string; version?: string }> = [];
  if (!(await files.exists(RUN_INDEX))) return out;
  for await (const file of files.list(RUN_INDEX) as AsyncIterable<{
    kind: string;
    name: string;
    size?: number;
    lastModified?: number;
  }>) {
    const run = file.kind === "file" ? runOfIndexFile(file.name) : undefined;
    if (run === undefined) continue;
    const known = file.size !== undefined || file.lastModified !== undefined;
    out.push(known ? { run, version: `${file.size}:${file.lastModified}` } : { run });
  }
  return out;
}

/** What a store path is to the run index: one run's entry, the index itself (or above it), or neither. */
export function indexPathOf(path: string): { run: string } | "index" | undefined {
  const prefix = `${RUN_INDEX}/`;
  if (path.startsWith(prefix)) {
    const run = runOfIndexFile(path.slice(prefix.length));
    return run === undefined ? undefined : { run };
  }
  const folder = path.replace(/\/$/, "");
  return folder === RUN_INDEX || RUN_INDEX.startsWith(`${folder}/`) || folder === ""
    ? "index"
    : undefined;
}

/** The runs of the run index, by id (their entries' file names). */
export async function listIndexedRuns(files: RunFiles): Promise<string[]> {
  const runs: string[] = [];
  if (!(await files.exists(RUN_INDEX))) return runs;
  for await (const file of files.list(RUN_INDEX)) {
    const run = file.kind === "file" ? runOfIndexFile(file.name) : undefined;
    if (run !== undefined) runs.push(run);
  }
  return runs.sort();
}
