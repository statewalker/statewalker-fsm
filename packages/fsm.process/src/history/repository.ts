// The git layer of a run repository, as history needs it. A run folder of the run store is a git
// repository; `adapters/vcs` implements this on webrun-vcs. Paths are relative to the run folder.
import type { RunFiles } from "../core/index.ts";
import type { ContentRef } from "./write-refs.ts";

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

/** A byte range: from `start` (0), `length` bytes (to the end). */
export type ByteRange = { start?: number; length?: number };

/** A file opened at a commit: its whole size, its SHA-256 when known (an LFS file's oid), and
 * the bytes of the range asked for. */
export type OpenedBlob = { size: number; sha256?: string; content: AsyncIterable<Uint8Array> };

/** A run repository opened for reading: nothing it does writes to the run store. */
export type RunRepositoryReader = {
  /** The branch this run folder commits to: `main`, or a linked worktree's (an alternative's). */
  readonly branch: string;
  /** The run folder whose `.git` holds the repository (another run's, for an alternative). */
  readonly folder: string;
  /** The branch's last commit, if any. */
  head(branch?: string): Promise<string | undefined>;
  /**
   * Fetches in one batch what of `paths` at `commit` a copy lacks (statewalker-fsm#494: a shallow
   * copy's absent history is read from its original); nothing for a complete repository, or for
   * a path that is not there.
   */
  prefetch?(commit: string, paths: readonly string[]): Promise<void>;
  /** The commits of a branch (or from a commit), newest first, following first parents. */
  log(from?: string): AsyncIterable<RunCommitInfo>;
  /** A file's content at a commit (an LFS file's, through its pointer); undefined when absent. */
  read(commit: string, path: string): Promise<Uint8Array | undefined>;
  /** A range of a file at a commit, streamed (an LFS file's from its object, not read whole). */
  open(commit: string, path: string, range?: ByteRange): Promise<OpenedBlob | undefined>;
  /** The entry names of a folder at a commit (`""`: the run folder), sorted. */
  list(commit: string, path: string): Promise<string[]>;
  /** The tree id of a folder at a commit, if there is one. */
  treeId(commit: string, path: string): Promise<string | undefined>;
  /**
   * A range of the run's object of a content reference (a large write's, write-refs.ts),
   * streamed; undefined when the repository holds no such object.
   */
  openObject(ref: ContentRef, range?: ByteRange): Promise<OpenedBlob | undefined>;
};

/** A run repository opened for recording: a reader that also commits. */
export type RunRepository = RunRepositoryReader & {
  /** Commits `paths` on top of the parent's tree, rewriting only the trees on their way. */
  commit(options: CommitOptions): Promise<string>;
  /**
   * Stores `content` as the run's object of its bytes and gives its reference. `content` gives the
   * bytes afresh at each call, never held whole: hashed first, so that nothing is written when the
   * object is there already; otherwise read once more and stored under the hash of what that read
   * gave (a source rewritten meanwhile is stored as read then, never read again).
   */
  storeObject(content: () => Iterable<Uint8Array> | AsyncIterable<Uint8Array>): Promise<ContentRef>;
  /**
   * Packs the repository's loose objects (statewalker-fsm#414), streamed: they go into a new pack
   * as they are written, then their loose copies are removed. Existing packs stay. Undefined when
   * nothing was loose.
   */
  repack?(options?: RepackOptions): Promise<RepackStats | undefined>;
  /** Its loose objects (one stored file each), counted up to `limit`. */
  looseObjects?(limit: number): Promise<number>;
  /** Git objects its commits stored since it was opened (a stored one counted again). */
  objectsWritten?(): number;
};

/** How much one repack packs, and what admits it. */
export type RepackOptions = {
  /** Loose objects packed at most (default: all); the rest stay loose for the next repack. */
  maxObjects?: number;
  /**
   * Asked with how many objects it packs, once they are listed and before any is read: a
   * promise makes it wait.
   */
  admit?(objects: number): Promise<void> | undefined;
};

/** What a repack did. */
export type RepackStats = {
  /** Objects written into the new pack. */
  objects: number;
  /** Loose objects (stored files) removed: the pack holds them. */
  looseRemoved: number;
  /** Whether loose objects are left for another repack (`maxObjects`). */
  more: boolean;
};

