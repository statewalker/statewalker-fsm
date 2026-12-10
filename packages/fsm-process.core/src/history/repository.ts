// The git layer of a run repository, as history needs it. A run folder of the run store is a git
// repository; `adapters/vcs` implements this on webrun-vcs. Paths are relative to the run folder.
import type { RunFiles } from "../core/index.ts";

export type { RunFiles };

/** A run commit, as a log lists it. `time` is in milliseconds (git keeps seconds). */
export type RunCommitInfo = { id: string; parents: string[]; message: string; time: number };

export type CommitOptions = {
  /** The paths whose current content in the run folder the commit takes; a missing one is removed. */
  paths: Iterable<string>;
  message: string;
  /** Milliseconds since the epoch: the author and committer time. */
  time: number;
  /** The branch the commit moves (default `main`). */
  branch?: string;
  /** The parent commit; the branch's head when absent (a new branch starts from it). */
  parent?: string;
};

export type RunRepository = {
  /** The branch's last commit, if any. */
  head(branch?: string): Promise<string | undefined>;
  /** Commits `paths` on top of the parent's tree, rewriting only the trees on their way. */
  commit(options: CommitOptions): Promise<string>;
  /** The commits of a branch (or from a commit), newest first, following first parents. */
  log(from?: string): AsyncIterable<RunCommitInfo>;
  /** A file's content at a commit; undefined when it is not there. */
  read(commit: string, path: string): Promise<Uint8Array | undefined>;
  /** The entry names of a folder at a commit (`""`: the run folder), sorted. */
  list(commit: string, path: string): Promise<string[]>;
  /** The tree id of a folder at a commit, if there is one. */
  treeId(commit: string, path: string): Promise<string | undefined>;
};

/** Opens (creating when absent) the git repository of a run folder. */
export type RunVcs = {
  open(files: RunFiles, dir: string): Promise<RunRepository>;
};
