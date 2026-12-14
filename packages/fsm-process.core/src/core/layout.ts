// Where a run lives in the run store. Each run is a folder, its run repository:
//
//   /runs/<run>/                       the run repository (git, `.git` inside)
//     run.json                         the run: layout version, process, owner, status, …
//     instances/<instance>/            one per instance (`root` for the root instance)
//       log/<first stamp>.jsonl        log chunks
//       snapshot.json                  the instance at the run's last checkpoint (commit, in git)
//       blobs/<sha256>.json            its large inline data, named by the snapshot's `refs`
//       data/                          its own files
//       jobs/<key>.json                one record per recorded job (job-records.ts)
//       jobs/<key>.files/              the files a job stages until its outcome is applied
//     shared/                          the run's shared data
//   /index/runs/<run>.json             the run index: one small file per run
//
// Every path of this layout is built and parsed here, and nowhere else (see the README's format
// owners): core places instance files, history writes everything else.

/**
 * Instance paths: `root`, then a child's is its parent's, a dot, and its number among the
 * parent's children (`root.2`, `root.2.1`). Ordered as they were spawned (`root.2` before
 * `root.10`).
 */
export function compareInstances(a: string, b: string): number {
  const x = a.split(".");
  const y = b.split(".");
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    if (x[i] === y[i]) continue;
    const [m, n] = [Number(x[i]), Number(y[i])];
    if (Number.isNaN(m) || Number.isNaN(n)) return x[i] < y[i] ? -1 : 1;
    return m - n;
  }
  return x.length - y.length;
}

/** The folder of every run repository. */
export const RUNS_ROOT = "/runs";

/** The run repository's folder. */
export const runFolder = (run: string) => `${RUNS_ROOT}/${run}`;

/** A path relative to a run folder, in the run store. */
export const runFilePath = (run: string, path: string) => `${runFolder(run)}/${path}`;

/** A run store path of a run's folder, relative to it; undefined when it is outside. */
export const runRelativePath = (run: string, path: string): string | undefined =>
  path.startsWith(`${runFolder(run)}/`) ? path.slice(runFolder(run).length + 1) : undefined;

/** The folder of the instances, relative to the run folder. */
export const INSTANCES = "instances";

/** The folder of a run's instances. */
export const instancesFolder = (run: string) => `${runFolder(run)}/${INSTANCES}`;

/** An instance's folder, relative to its run folder. */
export const instancePath = (instance: string) => `${INSTANCES}/${instance}`;

/** The run record's path, relative to the run folder. */
export const RUN_RECORD = "run.json";

const SNAPSHOT = "snapshot.json";

/** An instance's snapshot, relative to its run folder. */
export const snapshotPath = (instance: string) => `${instancePath(instance)}/${SNAPSHOT}`;

/** The area of an instance folder holding the blobs of its snapshots' large inline data. */
const BLOBS = "blobs";
const BLOB = /^([0-9a-f]{64})\.json$/;

/** A blob of an instance's snapshots, by its SHA-256, relative to its run folder. */
export const blobPath = (instance: string, hash: string) =>
  `${instancePath(instance)}/${BLOBS}/${hash}.json`;

/** The blobs of an instance's snapshots, in the run store. */
export const blobsFolder = (run: string, instance: string) =>
  `${runFolder(run)}/${instancePath(instance)}/${BLOBS}`;

const LOG = "log";
const CHUNK = /^(.+)\.jsonl$/;

/** An instance's log folder. */
export const logFolder = (run: string, instance: string) =>
  `${runFolder(run)}/${instancePath(instance)}/${LOG}`;

/** The name of a log chunk whose first entry has `stamp`. */
export const chunkName = (stamp: string) => `${stamp}.jsonl`;

/** The stamp of a log chunk's first entry, from its name; undefined when it is not a chunk. */
export const chunkStamp = (name: string): string | undefined => CHUNK.exec(name)?.[1];

/** A log chunk of an instance, relative to its run folder. */
export const chunkPath = (instance: string, name: string) =>
  `${instancePath(instance)}/${LOG}/${name}`;

/** A log chunk of an instance, in the run store. */
export const chunkFile = (run: string, instance: string, name: string) =>
  runFilePath(run, chunkPath(instance, name));

/** The areas of an instance folder a run URI may name: its own files and its uploaded inputs. */
export const DATA = "data";
export const INPUTS = "inputs";

/** A file of an instance's own data, relative to its instance folder. */
export const dataFile = (path: string) => `${DATA}/${path}`;

/** An uploaded input of a request, relative to its instance folder. */
export const inputsFile = (request: string, name: string) => `${INPUTS}/${request}/${name}`;

/** A file of an instance folder (`data/…`, `inputs/…`), relative to its run folder. */
export const instanceFilePath = (instance: string, path: string) =>
  `${instancePath(instance)}/${path}`;

/** An instance's own files. */
export const dataFolder = (run: string, instance: string) =>
  `${runFolder(run)}/${instancePath(instance)}/${DATA}`;

/** A file of an instance's own data, relative to its run folder. */
export const dataPath = (instance: string, path: string) =>
  instanceFilePath(instance, dataFile(path));

/** The uploaded inputs of a request, in the run store. */
export const inputsFolder = (run: string, instance: string, request: string) =>
  `${runFolder(run)}/${instancePath(instance)}/${INPUTS}/${request}`;

/** The area of an instance folder holding its job records. */
const JOBS = "jobs";

/** An instance's job records, in the run store. */
export const jobsFolder = (run: string, instance: string) =>
  `${runFolder(run)}/${instancePath(instance)}/${JOBS}`;

/** The name of a job's record in its instance's jobs folder. */
export const jobFileName = (key: string) => `${key}.json`;

