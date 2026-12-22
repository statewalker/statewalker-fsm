// The run store's git layer on webrun-vcs: each run folder is a git repository written through
// webrun-vcs's History API (blobs, trees, commits, refs), never the git CLI. A commit applies the
// changed paths to its parent's tree, loading and storing only the trees on their way, so the
// folders of untouched instances keep their tree ids. No index and no worktree are written: the
// run folder's files are the run's working state, read at each commit.
import {
  type History,
  historyWithoutLazyFetch,
  objectFormatOf,
  type TreeEntry,
  writePack,
} from "@statewalker/vcs-core";
import { createGitFilesBackend, prunePacked } from "@statewalker/vcs-store-files";
import {
  createFilesLfsStore,
  createLfsPointer,
  formatLfsPointer,
  LFS_POINTER_MAX_SIZE,
  parseLfsPointer,
} from "@statewalker/vcs-transport-lfs";
import {
  type ByteRange,
  type CommitOptions,
  type OpenedBlob,
  REF_THRESHOLD,
  type RepackOptions,
  type RunCommitInfo,
  type RunFiles,
  type RunRepository,
  type RunRepositoryReader,
  type RunVcs,
  utf8Decode,
} from "../../history/index.ts";
import { writeArchive } from "./archive.ts";
import { completeSlice, finishCopy } from "./backfill.ts";
import {
  checkOutHead,
  deltaCandidates,
  lfsListOf,
  lfsObjectsOf,
  putLfsObjects,
  readBundle,
  writeBundle,
} from "./bundle.ts";
import { DEFAULT_BRANCH } from "./default-branch.ts";
import { backendMemoryOptions, bundleWriteOptions, type VcsMemoryProfile } from "./memory.ts";
import { noteRepack, packsSeen, retryingAfterRepack, serialized } from "./open-packs.ts";
import { installCopyFetcher, type RemoteFetch, readCopyRemote } from "./partial-copy.ts";
import { fetchShallow } from "./shallow-fetch.ts";
import { serveUploadPack } from "./upload-pack.ts";
import { readWorktreeLink, removeWorktreeLink, writeWorktreeLink } from "./worktree-link.ts";

/**
 * Files above this size (1 MiB) are committed as Git LFS pointers: the size above which a write
 * refers to its content (history's REF_THRESHOLD), so that a write's object is the commit's.
 */
export const LFS_THRESHOLD = REF_THRESHOLD;
const ATTRIBUTES = ".gitattributes";
const LFS_ATTRS = "filter=lfs diff=lfs merge=lfs -text";

/** A path as an anchored .gitattributes pattern: glob characters escaped, C-quoted when needed. */
function attributePattern(path: string): string {
  const pattern = `/${path.replace(/[*?[\\]/g, (m) => `\\${m}`)}`;
  const control = (c: string) => c.charCodeAt(0) < 0x20 || c.charCodeAt(0) === 0x7f;
  const chars = [...pattern];
  if (!chars.some((c) => c === " " || c === "\t" || c === '"' || control(c))) return pattern;
  const quoted = chars
    .map((c) =>
      c === "\\" || c === '"'
        ? `\\${c}`
        : control(c)
          ? `\\${c.charCodeAt(0).toString(8).padStart(3, "0")}`
          : c,
    )
    .join("");
  return `"${quoted}"`;
}

/** The engine's LFS lines of a .gitattributes file, by pattern, and every other line kept. */
function parseAttributes(text: string | undefined) {
  const lfs = new Map<string, string>();
  const other: string[] = [];
  for (const line of (text ?? "").split("\n")) {
    if (!line) continue;
    if (line.endsWith(` ${LFS_ATTRS}`)) lfs.set(line.slice(0, -LFS_ATTRS.length - 1), line);
    else other.push(line);
  }
  return { lfs, other };
}

const MODE_FILE = 0o100644;
const MODE_TREE = 0o040000;
const AUTHOR = { name: "fsm-process", email: "fsm-process@statewalker.com" };

type GitFiles = Parameters<typeof createGitFilesBackend>[0]["files"];

const trimSlashes = (path: string) => path.replace(/^\/+|\/+$/g, "");

