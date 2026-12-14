// The files history writes beside the logs, read and written only here: a run folder's `run.json`
// (the run record), each instance's `snapshot.json`, and the run's entry in the run index. Their
// shapes are records.ts's, their paths core/layout.ts's; their JSON encoding is this module's.
// When they are written, and what the working copies mean, is checkpoint.ts's.
import {
  blobPath,
  forgetIndexName,
  type IndexFile,
  type IndexLookup,
  indexEntryName,
  isIndexed,
  listRunIndex,
  noteIndexName,
  parseIndexName,
  parseRunPath,
  RUN_INDEX,
  RUN_RECORD,
  type RunFiles,
  runFilePath,
  runIndexFile,
  runIndexName,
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
  return kind === "record" || kind === "snapshot" || kind === "log";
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
  const { record, blobs } = externalize(snapshot);
  const paths: string[] = [];
  for (const [hash, bytes] of blobs) {
    const path = blobPath(snapshot.instance, hash);
    if (!(await files.exists(runFilePath(run, path)))) {
      await files.write(runFilePath(run, path), [bytes]);
    }
    paths.push(path);
  }
  await files.write(runFilePath(run, snapshotPath(snapshot.instance)), [encodeRecordFile(record)]);
  paths.push(snapshotPath(snapshot.instance));
  return paths;
}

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
    return bytes === undefined || typeof bytes === "string" ? bytes : decoder.decode(bytes);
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
    decodeSnapshot,
    0,
  );
  return stored && resolveSnapshot(stored, (path) => readText(files, runFilePath(run, path)));
}

export { type IndexFile, type IndexLookup, RELIST_MS, RUN_FILES_ROOT } from "../core/index.ts";

// ---------------------------------------------------------------------------------------------
// The run index (statewalker-fsm#231). An entry is named `<startedAt>-<run>.json` (layout.ts), so
// one list gives the runs in start order, and the newest page costs one list plus a read per
// entry. Finding a run's entry by its id needs its name: each store keeps a map run → name, built
// by the first list of the index, kept by this module's own writes and removals, and listed again
// on a miss (a run another host added), at most once per `RELIST_MS` unless asked otherwise. A
// run's start time never changes and entries are not removed in the normal course, so a name once
// known stays right; a read that finds its file gone drops it. Names from before start times led
// them (`<run>.json`) are renamed by the list that finds them (`migrateIndexName`).
// ---------------------------------------------------------------------------------------------

/**
 * Renames a legacy entry (`<run>.json`) to its time-sortable name. Idempotent and safe to run on
 * several hosts at once, or again after a crash: the new file is written only when absent (a
 * newer write of it wins), then the old one is removed. The new name; undefined when the old file
 * is gone (another host renamed it) or unreadable (left as it is).
 */
export async function migrateIndexName(
  files: RunFiles,
  legacyName: string,
): Promise<string | undefined> {
  const oldPath = runIndexFile(legacyName);
  const entry = await readRecordFile(files, oldPath, decodeIndexEntry, 3).catch(() => undefined);
  if (!entry || typeof entry.startedAt !== "number" || !entry.run) return undefined;
  const name = runIndexName(entry.run, entry.startedAt);
  const path = runIndexFile(name);
  if (!(await files.exists(path))) await files.write(path, [encodeRecordFile(entry)]);
  await files.remove(oldPath);
  return name;
}

const migrator = (files: RunFiles) => (legacyName: string) => migrateIndexName(files, legacyName);

/** Writes a run's entry in the run index (its name from its id and start time). */
export async function writeIndexEntry(files: RunFiles, entry: RunIndexEntry): Promise<void> {
  const name = runIndexName(entry.run, entry.startedAt);
  await files.write(runIndexFile(name), [encodeRecordFile(entry)]);
  const before = noteIndexName(files, entry.run, name);
  // A start time that changed, or a legacy name: the entry has one file only.
  if (before !== undefined && before !== name) await files.remove(runIndexFile(before));
}

/** Removes a run's entry from the run index; whether there was one. */
export async function removeIndexEntry(files: RunFiles, run: string): Promise<boolean> {
  const name = await indexEntryName(files, run, { relist: "always" }, migrator(files));
  if (name === undefined) return false;
  forgetIndexName(files, run);
  return files.remove(runIndexFile(name));
}

