// The files history writes beside the logs, read and written only here: a run folder's `run.json`
// (the run record), each instance's `snapshot.json`, and the run's entry in the run index. Their
// shapes are records.ts's, their paths core/layout.ts's; their JSON encoding is this module's.
import {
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

/** Writes a run's record into its run folder. */
export const writeRunRecord = (files: RunFiles, run: string, record: RunRecord) =>
  files.write(runFilePath(run, RUN_RECORD), [encodeRecordFile(record)]);

/** A run's record as its folder holds it (its last run commit's); undefined when absent. */
export async function readRunRecord(files: RunFiles, run: string): Promise<RunRecord | undefined> {
  const text = await readText(files, runFilePath(run, RUN_RECORD));
  return text === undefined ? undefined : decodeRunRecord(text);
}

/** Writes an instance's snapshot into its run folder. */
export const writeSnapshot = (files: RunFiles, run: string, snapshot: SnapshotRecord) =>
  files.write(runFilePath(run, snapshotPath(snapshot.instance)), [encodeRecordFile(snapshot)]);

/** Writes a run's entry in the run index. */
export const writeIndexEntry = (files: RunFiles, entry: RunIndexEntry) =>
  files.write(runIndexPath(entry.run), [encodeRecordFile(entry)]);

/**
 * A run's entry in the run index; undefined when absent. A torn read (another writer rewriting it
 * at a run commit) is tried again.
 */
export async function readIndexEntry(
  files: RunFiles,
  run: string,
): Promise<RunIndexEntry | undefined> {
  for (let attempt = 0; ; attempt++) {
    const text = await readText(files, runIndexPath(run));
    if (text === undefined) return undefined;
    try {
      return decodeIndexEntry(text);
    } catch (error) {
      if (attempt >= 20) throw error;
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
  }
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
