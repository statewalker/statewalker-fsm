// PROTOTYPE (statewalker-root#780): a run store whose run folders are not on disk. Only each run
// folder's `.git` (and everything outside the run folders: the run index, archives) is written to
// the disk store under it. A run folder's other files live in an in-memory overlay until the next
// run commit, then only in git: a read goes overlay -> the run's HEAD tree. The history commits at
// every leaf entry when its store carries `gitOnly` (history.ts), taking the overlay whole.
import type { History, TreeEntry } from "@statewalker/vcs-core";
import { createGitFilesBackend } from "@statewalker/vcs-store-files";
import {
  createFilesLfsStore,
  LFS_POINTER_MAX_SIZE,
  parseLfsPointer,
} from "@statewalker/vcs-transport-lfs";
import { type FileInfo, listInPathOrder, normalizePath } from "@statewalker/webrun-files";
import { scopedFiles } from "../adapters/vcs/webrun-vcs.ts";
import { readWorktreeLink } from "../adapters/vcs/worktree-link.ts";
import type { RunFiles, RunStore } from "../core/index.ts";

const MODE_TREE = 0o040000;
const RUNS = "/runs/";

/** What the history needs from a git-only store (history.ts). */
export type GitOnlyControl = {
  /** Whether a run commit closes the log chunks it took (else a chunk blob is rewritten). */
  readonly closeChunks: boolean;
  /** The overlay's paths of a run (relative to its folder), to commit; a token for `committed`. */
  begin(run: string): { paths: string[]; token: unknown };
  /** The commit took the overlay as `begin` saw it: what did not change since leaves it. */
  committed(run: string, token: unknown): void;
};

/** The physical work under the overlay: what reaches the disk store. */
export type DiskWork = { writes: number; bytesWritten: number; reads: number; lists: number };

type Entry = { parts: Uint8Array[] | null; size: number; gen: number };

type RunOverlay = {
  files: Map<string, Entry>;
  /** Folders removed whole (relative paths): HEAD's content below them is hidden. */
  removed: Map<string, number>;
};
type Head = { commit: string | undefined; repo: Repo };

type Repo = { history: History; branch: string; repoDir: string };

const concat = (parts: Uint8Array[], size: number) => {
  if (parts.length === 1) return parts[0];
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
};

async function readAll(content: AsyncIterable<Uint8Array>): Promise<Uint8Array> {
  const parts: Uint8Array[] = [];
  let size = 0;
  for await (const part of content) {
    parts.push(part);
    size += part.length;
  }
  return concat(parts, size);
}

/** Splits a store path into a run folder and the path in it; undefined outside run folders and
 * for `.git`. */
function split(path: string): { dir: string; rel: string } | undefined {
  const p = normalizePath(path);
  if (!p.startsWith(RUNS)) return undefined;
  const rest = p.slice(RUNS.length);
  const slash = rest.indexOf("/");
  const run = slash < 0 ? rest : rest.slice(0, slash);
  if (!run || run.endsWith(".bundle")) return undefined;
  const rel = slash < 0 ? "" : rest.slice(slash + 1);
  if (rel === ".git" || rel.startsWith(".git/")) return undefined;
  return { dir: `${RUNS}${run}`, rel };
}

/**
 * A git-only run store over `disk` (the Node run store): run folders' files in git only.
 * `closeChunks`: false keeps a log chunk open across commits (its blob rewritten at each).
 */