/**
 * A run's entry in the run index; undefined when absent (see `IndexLookup` for a miss). A torn
 * read (another writer rewriting it) is tried again.
 */
export async function readIndexEntry(
  files: RunFiles,
  run: string,
  lookup: IndexLookup = {},
): Promise<RunIndexEntry | undefined> {
  const name = await indexEntryName(files, run, lookup, migrator(files));
  if (name === undefined) return undefined;
  const entry = await readRecordFile(files, runIndexFile(name), decodeIndexEntry, 20);
  // An entry is its run's only when its content says so (a legacy id shaped like a new name).
  if (entry) return entry.run === run ? entry : undefined;
  // Its file is gone (removed elsewhere): forget the name, and look once more.
  forgetIndexName(files, run, name);
  const again = await indexEntryName(
    files,
    run,
    { relist: lookup.relist ?? "throttled" },
    migrator(files),
  );
  if (again === undefined || again === name) return undefined;
  const found = await readRecordFile(files, runIndexFile(again), decodeIndexEntry, 20);
  return found?.run === run ? found : undefined;
}

/** Whether the run index has an entry for the run (listed again on a miss: an id about to be taken). */
export const hasIndexEntry = isIndexed;

/**
 * The entries of the run index as its folder lists them, oldest start first: each run, its file's
 * name, its start time, and its file's version when the store's list gives one
 * (`<size>:<last modified>`), which changes when the entry is rewritten. Renames legacy names.
 */
export const listIndexFiles = (
  files: RunFiles,
  options: { versions?: boolean } = {},
): Promise<IndexFile[]> => listRunIndex(files, migrator(files), options);

/** An index entry read by its file name; undefined when absent. */
export const readIndexFile = (files: RunFiles, name: string) =>
  readRecordFile(files, runIndexFile(name), decodeIndexEntry, 20);

/** Which newest runs a page holds (`newestIndexEntries`). */
export type NewestQuery = {
  /** At most this many entries, or at least this many with `through` (all when absent). */
  limit?: number;
  /** Entries older than this name: the `next` of the page before. */
  before?: string;
  /** Every entry down to this name, inclusive (`""`: all), and at least `limit`. */
  through?: string;
};

/** A page of the newest runs, newest first, and where the list goes on after it. */
export type NewestPage = {
  entries: RunIndexEntry[];
  /** Every entry of the index. */
  total: number;
  /** The name of the page's oldest entry, while older entries follow. */
  next?: string;
};

/**
 * A page of the newest runs: one names-only list of the index, then a read of each entry on the
 * page only (the names sort by start time).
 */
export async function newestIndexEntries(
  files: RunFiles,
  query: NewestQuery | number = {},
  before?: string,
): Promise<NewestPage> {
  const q: NewestQuery = typeof query === "number" ? { limit: query, before } : query;
  const all = await listIndexFiles(files, { versions: false });
  let end = all.length;
  if (q.before !== undefined) {
    end = 0;
    while (end < all.length && all[end].name < q.before) end++;
  }
  let start = Math.max(0, end - (q.limit ?? end));
  if (q.through !== undefined) {
    let down = end;
    while (down > 0 && all[down - 1].name >= q.through) down--;
    start = Math.min(start, down);
  }
  const page = all.slice(start, end).reverse();
  const entries: RunIndexEntry[] = [];
  for (const f of page) {
    const entry = await readIndexFile(files, f.name);
    if (entry && entry.run === f.run) entries.push(entry);
  }
  return { entries, total: all.length, ...(start > 0 ? { next: page.at(-1)?.name } : {}) };
}

/** What a store path is to the run index: one run's entry, the index itself (or above it), or neither. */
export function indexPathOf(path: string): { run: string } | "index" | undefined {
  const prefix = `${RUN_INDEX}/`;
  if (path.startsWith(prefix)) {
    const run = parseIndexName(path.slice(prefix.length))?.run;
    return run === undefined ? undefined : { run };
  }
  const folder = path.replace(/\/$/, "");
  return folder === RUN_INDEX || RUN_INDEX.startsWith(`${folder}/`) || folder === ""
    ? "index"
    : undefined;
}

/** The runs of the run index, by id. */
export async function listIndexedRuns(files: RunFiles): Promise<string[]> {
  return (await listIndexFiles(files)).map((f) => f.run).sort();
}