/** A FilesApi seen from inside `dir` of another one: what webrun-vcs opens as the repository. */
export function scopedFiles(files: RunFiles, dir: string): GitFiles {
  const full = files as unknown as GitFiles;
  const base = `/${trimSlashes(dir)}`;
  const inner = (path: string) => {
    const rel = trimSlashes(path);
    return rel ? `${base}/${rel}` : base;
  };
  const outer = (path: string) => {
    const rest = path.startsWith(base) ? path.slice(base.length) : path;
    return rest.startsWith("/") ? rest : `/${rest}`;
  };
  const scoped: GitFiles = {
    read: (path, options) => full.read(inner(path), options),
    write: (path, content) => full.write(inner(path), content),
    mkdir: (path) => full.mkdir(inner(path)),
    async *list(path, options) {
      for await (const entry of full.list(inner(path), options)) {
        yield { ...entry, path: outer(entry.path) };
      }
    },
    stats: (path) => full.stats(inner(path)),
    exists: (path) => full.exists(inner(path)),
    remove: (path) => full.remove(inner(path)),
    move: (source, target) => full.move(inner(source), inner(target)),
    copy: (source, target) => full.copy(inner(source), inner(target)),
  };
  if (full.createExclusive) {
    const createExclusive = full.createExclusive.bind(full);
    scoped.createExclusive = (path, content) => createExclusive(inner(path), content);
  }
  return scoped;
}

const encoder = new TextEncoder();

async function* once(bytes: Uint8Array) {
  yield bytes;
}
async function* empty(): AsyncGenerator<Uint8Array> {}

/** A pattern's path, quotes and escapes undone (for ordering). */
const unquote = (pattern: string) =>
  pattern.startsWith('"') ? pattern.slice(1, -1).replace(/\\(.)/g, "$1") : pattern;

async function readAll(content: AsyncIterable<Uint8Array>): Promise<Uint8Array> {
  const parts: Uint8Array[] = [];
  let size = 0;
  for await (const part of content) {
    parts.push(part);
    size += part.length;
  }
  return joinParts(parts, size);
}

/** A file's size when the store tells it (a FilesApi's `stats`), without reading it. */
async function sizeOf(files: RunFiles, path: string): Promise<number | undefined> {
  const stats = await (files as Partial<GitFiles>).stats?.(path);
  return stats?.kind === "file" ? stats.size : undefined;
}

/** The bytes of `content` when it holds at most `limit`; undefined (read no further) otherwise. */
async function readUpTo(
  content: AsyncIterable<Uint8Array>,
  limit: number,
): Promise<Uint8Array | undefined> {
  const parts: Uint8Array[] = [];
  let size = 0;
  for await (const part of content) {
    size += part.length;
    if (size > limit) return undefined;
    parts.push(part);
  }
  return joinParts(parts, size);
}