/** The job key of a record's file name; undefined when it is not one. */
export const jobKeyOfFile = (name: string): string | undefined =>
  name.endsWith(".json") ? name.slice(0, -".json".length) : undefined;

/** Where a job stages the files it writes until its outcome is applied (an agent call's). */
export const jobStagingFolder = (run: string, instance: string, key: string) =>
  `${jobsFolder(run, instance)}/${key}.files`;

/** A job's record, relative to its run folder. */
export const jobPath = (instance: string, key: string) =>
  `${instancePath(instance)}/${JOBS}/${jobFileName(key)}`;

/** The run's shared data, relative to its run folder. */
export const SHARED = "shared";

/** A file of the run's shared data, relative to its run folder. */
export const sharedPath = (path: string) => `${SHARED}/${path}`;

/** The run's shared data. */
export const sharedFolder = (run: string) => `${runFolder(run)}/${SHARED}`;

/**
 * A finished run's archive in the host's archive store (statewalker-root#664): its repository as
 * one git bundle (adapters/vcs/bundle.ts).
 */
export const archivePath = (run: string) => `${RUNS_ROOT}/${run}.bundle`;

/** The folder of the run index. */
export const RUN_INDEX = "/index/runs";

/** Digits of the start time that leads an index entry's name: every safe integer fits. */
const STARTED_DIGITS = 16;

/**
 * A run's entry name in the run index: its start time, zero-padded so names sort by start time,
 * then its id (`0001765700000000-<run>.json`). Read and written only through history/run-files.ts.
 */
export const runIndexName = (run: string, startedAt: number) =>
  `${String(Math.max(0, Math.trunc(startedAt))).padStart(STARTED_DIGITS, "0")}-${run}.json`;

/** A run's entry in the run index, by its id and start time. */
export const runIndexPath = (run: string, startedAt: number) =>
  `${RUN_INDEX}/${runIndexName(run, startedAt)}`;

/** A file of the run index, by its name, as a store mount reads and writes it. */
export const runIndexFile = (fileName: string) => `${RUN_INDEX}/${fileName}`;

const INDEX_NAME = new RegExp(`^(\\d{${STARTED_DIGITS}})-(.+)\\.json$`);

/**
 * What a run index file's name holds: the run and its start time, or (`legacy`) the run alone, as
 * names were before start times led them (`<run>.json`); undefined when it is not an entry.
 */
export const parseIndexName = (
  name: string,
): { run: string; startedAt: number } | { run: string; legacy: true } | undefined => {
  const m = INDEX_NAME.exec(name);
  if (m && isRunId(m[2])) return { run: m[2], startedAt: Number(m[1]) };
  if (!name.endsWith(".json")) return undefined;
  const run = name.slice(0, -".json".length);
  return isRunId(run) ? { run, legacy: true } : undefined;
};

/** The run of a run index file, from its name; undefined when it is not an entry. */
export const runOfIndexFile = (name: string): string | undefined => parseIndexName(name)?.run;

/** What a path relative to a run folder is. */
export type RunPath =
  | { kind: "record" }
  | { kind: "snapshot"; instance: string }
  | { kind: "blob"; instance: string; hash: string }
  | { kind: "log"; instance: string; name: string }
  | { kind: "data"; instance: string; path: string }
  | { kind: "inputs"; instance: string; path: string }
  | { kind: "job"; instance: string; key: string }
  | { kind: "shared"; path: string };

/** What a path relative to a run folder is; undefined when it is none of the layout's files. */
export function parseRunPath(path: string): RunPath | undefined {
  if (path === RUN_RECORD) return { kind: "record" };
  const [top, ...rest] = path.split("/");
  if (top === SHARED && rest.length) return { kind: "shared", path: rest.join("/") };
  if (top !== INSTANCES || rest.length < 2) return undefined;
  const [instance, area, ...file] = rest;
  if (area === SNAPSHOT && !file.length) return { kind: "snapshot", instance };
  if (!file.length) return undefined;
  if (area === LOG && file.length === 1) return { kind: "log", instance, name: file[0] };
  if (area === DATA) return { kind: "data", instance, path: file.join("/") };
  if (area === INPUTS) return { kind: "inputs", instance, path: file.join("/") };
  if (area === BLOBS && file.length === 1) {
    const hash = BLOB.exec(file[0])?.[1];
    if (hash) return { kind: "blob", instance, hash };
  }
  if (area === JOBS && file.length === 1) {
    const key = jobKeyOfFile(file[0]);
    if (key) return { kind: "job", instance, key };
  }
  return undefined;
}

/** A run id: letters, digits, `_`, `-`, and dots between them (never `..`, never a `/`). */
export const isRunId = (run: string): boolean =>
  typeof run === "string" && /^[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)*$/.test(run) && run.length <= 128;

/** An instance path: `root`, then `.<n>` per level (`root.2.1`). */
export const INSTANCE_PATH = /^root(\.[1-9][0-9]*)*$/;

/** The root instance's path. */
export const ROOT_INSTANCE = "root";

/** The path of `parent`'s child number `n` (from 1, in spawn order). */
export const childInstancePath = (parent: string, n: number) => `${parent}.${n}`;

/** How deep an instance is: 1 for the root. */
export const instanceDepth = (instance: string) => instance.split(".").length;

/** Whether `instance` is `ancestor` or one of its descendants. */
export const isWithinInstance = (instance: string, ancestor: string) =>
  instance === ancestor || instance.startsWith(`${ancestor}.`);

/** Whether `instance` is an instance path. */
export const isInstancePath = (instance: string): boolean =>
  typeof instance === "string" && INSTANCE_PATH.test(instance);
