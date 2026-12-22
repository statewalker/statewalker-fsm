// The files history writes beside the logs, read and written only here: a run folder's `run.json`
// (the run record), each instance's `snapshot.json`, and the run's entry in the run index. Their
// shapes are records.ts's, their paths core/layout.ts's; their JSON encoding is this module's.
// When they are written, and what the working copies mean, is checkpoint.ts's.
import {
  blobPath,
  encodeInstanceId,
  type InstanceSnapshot,
  instanceIdPath,
  parentInstance,
  parseRunPath,
  RUN_INDEX,
  RUN_RECORD,
  type RunFiles,
  runFilePath,
  runIndexPath,
  runOfIndexFile,
  snapshotPath,
  utf8Decode,
  utf8Text,
} from "../core/index.ts";
import {
  LAYOUT_VERSION,
  type RunIndexEntry,
  type RunRecord,
  type SnapshotRecord,
} from "./records.ts";
import { externalize, resolveRefs } from "./snapshot-blobs.ts";

/** A run commit's message: its stamp (the last entry it covers), then what it is. */
export const commitMessage = (stamp: string, summary: string) => `${stamp} ${summary}`;

/** The stamp a run commit's message starts with. */
export const commitStamp = (message: string) => message.split(/\s/, 1)[0];

/** Whether a path relative to a run folder is one history writes itself (record, snapshot, log). */
export const isHistoryPath = (path: string) => {
  const kind = parseRunPath(path)?.kind;
  return kind === "record" || kind === "snapshot" || kind === "log";
};

const encoder = new TextEncoder();

/** A record file's bytes: indented JSON, one trailing newline. */
const encodeJson = (value: unknown) => encoder.encode(`${JSON.stringify(value, null, 2)}\n`);

/**
 * A record file's bytes: a snapshot's with its ids as its folder stores them (`storedInstance`),
 * a run record's stamped with the layout this version writes (anything written after it is that
 * layout's, so a run of an older layout moves to it at its first write).
 */
export const encodeRecordFile = (
  value:
    | ({ kind: "snapshot" } & { record: SnapshotRecord })
    | ({ kind: "run" } & { record: RunRecord })
    | ({ kind: "index" } & { record: RunIndexEntry }),
) =>
  value.kind === "snapshot"
    ? encodeJson(storedInstance(value.record))
    : value.kind === "run"
      ? encodeJson({ ...value.record, layout: LAYOUT_VERSION })
      : encodeJson(value.record);

const decode = <T>(bytes: Uint8Array | string): T =>
  JSON.parse(typeof bytes === "string" ? bytes : utf8Decode(bytes)) as T;

export const decodeRunRecord = (bytes: Uint8Array | string) => decode<RunRecord>(bytes);

/**
 * An instance as its own folder stores it (layout 2, statewalker-fsm#243): without its instance
 * path, which is its folder's, and its parent without its, which is its own path's prefix. A
 * snapshot whose ids do not follow from its folder keeps them.
 */
export function storedInstance<T extends InstanceSnapshot>(snapshot: T): Omit<T, "instance"> {
  const { instance: _instance, ...rest } = snapshot;
  const parent = snapshot.parent;
  if (parent && parent.instance === parentInstance(snapshot.instance)) {
    const { instance: _parent, ...others } = parent;
    return { ...rest, parent: others } as Omit<T, "instance">;
  }
  return rest;
}

/**
 * An instance stored in `instance`'s folder with its ids rebuilt: `instance`, and its parent's
 * (the prefix). A layout 1 record holds them already, and is read as it is.
 */
export function restoredInstance<T extends InstanceSnapshot>(
  stored: Omit<T, "instance"> & { instance?: string },
  instance: string,
): T {
  const id = stored.instance ?? instance;
  const out = { instance: id, ...stored } as T;
  const parent = out.parent as (Partial<NonNullable<T["parent"]>> & object) | undefined;
  if (parent && parent.instance === undefined) {
    const of = parentInstance(id);
    if (of !== undefined) out.parent = { instance: of, ...parent } as T["parent"];
  }
  return out;
}

/** A stored `snapshot.json` of `instance`'s folder, its ids rebuilt (layout 1 and 2). */
export const decodeSnapshot = (bytes: Uint8Array | string, instance: string) =>
  restoredInstance<SnapshotRecord>(decode(bytes), instance);
export const decodeIndexEntry = (bytes: Uint8Array | string) => decode<RunIndexEntry>(bytes);

/** The index entry of a run record at a run commit. */
export function indexEntryOf(record: RunRecord, commit: string): RunIndexEntry {
  const { layout: _layout, ...rest } = record;
  return { ...rest, commit };
}

async function readText(files: RunFiles, path: string): Promise<string | undefined> {
  if (!(await files.exists(path))) return undefined;
  return utf8Text(files.read(path));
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
  files.write(runFilePath(run, RUN_RECORD), [encodeRecordFile({ kind: "run", record })]);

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
  const { record, blobs } = externalize(snapshot);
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
  await files.write(runFilePath(run, snapshotPath(snapshot.instance)), [
    encodeRecordFile({ kind: "snapshot", record }),
  ]);
  paths.push(snapshotPath(snapshot.instance));
  return paths;
}

/** The paths of a stored snapshot's blobs (its large inline data), relative to its run folder. */
export const snapshotBlobPaths = (stored: SnapshotRecord): string[] =>
  Object.values(stored.refs ?? {}).map((hash) => blobPath(stored.instance, hash));

/**
 * A stored snapshot with its large inline data back in place; `read` gives a file of the run
 * folder (a path relative to it) as the snapshot's source holds it: the folder, or a commit.
 */
export const resolveSnapshot = (
  stored: SnapshotRecord,
  read: (path: string) => Promise<Uint8Array | string | undefined>,
): Promise<SnapshotRecord> =>
  resolveRefs(stored, async (hash) => {
    const bytes = await read(blobPath(stored.instance, hash));
    return bytes === undefined || typeof bytes === "string" ? bytes : utf8Decode(bytes);
  });

/** An instance's snapshot as its run folder holds it; undefined when absent; throws when torn. */
export async function readSnapshot(
  files: RunFiles,
  run: string,
  instance: string,
): Promise<SnapshotRecord | undefined> {
  const stored = await readRecordFile(
    files,
    runFilePath(run, snapshotPath(instance)),
    (text) => decodeSnapshot(text, instance),
    0,
  );
  return stored && resolveSnapshot(stored, (path) => readText(files, runFilePath(run, path)));
}

/** Writes a run's entry in the run index. */
export const writeIndexEntry = (files: RunFiles, entry: RunIndexEntry) =>
  files.write(runIndexPath(entry.run), [encodeRecordFile({ kind: "index", record: entry })]);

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