/** The formats a folder downloads in (statewalker-root#649). */
export const ARCHIVE_FORMATS = ["zip", "tar.gz"] as const;
export type ArchiveFormat = (typeof ARCHIVE_FORMATS)[number];
/** Each archive format's media type. */
export const ARCHIVE_TYPES: Record<ArchiveFormat, string> = {
  zip: "application/zip",
  "tar.gz": "application/gzip",
};

/**
 * A file an archive holds: its path in the archive, and its size and bytes, opened once when its
 * entry is written; undefined when there is no such file (the archive leaves it out).
 */
export type ArchiveFile = {
  path: string;
  open(): Promise<{ size: number; content: AsyncIterable<Uint8Array> } | undefined>;
};

export type ArchiveOptions = {
  /** The entries' time, in milliseconds (default now). */
  time?: number;
  /** The archive's comment (a zip's comment, a tar's pax comment): git puts the commit id there. */
  comment?: string;
};

/**
 * The git repository of a run folder: opened for recording (created when absent) or for reading
 * (never written). A folder with a `.git` file (a linked worktree) opens the repository it names,
 * on its branch.
 */
/**
 * An LFS object of a run's bundle: its oid (SHA-256), its size when known, and its bytes,
 * streamed (checked against the oid, and the size, as they are stored).
 */
export type RunLfsObject = { oid: string; size?: number; content: AsyncIterable<Uint8Array> };

/**
 * A run repository as `RunVcs.bundle` gives it: a git bundle (`git bundle` reads it), and the
 * LFS objects its files point at, beside it (never as git blobs: statewalker-fsm#411).
 */
export type RunBundle = {
  /** The git bundle's bytes, written as they are read */
  bundle: AsyncIterable<Uint8Array>;
  /** The LFS objects, each read as it is reached; read after the bundle */
  lfs: AsyncIterable<RunLfsObject>;
  /**
   * The commit its `main` names, which its unbundle checks out: fixed with its refs, so a commit
   * the run makes meanwhile is not it (statewalker/statewalker-fsm#489).
   */
  head: string;
};

/**
 * Where a shallow copy of a run repository comes from (statewalker-fsm#491): the original's git
 * route (`url`, fetched through `fetch`), the head of its main as the copy is asked, how many
 * commits down main from it to fetch (the head is the first; the last is the restart's parent),
 * and the partial clone filter.
 */
export type ShallowSource = {
  url: string;
  fetch: (request: Request) => Promise<Response>;
  head: string;
  depth: number;
  filter: string;
};

/**
 * One slice of a shallow copy's completion (statewalker-fsm#492): at most about `bytes` of objects
 * fetched, or `commits` commits deepened, in one request between objects.
 */
export type CopySlice = { bytes: number; commits: number };

/**
 * The original's LFS objects, for a copy completing (statewalker-fsm#492): their oids and sizes,
 * and a fetch of some of them by oid.
 */
export type CopyLfsSource = {
  list(): Promise<ReadonlyArray<{ oid: string; size: number }>>;
  fetch(oids: readonly string[]): Promise<AsyncIterable<RunLfsObject> | Iterable<RunLfsObject>>;
};

/**
 * What one slice of a copy's completion did: `complete` (nothing is absent any more), or what
 * it fetched.
 */
export type CopySliceResult =
  | { complete: true }
  | { complete: false; did: "deepen" | "sizes" | "fetch" | "lfs"; objects: number; bytes?: number };

/** What a run repository served over git accepts: its partial clone filters (`blob:none`). */
export type UploadPackProtocol = { filters: readonly string[] };