function joinParts(parts: Uint8Array[], size: number): Uint8Array {
  if (parts.length === 1) return parts[0];
  const out = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/** Changed paths below one folder and their new content (null: removed). */
type Changes = Map<string, Uint8Array | null>;

async function treeEntries(history: History, tree: string | undefined) {
  const entries = new Map<string, TreeEntry>();
  if (!tree) return entries;
  const loaded = await history.trees.load(tree);
  if (loaded) for await (const entry of loaded) entries.set(entry.name, entry);
  return entries;
}

/** Applies `changes` to `tree`; undefined when the folder ends up empty. */
async function applyChanges(
  history: History,
  tree: string | undefined,
  changes: Changes,
): Promise<string | undefined> {
  const here: Changes = new Map();
  const below = new Map<string, Changes>();
  for (const [path, content] of changes) {
    const slash = path.indexOf("/");
    if (slash < 0) {
      here.set(path, content);
      continue;
    }
    const head = path.slice(0, slash);
    const sub: Changes = below.get(head) ?? new Map();
    below.set(head, sub);
    sub.set(path.slice(slash + 1), content);
  }
  const entries = await treeEntries(history, tree);
  for (const [name, content] of here) {
    if (content === null) entries.delete(name);
    else entries.set(name, { name, mode: MODE_FILE, id: await history.blobs.store([content]) });
  }
  for (const [name, sub] of below) {
    const previous = entries.get(name);
    const id = await applyChanges(
      history,
      previous?.mode === MODE_TREE ? previous.id : undefined,
      sub,
    );
    if (id === undefined) entries.delete(name);
    else entries.set(name, { name, mode: MODE_TREE, id });
  }
  if (entries.size === 0) return undefined;
  return history.trees.store([...entries.values()]);
}

const isObjectId = (value: string) => /^[0-9a-f]{40}([0-9a-f]{24})?$/.test(value);

/** Commits a repack reads for its objects' paths at most, all branches together (`orderOf`). */
const HINT_COMMITS = 2_000;

/** Loose objects a capped repack lists and walks for, in batches of its `maxObjects`. */
const WALKED_LOOSE = 4;

/** An object to pack, with its type and path when known. */
type Listed = { id: string; type?: "blob" | "commit" | "tree" | "tag"; path?: string };

/**
 * Links the run folder `dir` to the repository of the run folder `repo` as a linked worktree on
 * `branch` (see worktree-link.ts); the branch is born by its first commit.
 */
async function linkWorktree(
  vcs: VcsOptions,
  files: RunFiles,
  dir: string,
  options: { repo: string; branch: string; name: string },
): Promise<RunRepository> {
  await writeWorktreeLink(files, dir, options);
  return open(vcs, files, dir);
}

/**
 * Unlinks the run folder `dir` from the repository it is a linked worktree of: its link, then its
 * branch in that repository. The objects stay (shared with the repository's other branches).
 */
async function unlinkWorktree(vcs: VcsOptions, files: RunFiles, dir: string): Promise<boolean> {
  const link = await removeWorktreeLink(files, dir);
  if (!link) return false;
  const backend = await createGitFilesBackend({
    files: scopedFiles(files, link.repoDir),
    create: false,
    logAllRefUpdates: false,
    ...backendMemoryOptions(vcs.memory),
  });
  await backend.history.refs.remove(`refs/heads/${link.branch}`);
  return true;
}

/** Where the repository of the run folder `dir` is (its own `.git`, or a linked worktree's). */
async function locate(files: RunFiles, dir: string) {
  const where = (await readWorktreeLink(files, dir)) ?? {
    repoDir: `/${trimSlashes(dir)}`,
    branch: DEFAULT_BRANCH,
  };
  const exists = await files.exists(`${where.repoDir}/.git/HEAD`);
  return { ...where, exists };
}

/** Opens the repository of `dir` to record into it: created only when absent (an existing one
 * keeps its config and HEAD). */
async function open(vcs: VcsOptions, files: RunFiles, dir: string): Promise<RunRepository> {
  const where = await locate(files, dir);
  return repository(vcs, files, dir, where, !where.exists);
}

/** Opens the existing repository of `dir` to read it: writes nothing; undefined when absent. */
async function read(
  vcs: VcsOptions,
  files: RunFiles,
  dir: string,
): Promise<RunRepositoryReader | undefined> {
  const where = await locate(files, dir);
  if (!where.exists) return undefined;
  const {
    commit: _commit,
    storeObject: _store,
    repack: _repack,
    looseObjects: _loose,
    objectsWritten: _written,
    ...reader
  } = await repository(vcs, files, dir, where, false);
  return reader;
}

async function repository(
  vcs: VcsOptions,
  files: RunFiles,
  dir: string,
  where: { repoDir: string; branch: string },
  create: boolean,
): Promise<RunRepository> {
  const DEFAULT = where.branch;
  // Before the backend scans its packs: a repack counted meanwhile is one it may not have seen.
  const seen = packsSeen();
  const backend = await createGitFilesBackend({
    files: scopedFiles(files, where.repoDir),
    create,
    defaultBranch: DEFAULT_BRANCH,
    // A FilesApi has no append: each reflog line would rewrite the whole reflog (decision 16).
    ...(vcs.reflog === false ? { logAllRefUpdates: false } : {}),
    ...backendMemoryOptions(vcs.memory),
  });
  // A copy fetched shallowly from another object fetches what it lacks there (partial-copy.ts).
  await installCopyFetcher(files, where.repoDir, backend, vcs.remoteFetch);
  // Its lookups of objects look again after a repack elsewhere moved them (open-packs.ts).
  const objects = retryingAfterRepack(backend.objects, backend.packs, seen);
  // The objects its commits store, counted (a repack is due once a batch's worth are loose).
  let written = 0;
  const counted = <T extends object>(api: T): T =>
    new Proxy(api, {
      get(object, key) {
        const value = Reflect.get(object, key, object);
        if (key !== "store" || typeof value !== "function") return value;
        return (...args: unknown[]) => {
          written++;
          return value.apply(object, args);
        };
      },
    });
  const history = {
    refs: backend.history.refs,
    commits: counted(retryingAfterRepack(backend.history.commits, backend.packs, seen)),
    trees: counted(retryingAfterRepack(backend.history.trees, backend.packs, seen)),
    blobs: counted(retryingAfterRepack(backend.history.blobs, backend.packs, seen)),
  } as unknown as History;
  const base = `/${trimSlashes(dir)}`;

  const head = async (branch = DEFAULT) =>
    (await history.refs.resolve(`refs/heads/${branch}`))?.objectId;

  /**
   * The listed loose objects in the order of the commits that brought them, with their types and
   * paths, for a repack's delta search: each branch's loose commits from its head down
   * (`HINT_COMMITS` in all), then visited oldest first, each into its loose trees only, so an
   * object goes with the commit that added it and nothing but what is listed is read. Only a
   * hint, and an order for quality alone: what it does not reach is packed without one.
   */
  const orderOf = async (loose: ReadonlySet<string>) => {
    const ordered: Listed[] = [];
    const seen = new Set<string>();
    const visit = async (tree: string, prefix: string) => {
      const entries = await history.trees.load(tree);
      if (!entries) return;
      for await (const entry of entries) {
        if (!loose.has(entry.id) || seen.has(entry.id)) continue;
        seen.add(entry.id);
        const path = prefix ? `${prefix}/${entry.name}` : entry.name;
        const isTree = entry.mode === MODE_TREE;
        ordered.push({ id: entry.id, type: isTree ? "tree" : "blob", path });
        if (isTree) await visit(entry.id, path);
      }
    };
    try {
      let walked = 0;
      for await (const ref of history.refs.list("refs/heads/")) {
        const chain: Array<{ id: string; tree: string }> = [];
        let id = (await history.refs.resolve(ref.name))?.objectId;
        while (id && loose.has(id) && !seen.has(id) && walked < HINT_COMMITS) {
          const commit = await history.commits.load(id);
          if (!commit) break;
          walked++;
          seen.add(id);
          chain.push({ id, tree: commit.tree });
          id = commit.parents[0];
        }
        for (const { id: commit, tree } of chain.reverse()) {
          ordered.push({ id: commit, type: "commit" });
          if (loose.has(tree) && !seen.has(tree)) {
            seen.add(tree);
            ordered.push({ id: tree, type: "tree", path: "" });
            await visit(tree, "");
          }
        }
      }
    } catch {
      // packed without the hints not read
    }
    return ordered;
  };

  /** The entry at `path` in `commit`'s tree (the root tree for `""`). */
  const entryAt = async (commit: string, path: string): Promise<TreeEntry | undefined> => {
    const root = await history.commits.getTree(commit);
    if (!root) return undefined;
    let entry: TreeEntry = { name: "", mode: MODE_TREE, id: root };
    for (const name of trimSlashes(path).split("/").filter(Boolean)) {
      if (entry.mode !== MODE_TREE) return undefined;
      const next = await history.trees.getEntry(entry.id, name);
      if (!next) return undefined;
      entry = next;
    }
    return entry;
  };

  const lfs = createFilesLfsStore(
    scopedFiles(files, where.repoDir) as unknown as Parameters<typeof createFilesLfsStore>[0],
    ".git",
  );

  /** Throws when the LFS object `oid` a pointer names is absent: never read as an empty file. */
  const presentLfs = async (oid: string, path: string) => {
    if ((await lfs.size(oid)) === undefined) throw new MissingLfsObjectError(oid, path);
  };

  const blobAt = async (commit: string, path: string) => {
    const entry = await entryAt(commit, path);
    if (!entry || entry.mode === MODE_TREE) return undefined;
    const content = await history.blobs.load(entry.id);
    return content ? readAll(content) : undefined;
  };

  async function readText(commit: string, path: string) {
    const bytes = await blobAt(commit, path);
    return bytes ? utf8Decode(bytes) : undefined;
  }

  /** The LFS pointer a blob holds, when its path is marked filter=lfs at that commit. */
  async function pointerOf(commit: string, path: string, blob: Uint8Array) {
    if (blob.length > LFS_POINTER_MAX_SIZE) return undefined;
    const pointer = parseLfsPointer(blob);
    if (!pointer) return undefined;
    const { lfs: marked } = parseAttributes(await readText(commit, ATTRIBUTES));
    return marked.has(attributePattern(trimSlashes(path))) ? pointer : undefined;
  }

  /**
   * Stores the bytes `content` gives as an LFS object, never held whole. They are hashed first:
   * an object the store holds already (a large write committed after the write stored it) costs
   * that one read and no write. Otherwise the LFS store hashes them again while it writes them to
   * a temporary file, and moves that file to the object of the hash it computed
   * (statewalker-fsm#413): a file rewritten between the two reads is stored as the second read
   * saw it, and nothing is read a third time.
   */
  const storeObject = async (
    content: () => Iterable<Uint8Array> | AsyncIterable<Uint8Array>,
    rel: string,
  ) => {
    const hashed = await createLfsPointer(content());
    if ((await lfs.size(hashed.oid)) === hashed.size) return hashed;
    const put = await lfs.put(content());
    if (!put.ok) throw new Error(`LFS object of ${rel}: ${put.reason}`);
    return { oid: put.oid, size: put.size };
  };

  return {
    branch: DEFAULT,
    folder: where.repoDir,
    head,
    async storeObject(content) {
      const pointer = await storeObject(content, "a written file");
      return { ref: pointer.oid, size: pointer.size };
    },
    async openObject(ref, range: ByteRange = {}) {
      const size = await lfs.size(ref.ref);
      if (size === undefined) return undefined;
      const start = Math.max(0, range.start ?? 0);
      const length = range.length ?? size - start;
      return {
        size,
        sha256: ref.ref,
        content:
          start >= size || length <= 0 ? empty() : lfs.read(ref.ref, { offset: start, length }),
      };
    },
    async commit(options: CommitOptions) {
      const branch = options.branch ?? DEFAULT;
      const parent = options.parent ?? (await head(branch));
      const changes: Changes = new Map();
      const attributes = parseAttributes(parent ? await readText(parent, ATTRIBUTES) : undefined);
      let attributesChanged = false;
      for (const path of options.paths) {
        const rel = trimSlashes(path);
        const full = `${base}/${rel}`;
        // A small file is read whole; a large one is never held: it streams (statewalker-fsm#227).
        let content: Uint8Array | null | undefined = null;
        if (await files.exists(full)) {
          const size = await sizeOf(files, full);
          content =
            size !== undefined && size > LFS_THRESHOLD
              ? undefined
              : await readUpTo(files.read(full), LFS_THRESHOLD);
        }
        const pattern = attributePattern(rel);
        if (content === undefined) {
          // The content goes to .git/lfs/objects; the blob is its pointer.
          const pointer = await storeObject(() => files.read(full), rel);
          content = encoder.encode(formatLfsPointer(pointer));
          if (!attributes.lfs.has(pattern)) {
            attributes.lfs.set(pattern, `${pattern} ${LFS_ATTRS}`);
            attributesChanged = true;
          }
        } else if (attributes.lfs.delete(pattern)) {
          attributesChanged = true;
        }
        changes.set(rel, content);
      }
      if (attributesChanged) {
        // One anchored line per pointer path: git-lfs smudges only the paths marked filter=lfs.
        const lines = [
          ...attributes.other,
          ...[...attributes.lfs.entries()]
            .sort(([a], [b]) => (unquote(a) < unquote(b) ? -1 : 1))
            .map(([, line]) => line),
        ];
        changes.set(ATTRIBUTES, lines.length ? encoder.encode(`${lines.join("\n")}\n`) : null);
      }
      const parentTree = parent ? await history.commits.getTree(parent) : undefined;
      const tree =
        (await applyChanges(history, parentTree, changes)) ?? (await history.trees.store([]));
      const who = { ...AUTHOR, timestamp: Math.floor(options.time / 1000), tzOffset: "+0000" };
      const message = options.message.endsWith("\n") ? options.message : `${options.message}\n`;
      const id = await history.commits.store({
        tree,
        parents: parent ? [parent] : [],
        author: who,
        committer: who,
        message,
      });
      await history.refs.set(`refs/heads/${branch}`, id, {
        message: `commit: ${message.split("\n")[0]}`,
      });
      return id;
    },
    // Packing the loose objects (statewalker-fsm#414): listed from the loose store, not walked from
    // the refs (a walk grows with the history; the loose objects only with the commits since the
    // last repack), then `writePack` streams them into the pack set's `install` (no pack held in
    // memory). Their loose copies go once the pack is installed and counted: a reader that then
    // misses one looks in its packs again (open-packs.ts). One repack of a folder at a time.
    repack(options: RepackOptions = {}) {
      return serialized(where.repoDir, async () => {
        // The loose objects (up to WALKED_LOOSE batches' worth), admitted at what it packs, in the
        // order of the commits that brought them (oldest first), then those no walked commit
        // brought: an order for the deltas' sake only.
        const max = options.maxObjects ?? Number.POSITIVE_INFINITY;
        const loose = new Set<string>();
        for await (const key of backend.looseStorage.keys()) {
          if (loose.size >= max * WALKED_LOOSE) break;
          if (isObjectId(key)) loose.add(key);
        }
        if (loose.size === 0) return undefined;
        const listedAll = loose.size < max * WALKED_LOOSE;
        const size = Math.min(loose.size, max);
        await options.admit?.(size);
        const ordered = await orderOf(loose);
        for (const o of ordered) loose.delete(o.id);
        const batch = [...ordered, ...[...loose].map((id) => ({ id }))].slice(0, size);
        const more = !listedAll || loose.size + ordered.length > size;
        loose.clear();
        const ids = batch.map((o) => o.id);
        const refs = deltaCandidates(batch);
        await backend.packs.install(
          writePack(objects, refs, { packs: backend.packs, ...bundleWriteOptions(vcs.memory) }),
        );
        noteRepack();
        const looseRemoved = await prunePacked(
          backend.looseStorage,
          backend.packs,
          objectFormatOf(backend.objects),
        );
        return { objects: ids.length, looseRemoved, more };
      });
    },
    objectsWritten: () => written,
    async looseObjects(limit: number) {
      let count = 0;
      for await (const key of backend.looseStorage.keys()) {
        if (count >= limit) break;
        if (isObjectId(key)) count++;
      }
      return count;
    },
    async *log(from?: string): AsyncGenerator<RunCommitInfo> {
      let id = from && isObjectId(from) ? from : await head(from);
      while (id) {
        const commit = await history.commits.load(id);
        if (!commit) return;
        yield {
          id,
          parents: commit.parents,
          message: commit.message.replace(/\n$/, ""),
          time: commit.committer.timestamp * 1000,
        };
        id = commit.parents[0];
      }
    },
    async prefetch(commit, paths) {
      const promisor = backend.objects.promisor;
      if (!promisor?.hasPromisorRemote()) return;
      // What is here, never fetched one by one.
      const local = historyWithoutLazyFetch(backend.history);
      const ids: string[] = [];
      for (const path of paths) {
        const entry = await entryAt(commit, path).catch(() => undefined);
        if (entry && entry.mode !== MODE_TREE && !(await local.blobs.has(entry.id))) {
          ids.push(entry.id);
        }
      }
      if (ids.length) await promisor.prefetch(ids);
    },
    async read(commit, path) {
      const blob = await blobAt(commit, path);
      if (!blob) return undefined;
      const pointer = await pointerOf(commit, path, blob);
      if (!pointer) return blob;
      await presentLfs(pointer.oid, path);
      return readAll(lfs.read(pointer.oid));
    },
    async open(commit, path, range: ByteRange = {}): Promise<OpenedBlob | undefined> {
      const blob = await blobAt(commit, path);
      if (!blob) return undefined;
      const start = Math.max(0, range.start ?? 0);
      const pointer = await pointerOf(commit, path, blob);
      if (pointer) {
        await presentLfs(pointer.oid, path);
        const length = range.length ?? pointer.size - start;
        return {
          size: pointer.size,
          sha256: pointer.oid,
          content:
            start >= pointer.size || length <= 0
              ? empty()
              : lfs.read(pointer.oid, { offset: start, length }),
        };
      }
      const end =
        range.length === undefined ? blob.length : Math.min(blob.length, start + range.length);
      const slice = blob.subarray(Math.min(start, blob.length), Math.max(start, end));
      return { size: blob.length, content: once(slice) };
    },
    async list(commit, path) {
      const entry = await entryAt(commit, path);
      if (!entry || entry.mode !== MODE_TREE) return [];
      return [...(await treeEntries(history, entry.id)).keys()].sort();
    },
    async treeId(commit, path) {
      const entry = await entryAt(commit, path);
      return entry?.mode === MODE_TREE ? entry.id : undefined;
    },
  };
}

export type VcsOptions = {
  /**
   * Whether ref updates are logged in `.git/logs/` (git's reflog; default true). Run repositories
   * turn it off: a FilesApi has no append, so each line rewrites the whole reflog, most of the
   * bytes a commit writes (statewalker-root#687, decision 16). Nothing reads it.
   */
  reflog?: boolean;
  /**
   * The git layer's memory limits (statewalker-fsm#412): webrun-vcs's `MemoryProfile` for every
   * repository opened (the pack set's delta-base cache), its packs' delta search and a bundle's
   * import.
   * Durable Objects pass `DURABLE_OBJECT_MEMORY_PROFILE.vcs`; without it, webrun-vcs's defaults.
   */
  memory?: VcsMemoryProfile;
  /**
   * How a repository copied shallowly from another object fetches what it lacks there
   * (statewalker-fsm#491): a fetch for its promisor remote's URL. Without it such a copy reads
   * only what it holds.
   */
  remoteFetch?: RemoteFetch;
};

/**
 * An LFS object a file's pointer names is not in the repository's LFS store (statewalker-fsm#491):
 * git's lazy fetch does not cover LFS, so a copy that lacks it fails here, never reading the file
 * as empty.
 */
export class MissingLfsObjectError extends Error {
  constructor(
    readonly oid: string,
    readonly path: string,
  ) {
    super(`the LFS object ${oid} of ${path} is absent`);
    this.name = "MissingLfsObjectError";
  }
}

/** The run store's git layer on webrun-vcs. */
export function webrunVcs(options: VcsOptions = {}): RunVcs {
  return {
    open: (files, dir) => open(options, files, dir),
    read: (files, dir) => read(options, files, dir),
    worktree: (files, dir, link) => linkWorktree(options, files, dir, link),
    unlink: (files, dir) => unlinkWorktree(options, files, dir),
    bundle: (files, dir) => writeBundle(files, dir, options.memory),
    unbundle: (files, dir, bundle, lfs) => readBundle(files, dir, bundle, lfs, options.memory),
    archive: (format, files, archiveOptions) => writeArchive(format, files, archiveOptions),
    uploadPack: (files, dir, request, protocol) =>
      serveUploadPack(files, dir, request, protocol, options.memory),
    fetchShallow: (files, dir, source) => fetchShallow(files, dir, source),
    lfsObjects: (files, dir, oids) => lfsObjectsOf(files, dir, oids),
    lfsList: (files, dir) => lfsListOf(files, dir),
    async incomplete(files, dir) {
      const { repoDir } = await locate(files, dir);
      return (await readCopyRemote(files, repoDir)) !== undefined;
    },
    async completeSlice(files, dir, slice, lfs, sizes) {
      const { repoDir } = await locate(files, dir);
      return completeSlice(files, repoDir, options.remoteFetch, slice, lfs, sizes);
    },
    async finishCopy(files, dir) {
      const { repoDir } = await locate(files, dir);
      await finishCopy(files, repoDir);
    },
    async checkOut(files, dir, lfs) {
      const repo = await read(options, files, dir);
      const head = await repo?.head();
      if (!head) throw new Error(`${dir} has no commit to check out`);
      await putLfsObjects(files, dir, lfs);
      await checkOutHead(files, dir, head, options);
      return head;
    },
  };
}
