// What a run repository stores beside its logs: `run.json`, each instance's `snapshot.json`, and
// the run index entry (outside the repository). Their shapes are the layout version's.
import type { Actor, AgentBinding, InstanceSnapshot } from "../core/index.ts";

/**
 * The run repository layout this version writes. Layout 2 (statewalker-fsm#243) stores ids
 * relative to the instance folder: log lines without `instance`, snapshots without `instance` and
 * their parent's, `instance.id` as the parent's folder and a child number, job records version 2.
 * Layout 3 (statewalker-fsm#227): a large file's `write` entry refers to its content, stored once
 * as the run's object (write-refs.ts). Its readers read the earlier layouts' files too, line by
 * line, so an earlier run is read and resumed as it is: its folder then mixes them.
 */
export const LAYOUT_VERSION = 3;

/** The layouts this version reads. */
export const READ_LAYOUTS: readonly number[] = [1, 2, 3];

/** A run repository whose layout this version does not know. */
export class UnknownLayoutError extends Error {
  constructor(run: string, layout: unknown) {
    super(
      `run ${run} has layout ${JSON.stringify(layout)}; this engine reads layouts ${READ_LAYOUTS.join(", ")}`,
    );
    this.name = "UnknownLayoutError";
  }
}

export type RunStatus = "running" | "completed" | "failed" | "cancelled" | "terminated";

/**
 * `run.json`: the run as a whole. The run folder's copy is the last checkpoint's, the committed
 * copy the last run commit's (checkpoint.ts). It is written only when a field other than its
 * `stamp` changes (statewalker-fsm#265), so its `stamp` may be older than the checkpoint's: the
 * snapshots' stamps, and the log after them, give the rest. Every other field is current.
 */
export type RunRecord = {
  layout: number;
  run: string;
  /** The root process: its name and definition hash. */
  process: string;
  hash: string;
  /** The pinned closure: the hashes of the root and every process it can spawn. */
  pinned: string[];
  /** Who started the run. */
  owner: Actor;
  status: RunStatus;
  startedAt: number;
  endedAt?: number;
  /** The last history entry this checkpoint (or run commit) covers. */
  stamp: string;
  /** The version of each file of the run's shared data: the stamp of its last write. */
  shared?: Record<string, string>;
  /** The run's binding of agent adapters, when it started with one. */
  agents?: AgentBinding;
  /** An alternative's origin: the run it restarted from, at which point, from which commit. */
  alternativeOf?: AlternativeOf;
  /** The run this one continues (statewalker-root#664): written in its start commit. */
  continuedFrom?: string;
  /**
   * The run this one continues as: written in its last commit, before that run starts, so a stop
   * in between leaves the intent (`History.continuation` finishes it).
   */
  continuedAs?: string;
};

/**
 * Where an alternative comes from (Restart from here): the original run, the stamp it restarted
 * from, and the original's run commit at or before it (its first commit's parent).
 */
export type AlternativeOf = { run: string; stamp: string; commit: string };

/** `snapshot.json`: one instance at a checkpoint (the run folder's) or a run commit. */
export type SnapshotRecord = InstanceSnapshot & {
  /** The instance's last history entry this snapshot covers. */
  stamp: string;
  /**
   * Large inline data moved to blobs (snapshot-blobs.ts): the SHA-256 of each moved value, by its
   * JSON pointer. Absent when nothing moved. Only stored snapshots carry it.
   */
  refs?: Record<string, string>;
};

/**
 * The run index entry: one small file per run, rewritten at each run commit and when the run
 * starts or stops waiting for an answer. Its fields are the last checkpoint's.
 */
export type RunIndexEntry = Omit<RunRecord, "layout"> & {
  /** The run's last run commit. */
  commit: string;
  /**
   * Archived off the run store (statewalker-root#664): when, where in the archive store, and its
   * size. The run folder is gone until the run is reloaded.
   */
  archived?: {
    at: number;
    path: string;
    bytes: number;
    /**
     * The run's LFS objects beside the bundle (statewalker-fsm#411): their folder in the archive
     * store, one file per object named by its oid, how many and their bytes. Absent for an
     * archive of before #411 (its LFS objects are in the bundle's pack) or a run without any.
     */
    lfs?: { path: string; objects: number; bytes: number };
  };
};

export type RunQuery = { status?: RunStatus; pinned?: string; owner?: Actor };

export function checkLayout(run: string, record: { layout?: unknown }) {
  if (!READ_LAYOUTS.includes(record.layout as number)) {
    throw new UnknownLayoutError(run, record.layout);
  }
}