export type RunVcs = {
  /** Opens the repository of `dir` to record into it, creating it when absent. */
  open(files: RunFiles, dir: string): Promise<RunRepository>;
  /**
   * Opens the existing repository of `dir` to read it, writing nothing to `files` (it works on a
   * read-only store); undefined when `dir` holds no repository.
   */
  read(files: RunFiles, dir: string): Promise<RunRepositoryReader | undefined>;
  /**
   * Links `dir` to the repository of the run folder `repo` as a linked worktree on `branch`
   * (born by its first commit), named `name` in `<repo>/.git/worktrees/`.
   */
  worktree?(
    files: RunFiles,
    dir: string,
    options: { repo: string; branch: string; name: string },
  ): Promise<RunRepository>;
  /**
   * Unlinks the run folder `dir`, a linked worktree, from the repository it is a branch of: its
   * link and its branch leave that repository (whose objects stay). False when `dir` is not linked.
   */
  unlink?(files: RunFiles, dir: string): Promise<boolean>;
  /**
   * The repository of `dir` as a git bundle and its LFS objects beside it, streamed: its refs,
   * objects and LFS objects are fixed when this resolves, the bundle's bytes written as it is
   * read, then each LFS object's (read in that order, once). Nothing is held whole
   * (statewalker-fsm#410, #411). Of a linked worktree (an alternative's run folder): its branch
   * alone, as `main`, with the history it shares, so that the bundle is a repository of its own
   * (statewalker-fsm#458).
   */
  bundle?(files: RunFiles, dir: string): Promise<RunBundle>;
  /**
   * Loads what `bundle` wrote into `dir` (empty or absent), with its working files: the bundle
   * read as it comes, its pack straight into the repository, then the LFS objects into its LFS
   * store, each as it comes. A bundle of before #411 carries its LFS objects in its pack
   * (`refs/lfs/<oid>`): they are taken from there.
   */
  unbundle?(
    files: RunFiles,
    dir: string,
    bundle: AsyncIterable<Uint8Array> | Iterable<Uint8Array>,
    lfs?: AsyncIterable<RunLfsObject> | Iterable<RunLfsObject>,
  ): Promise<string>;
  /**
   * The LFS objects `oids` of the repository of `dir`, each streamed when it is reached; one that
   * is absent fails the iteration.
   */
  lfsObjects?(files: RunFiles, dir: string, oids: readonly string[]): AsyncIterable<RunLfsObject>;
  /**
   * Copies the repository of `source` into the empty or absent run folder `dir`, shallowly
   * (statewalker-fsm#491): main down to `source.depth` commits without blobs, then the blobs of
   * the head's and the deepest commit's trees in one batch. The copy keeps `source` as its
   * promisor remote: a repository of it opened later fetches what it lacks there (`VcsOptions`'
   * `remoteFetch`). Resolves with the deepest commit (the restart's parent). Writes no working
   * file: `checkOut` does.
   */
  fetchShallow?(files: RunFiles, dir: string, source: ShallowSource): Promise<string>;
  /** The LFS objects of the repository of `dir`, each oid with its size (statewalker-fsm#492). */
  lfsList?(files: RunFiles, dir: string): Promise<Array<{ oid: string; size: number }>>;
  /** Whether the repository of `dir` is a shallow copy not yet complete (statewalker-fsm#492). */
  incomplete?(files: RunFiles, dir: string): Promise<boolean>;
  /**
   * One slice of the completion of the shallow copy in `dir` (statewalker-fsm#492): what is
   * absent is recomputed, then one request between objects fetches at most a slice of it (the
   * commits below its shallow boundary, the sizes of its absent blobs, some blobs, or some LFS
   * objects from `lfs`). Once nothing is absent it answers complete, and changes nothing:
   * `finishCopy` then removes the copy's promisor remote and shallow state.
   * `sizes` keeps what the original said of its blobs' sizes between slices (any map: an empty
   * one asks again).
   */
  completeSlice?(
    files: RunFiles,
    dir: string,
    slice: CopySlice,
    lfs: CopyLfsSource,
    sizes: Map<string, number>,
  ): Promise<CopySliceResult>;
  /** A complete copy in `dir` becomes a repository of its own (statewalker-fsm#492). */
  finishCopy?(files: RunFiles, dir: string): Promise<void>;
  /**
   * The working state of the repository of `dir`: `lfs` into its LFS store, then main's head
   * files written (an absent LFS object fails it: never an empty file).
   */
  checkOut?(
    files: RunFiles,
    dir: string,
    lfs: AsyncIterable<RunLfsObject> | Iterable<RunLfsObject>,
  ): Promise<string>;
  /**
   * Answers one smart-HTTP request of git's protocol v2 for the repository of `dir`, upload-pack
   * only (statewalker-fsm#490): `GET …/info/refs?service=git-upload-pack` and `POST
   * …/git-upload-pack`, its branch served as `main`, with `protocol`'s partial clone filters.
   * Receive-pack is refused (403), and so is protocol v0 (400).
   */
  uploadPack?(
    files: RunFiles,
    dir: string,
    request: Request,
    protocol: UploadPackProtocol,
  ): Promise<Response>;
  /**
   * Files as one archive of `format` (git archive's zip or tar.gz), streamed as it is written:
   * neither a file above the streaming threshold nor the archive is held whole.
   */
  archive?(
    format: ArchiveFormat,
    files: AsyncIterable<ArchiveFile>,
    options?: ArchiveOptions,
  ): AsyncIterable<Uint8Array>;
};
