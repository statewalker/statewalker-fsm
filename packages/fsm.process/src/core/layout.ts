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
// An instance folder is named by its instance path while that is at most INSTANCE_FOLDER_LIMIT
// characters (`instances/root.2.1/`). A longer path (deeply nested instances) would pass the file
// name limit of the stores (255 bytes), so its folder is named by its hash instead
// (`instances/~<40 hex>/`) and holds `instance.id`: the instance path, so a listing names it.
//
// Every path of this layout is built and parsed here, and nowhere else (see the README's format
// owners): core places instance files, history writes everything else.

import { isChildIdWidth } from "../definitions/index.ts";
import { utf8Decode, utf8Text } from "./extents.ts";
import { Sha256 } from "./sha256.ts";

/**
 * Instance paths: `root`, then a child's is its parent's, a dot, and its segment: its number among
 * the parent's children, zero-padded to the width its parent's process declares (`root.2.1`,
 * `root.0002.0001`; see `childSegment`). Ordered as they were spawned (`root.2` before `root.10`),
 * whatever the widths.
 */
export function compareInstances(a: string, b: string): number {
  const x = a.split(".");
  const y = b.split(".");
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    if (x[i] === y[i]) continue;
    const [m, n] = [Number(x[i]), Number(y[i])];
    if (Number.isNaN(m) || Number.isNaN(n)) return x[i] < y[i] ? -1 : 1;
    return m - n || (x[i] < y[i] ? -1 : 1);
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

/** The longest instance path an instance folder is named by; longer ones are hashed. */
export const INSTANCE_FOLDER_LIMIT = 254;

/** The prefix of a hashed instance folder's name (never in an instance path). */
const HASHED = "~";
const HASHED_FOLDER = /^~[0-9a-f]{40}$/;

/** The file of a hashed instance folder holding its instance path (plain text). */
export const INSTANCE_ID = "instance.id";

const folderNames = new Map<string, string>();
const encoder = new TextEncoder();

/** The name of an instance's folder: its path, or `~` and its hash when it is too long. */
export function instanceFolderName(instance: string): string {
  if (instance.length <= INSTANCE_FOLDER_LIMIT) return instance;
  let name = folderNames.get(instance);
  if (name === undefined) {
    name = HASHED + new Sha256().update(encoder.encode(instance)).hex().slice(0, 40);
    if (folderNames.size > 10_000) folderNames.clear();
    folderNames.set(instance, name);
  }
  return name;
}

/** Whether an instance folder's name is a hash (its instance path is in its `instance.id`). */
export const isHashedFolder = (name: string) => HASHED_FOLDER.test(name);

/**
 * The `instance.id` file of an instance's folder, relative to its run folder; undefined when its
 * folder is named by its path (no such file).
 */
export const instanceIdPath = (instance: string): string | undefined =>
  instance.length <= INSTANCE_FOLDER_LIMIT ? undefined : `${instancePath(instance)}/${INSTANCE_ID}`;

/**
 * The contents of an `instance.id` file (layout 2, statewalker-fsm#243): its parent's folder name
 * and its own segment (`root.1.…/3`, `~<hash>/0003`), so the file stays O(1) however deep the
 * instance is. Layout 1 held the whole instance path; `instanceOfFolder` reads both.
 */
export const encodeInstanceId = (instance: string) => {
  const parent = parentInstance(instance);
  return encoder.encode(
    parent === undefined
      ? `${instance}\n`
      : `${instanceFolderName(parent)}/${segmentOf(instance)}\n`,
  );
};

/** Instance paths by their hashed folder's name, read before (a name is its path's hash). */
const folderInstances = new Map<string, string>();

/**
 * The instance of a folder of `instances/`, by its name; undefined when it is none. A hashed
 * folder's instance is read from its `instance.id` with `read` (a path relative to the run folder).
 */
export async function instanceOfFolder(
  name: string,
  read: (path: string) => Promise<Uint8Array | string | undefined> | AsyncIterable<Uint8Array>,
): Promise<string | undefined> {
  if (isInstancePath(name)) return name;
  if (!isHashedFolder(name)) return undefined;
  let text = "";
  try {
    const got = read(`${INSTANCES}/${name}/${INSTANCE_ID}`);
    if (Symbol.asyncIterator in got) {
      text = await utf8Text(got);
    } else {
      const bytes = await got;
      if (bytes === undefined) return undefined;
      text = typeof bytes === "string" ? bytes : utf8Decode(bytes);
    }
  } catch {
    return undefined;
  }
  const stored = text.trim();
  let id: string | undefined = stored;
  const slash = stored.lastIndexOf("/");
  if (slash > 0) {
    // Layout 2: the parent's folder name and the segment; the parent read the same way.
    const folder = stored.slice(0, slash);
    const parent = folderInstances.get(folder) ?? (await instanceOfFolder(folder, read));
    id = parent === undefined ? undefined : childOfSegment(parent, stored.slice(slash + 1));
  }
  if (id === undefined || !isInstancePath(id) || instanceFolderName(id) !== name) return undefined;
  if (folderInstances.size > 10_000) folderInstances.clear();
  folderInstances.set(name, id);
  return id;
}

/** An instance's folder, relative to its run folder. */
export const instancePath = (instance: string) => `${INSTANCES}/${instanceFolderName(instance)}`;

/** The run record's path, relative to the run folder. */
export const RUN_RECORD = "run.json";

const SNAPSHOT = "snapshot.json";

/** An instance's snapshot, relative to its run folder. */
export const snapshotPath = (instance: string) => `${instancePath(instance)}/${SNAPSHOT}`;

/**
 * The files a restore reads first of an instance folder of `instances/`, by its folder name
 * (statewalker-fsm#494: prefetched in one batch): its snapshot, and its `instance.id`.
 */
export const instanceFolderRecords = (name: string) => [
  `${INSTANCES}/${name}/${SNAPSHOT}`,
  `${INSTANCES}/${name}/${INSTANCE_ID}`,
];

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

/** The run's ended-instances summaries, relative to its run folder (history/ended-instances.ts). */
export const ENDED_INSTANCES = "ended";
/** The summary a run commit at `stamp` wrote, relative to the run folder. */
export const endedInstancesPath = (stamp: string) => `${ENDED_INSTANCES}/${chunkName(stamp)}`;
/** The commit stamp of a summary's file name; undefined for another file. */
export const endedInstancesStamp = (name: string): string | undefined => chunkStamp(name);

/** The run's visit checkpoints, relative to its run folder (history/visit-checkpoints.ts). */
export const VISIT_CHECKPOINTS = "visits";
/** The visit checkpoints a run commit at `stamp` wrote, relative to the run folder. */
export const visitCheckpointsPath = (stamp: string) => `${VISIT_CHECKPOINTS}/${chunkName(stamp)}`;
/** The commit stamp of a visit checkpoints file's name; undefined for another file. */
export const visitCheckpointsStamp = (name: string): string | undefined => chunkStamp(name);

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

/**
 * An instance's step journal (statewalker/statewalker-root#884): the records of the step API its
 * handlers use (`ctx.step`), by visit, and the events sent to it and not yet taken.
 */
export const stepJournalPath = (run: string, instance: string) =>
  `${runFolder(run)}/${instancePath(instance)}/steps.json`;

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

/**
 * The folder of an archived run's LFS objects in the archive store, beside its bundle
 * (statewalker-fsm#411): one file per object, named by its oid.
 */
export const archiveLfsFolder = (run: string) => `${RUNS_ROOT}/${run}.lfs`;

/** The folder of the run index. */
export const RUN_INDEX = "/index/runs";

/** A run's entry in the run index. */
export const runIndexPath = (run: string) => `${RUN_INDEX}/${run}.json`;

/** A file of the run index, by its name (`<run>.json`), as a store mount reads and writes it. */
export const runIndexFile = (fileName: string) => `${RUN_INDEX}/${fileName}`;

/** The run of a run index file, from its name; undefined when it is not an entry. */
export const runOfIndexFile = (name: string): string | undefined =>
  name.endsWith(".json") ? name.slice(0, -".json".length) : undefined;

/** What a path relative to a run folder is. */
export type RunPath =
  | { kind: "record" }
  | { kind: "instance-id"; folder: string }
  | { kind: "snapshot"; instance: string }
  | { kind: "blob"; instance: string; hash: string }
  | { kind: "log"; instance: string; name: string }
  | { kind: "data"; instance: string; path: string }
  | { kind: "inputs"; instance: string; path: string }
  | { kind: "job"; instance: string; key: string }
  | { kind: "shared"; path: string };

/**
 * What a path relative to a run folder is; undefined when it is none of the layout's files. The
 * `instance` of a hashed folder is its folder's name (`~<hash>`): the instance path is in its
 * `instance.id`, and building a path from that name gives the same folder.
 */
export function parseRunPath(path: string): RunPath | undefined {
  if (path === RUN_RECORD) return { kind: "record" };
  const [top, ...rest] = path.split("/");
  if (top === SHARED && rest.length) return { kind: "shared", path: rest.join("/") };
  if (top !== INSTANCES || rest.length < 2) return undefined;
  const [instance, area, ...file] = rest;
  if (area === INSTANCE_ID && !file.length && isHashedFolder(instance))
    return { kind: "instance-id", folder: instance };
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

/**
 * A segment of an instance path: a child's number, from 1, with any leading zeros (never all
 * zeros). Each level's segments are padded to the width its parent's process declares.
 */
const SEGMENT_SOURCE = "0*[1-9][0-9]*";
const SEGMENT = new RegExp(`^${SEGMENT_SOURCE}$`);

/** An instance path: `root`, then `.<segment>` per level (`root.2.1`, `root.0002.01`). */
export const INSTANCE_PATH = new RegExp(`^root(\\.${SEGMENT_SOURCE})*$`);

/** The root instance's path. */
export const ROOT_INSTANCE = "root";

/**
 * The width of a child's segment when its parent's process declares none (`childIdWidth` in its
 * `process.json`): 1, the bare number (`root.2.10`).
 */
export const DEFAULT_CHILD_ID_WIDTH = 1;

/**
 * The segment of child number `n` (from 1, in spawn order): `n` zero-padded to `width`, so a
 * parent's children sort in creation order as plain strings. A number wider than `width` is
 * written whole (width 2: `99`, then `100`): the ids stay unique and `compareInstances` keeps
 * their order, but plain string order no longer does past the width.
 */
export function childSegment(n: number, width: number = DEFAULT_CHILD_ID_WIDTH): string {
  if (!Number.isSafeInteger(n) || n < 1) throw new RangeError(`child number ${n} is not one`);
  if (!isChildIdWidth(width)) throw new RangeError(`child id width ${width} is not one`);
  return String(n).padStart(width, "0");
}

/** The path of `parent`'s child number `n`, its segment `width` wide (see `childSegment`). */
export const childInstancePath = (parent: string, n: number, width?: number) =>
  `${parent}.${childSegment(n, width)}`;

/** The parent of an instance path; undefined for the root. */
export const parentInstance = (instance: string): string | undefined => {
  const dot = instance.lastIndexOf(".");
  return dot < 0 ? undefined : instance.slice(0, dot);
};

/** An instance's own segment: its last (`root` for the root). */
export const segmentOf = (instance: string): string =>
  instance.slice(instance.lastIndexOf(".") + 1);

/** An instance's own number among its parent's children (its segment's); 0 for the root. */
export const childNumber = (instance: string): number =>
  instance.includes(".") ? Number(segmentOf(instance)) : 0;

/**
 * The segment of `child` when it is a child of `parent` (so a record of the parent can store just
 * that); undefined otherwise.
 */
export const childSegmentOf = (parent: string, child: unknown): string | undefined =>
  typeof child === "string" && isInstancePath(child) && parentInstance(child) === parent
    ? segmentOf(child)
    : undefined;

/**
 * The path of `parent`'s child whose segment is stored as `segment` (a string, or the number of a
 * width 1 segment); undefined when it is none.
 */
export const childOfSegment = (parent: string, segment: unknown): string | undefined => {
  const text = typeof segment === "number" ? String(segment) : segment;
  return typeof text === "string" && SEGMENT.test(text) ? `${parent}.${text}` : undefined;
};

/** How deep an instance is: 1 for the root. */
export const instanceDepth = (instance: string) => instance.split(".").length;

/** Whether `instance` is `ancestor` or one of its descendants. */
export const isWithinInstance = (instance: string, ancestor: string) =>
  instance === ancestor || instance.startsWith(`${ancestor}.`);

/** Whether `instance` is an instance path. */
export const isInstancePath = (instance: string): boolean =>
  typeof instance === "string" && INSTANCE_PATH.test(instance);