export function gitOnlyRunStore(
  disk: RunStore,
  options: { closeChunks?: boolean; diskWork?: DiskWork } = {},
): RunStore & { gitOnly: GitOnlyControl } {
  const work = options.diskWork;
  const base: RunFiles = disk.files;
  const raw = disk.files as unknown as Record<string, (...a: unknown[]) => unknown>;
  const overlays = new Map<string, RunOverlay>();
  let gen = 0;
  const EMPTY: RunOverlay = { files: new Map(), removed: new Map() };
  const peek = (dir: string) => overlays.get(dir) ?? EMPTY;
  const heads = new Map<string, Head>();
  const overlayOf = (dir: string) => {
    let o = overlays.get(dir);
    if (!o) {
      o = { files: new Map(), removed: new Map() };
      overlays.set(dir, o);
    }
    return o;
  };

  // Trees are immutable: their entries are cached by id.
  const treeCache = new Map<string, Map<string, TreeEntry>>();
  const TREES = 20_000;
  const treeEntries = async (history: History, id: string) => {
    let entries = treeCache.get(id);
    if (entries) return entries;
    entries = new Map();
    const loaded = await history.trees.load(id);
    if (loaded) for await (const e of loaded) entries.set(e.name, e);
    if (treeCache.size >= TREES) treeCache.clear();
    treeCache.set(id, entries);
    return entries;
  };

  const repos = new Map<string, Repo>();
  /** The repository and branch of a run folder, on the disk store; undefined before its first. */
  const repoOf = async (dir: string): Promise<Repo | undefined> => {
    // A repository being created (its .git made, HEAD not yet written) reads as none yet.
    const link = await readWorktreeLink(base, dir).catch(() => null);
    if (link === null) return undefined;
    const repoDir = link?.repoDir ?? dir;
    const branch = link?.branch ?? "main";
    const key = `${repoDir}#${branch}`;
    const known = repos.get(key);
    if (known) return known;
    if (!(await base.exists(`${repoDir}/.git/HEAD`))) return undefined;
    const { history } = await createGitFilesBackend({
      files: scopedFiles(base, repoDir),
      create: false,
      defaultBranch: "main",
      logAllRefUpdates: false,
    });
    const repo = { history, branch, repoDir };
    repos.set(key, repo);
    return repo;
  };
  const headOf = async (dir: string) => {
    const known = heads.get(dir);
    if (known) return known;
    const repo = await repoOf(dir);
    if (!repo) return undefined;
    const commit = (await repo.history.refs.resolve(`refs/heads/${repo.branch}`))?.objectId;
    const head = { commit, repo };
    heads.set(dir, head);
    return head;
  };
  /** The HEAD entry at `rel` of a run folder (its root tree for ""). */
  const headEntry = async (dir: string, rel: string) => {
    const head = await headOf(dir);
    if (!head?.commit) return undefined;
    const { history } = head.repo;
    const root = await history.commits.getTree(head.commit);
    if (!root) return undefined;
    let entry: TreeEntry = { name: "", mode: MODE_TREE, id: root };
    for (const name of rel.split("/").filter(Boolean)) {
      if (entry.mode !== MODE_TREE) return undefined;
      const next = (await treeEntries(history, entry.id)).get(name);
      if (!next) return undefined;
      entry = next;
    }
    return { entry, head };
  };
  const hiddenInHead = (o: RunOverlay, rel: string) => {
    for (const dir of o.removed.keys()) if (rel === dir || rel.startsWith(`${dir}/`)) return true;
    return false;
  };
  const headBytes = async (dir: string, rel: string): Promise<Uint8Array | undefined> => {
    const o = peek(dir);
    if (hiddenInHead(o, rel)) return undefined;
    const found = await headEntry(dir, rel);
    if (!found || found.entry.mode === MODE_TREE) return undefined;
    const { history, repoDir } = found.head.repo;
    const content = await history.blobs.load(found.entry.id);
    if (!content) return undefined;
    const blob = await readAll(content);
    if (blob.length <= LFS_POINTER_MAX_SIZE) {
      const pointer = parseLfsPointer(blob);
      if (pointer) {
        const lfs = createFilesLfsStore(
          scopedFiles(base, repoDir) as unknown as Parameters<typeof createFilesLfsStore>[0],
          ".git",
        );
        return readAll(lfs.read(pointer.oid));
      }
    }
    return blob;
  };

  /** The direct children of a run-folder path: overlay over HEAD. */
  const children = async (dir: string, rel: string): Promise<FileInfo[]> => {
    const o = peek(dir);
    const out = new Map<string, "file" | "directory">();
    if (!hiddenInHead(o, rel)) {
      const found = await headEntry(dir, rel);
      if (found && found.entry.mode === MODE_TREE) {
        for (const [name, e] of await treeEntries(found.head.repo.history, found.entry.id)) {
          const childRel = rel ? `${rel}/${name}` : name;
          if (hiddenInHead(o, childRel)) continue;
          out.set(name, e.mode === MODE_TREE ? "directory" : "file");
        }
      }
    }
    const prefix = rel ? `${rel}/` : "";
    for (const [path, entry] of o.files) {
      if (!path.startsWith(prefix)) continue;
      const rest = path.slice(prefix.length);
      const slash = rest.indexOf("/");
      if (slash < 0) {
        if (entry.parts === null) out.delete(rest);
        else out.set(rest, "file");
      } else if (entry.parts !== null) out.set(rest.slice(0, slash), "directory");
    }
    // A folder whose every file was removed in the overlay still shows: good enough here.
    if (!rel && (await base.exists(`${dir}/.git`))) out.set(".git", "directory");
    const at = rel ? `${dir}/${rel}` : dir;
    return [...out].map(([name, kind]) => ({ name, path: `${at}/${name}`, kind }) as FileInfo);
  };

  /** A `.git` path changed (not an object): the heads of its repository are read again. */
  const touchGit = (path: string) => {
    const p = normalizePath(path);
    const at = p.indexOf("/.git");
    if (at < 0 || p.includes("/.git/objects/") || p.includes("/.git/lfs/")) return;
    const repoDir = p.slice(0, at);
    if (p.includes("/.git/refs/")) {
      for (const [dir, head] of [...heads]) if (head.repo.repoDir === repoDir) heads.delete(dir);
      heads.delete(repoDir);
    } else {
      // A worktree link, HEAD or packed refs written: forget what was located.
      repos.clear();
      heads.clear();
    }
  };

  const exists = async (path: string): Promise<boolean> => {
    const s = split(path);
    if (!s) return base.exists(path);
    const o = peek(s.dir);
    if (!s.rel) return o.files.size > 0 || base.exists(s.dir);
    const own = o.files.get(s.rel);
    if (own) return own.parts !== null;
    const prefix = `${s.rel}/`;
    for (const [p, e] of o.files) if (e.parts !== null && p.startsWith(prefix)) return true;
    if (hiddenInHead(o, s.rel)) return false;
    return (await headEntry(s.dir, s.rel)) !== undefined;
  };

  const put = (dir: string, rel: string, parts: Uint8Array[] | null) => {
    const o = overlayOf(dir);
    const size = parts ? parts.reduce((n, p) => n + p.length, 0) : 0;
    o.files.set(rel, { parts, size, gen: ++gen });
  };

  const files: RunFiles = {
    async *read(path, opts) {
      const s = split(path);
      if (!s) {
        work && work.reads++;
        yield* base.read(path, opts);
        return;
      }
      const own = peek(s.dir).files.get(s.rel);
      let bytes: Uint8Array | undefined;
      if (own) {
        if (own.parts === null) return;
        bytes = concat(own.parts, own.size);
        if (own.parts.length > 1) own.parts = [bytes];
      } else bytes = await headBytes(s.dir, s.rel);
      if (!bytes) return;
      const start = opts?.start ?? 0;
      const end = opts?.length !== undefined ? start + opts.length : bytes.length;
      const slice = bytes.subarray(Math.min(start, bytes.length), Math.min(end, bytes.length));
      if (slice.length) yield slice;
    },
    async write(path, content) {
      const s = split(path);
      if (!s) {
        const parts: Uint8Array[] = [];
        for await (const part of content) parts.push(part);
        if (work) {
          for (const part of parts) work.bytesWritten += part.length;
          work.writes++;
        }
        await base.write(path, parts);
        touchGit(path);
        return;
      }
      const parts: Uint8Array[] = [];
      for await (const part of content) parts.push(part);
      put(s.dir, s.rel, parts);
    },
    list(path, opts) {
      const p = normalizePath(path);
      const s = split(p);
      if (!s) {
        work && work.lists++;
        if (p === "/runs" || p === "/runs/") {
          // The run folders on disk (their .git) and those only in the overlay.
          return (async function* () {
            const seen = new Set<string>();
            for await (const e of base.list(p, { recursive: false })) {
              seen.add(e.path);
              yield e;
              if (opts?.recursive && e.kind === "directory") yield* files.list(e.path, opts);
            }
            for (const [dir, o] of overlays) {
              if (seen.has(dir) || !o.files.size) continue;
              yield { name: dir.slice(RUNS.length), path: dir, kind: "directory" as const };
              if (opts?.recursive) yield* files.list(dir, opts);
            }
          })();
        }
        return base.list(path, opts);
      }
      return listInPathOrder(
        p,
        (d) => {
          const ss = split(d);
          if (!ss) return [] as FileInfo[]; // .git below a run folder: not walked recursively.
          return children(ss.dir, ss.rel);
        },
        opts,
      );
    },
    exists,
    async remove(path) {
      const s = split(path);
      if (!s) {
        const removed = await base.remove(path);
        touchGit(path);
        return removed;
      }
      if (!s.rel) {
        // The whole run folder: its repository too.
        overlays.delete(s.dir);
        repos.clear();
        heads.clear();
        return base.remove(path);
      }
      const had = await exists(path);
      const o = overlayOf(s.dir);
      const found = hiddenInHead(o, s.rel) ? undefined : await headEntry(s.dir, s.rel);
      const prefix = `${s.rel}/`;
      for (const p of [...o.files.keys()]) if (p.startsWith(prefix)) o.files.delete(p);
      if (found?.entry.mode === MODE_TREE) {
        o.files.delete(s.rel);
        o.removed.set(s.rel, ++gen);
      } else if (found) put(s.dir, s.rel, null);
      else o.files.delete(s.rel);
      return had;
    },
  };
  // The rest of the FilesApi (mkdir, stats, move, copy, createExclusive) is used by webrun-vcs on
  // `.git` only: passed to the disk store, counted.
  const proxy = new Proxy(files as unknown as Record<string, unknown>, {
    get(target, prop) {
      if (typeof prop === "string" && prop in target) return target[prop];
      const value = raw[prop as string];
      if (typeof value !== "function") return value;
      return async (...args: unknown[]) => {
        if (prop === "createExclusive" || prop === "move" || prop === "copy") {
          if (work) work.writes++;
          const content = args[1];
          if (work && content instanceof Uint8Array) work.bytesWritten += content.length;
          const result = await value.apply(disk.files, args);
          for (const a of args.slice(0, 2)) if (typeof a === "string") touchGit(a);
          return result;
        }
        return value.apply(disk.files, args);
      };
    },
  }) as unknown as RunFiles;

  const control: GitOnlyControl = {
    closeChunks: options.closeChunks ?? true,
    begin(run) {
      const o = overlayOf(`${RUNS}${run}`);
      const seen = new Map<string, number>();
      for (const [p, e] of o.files) seen.set(p, e.gen);
      for (const [p, g] of o.removed) seen.set(`\0${p}`, g);
      return { paths: [...o.files.keys(), ...o.removed.keys()], token: seen };
    },
    committed(run, token) {
      const o = overlayOf(`${RUNS}${run}`);
      for (const [p, g] of token as Map<string, number>) {
        if (p.startsWith("\0")) {
          if (o.removed.get(p.slice(1)) === g) o.removed.delete(p.slice(1));
        } else if (o.files.get(p)?.gen === g) o.files.delete(p);
      }
    },
  };

  return {
    files: proxy,
    gitOnly: control,
    async append(path, bytes) {
      const s = split(path);
      if (!s) {
        if (!disk.append) throw new Error("no append");
        return disk.append(path, bytes);
      }
      const o = overlayOf(s.dir);
      const own = o.files.get(s.rel);
      if (own && own.parts !== null) {
        own.parts.push(bytes);
        own.size += bytes.length;
        own.gen = ++gen;
        return;
      }
      // A chunk only in HEAD (kept open across a commit): its blob is read back to grow it.
      const before = own ? undefined : await headBytes(s.dir, s.rel);
      put(s.dir, s.rel, before ? [before, bytes] : [bytes]);
    },
  };
}
