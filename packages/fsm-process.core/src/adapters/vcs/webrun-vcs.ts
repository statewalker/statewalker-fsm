// The run store's git layer on webrun-vcs: each run folder is a git repository written through
// webrun-vcs's History API (blobs, trees, commits, refs), never the git CLI. A commit applies the
// changed paths to its parent's tree, loading and storing only the trees on their way, so the
// folders of untouched instances keep their tree ids. No index and no worktree are written: the
// run folder's files are the run's working state, read at each commit.
import type { History, TreeEntry } from "@statewalker/vcs-core";
import { createGitFilesBackend } from "@statewalker/vcs-store-files";
import {
  createFilesLfsStore,
  createLfsPointer,
  formatLfsPointer,
  LFS_POINTER_MAX_SIZE,
  parseLfsPointer,
} from "@statewalker/vcs-transport-lfs";
import type {
  ByteRange,
  CommitOptions,
  OpenedBlob,
  RunCommitInfo,
  RunFiles,
  RunRepository,
  RunVcs,
} from "../../history/index.ts";

/** Files above this size (1 MiB) are committed as Git LFS pointers. */
export const LFS_THRESHOLD = 1024 * 1024;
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
const DEFAULT_BRANCH = "main";
const AUTHOR = { name: "fsm-process", email: "fsm-process@statewalker.com" };

type GitFiles = Parameters<typeof createGitFilesBackend>[0]["files"];

const trimSlashes = (path: string) => path.replace(/^\/+|\/+$/g, "");

/** A FilesApi seen from inside `dir` of another one: what webrun-vcs opens as the repository. */
function scopedFiles(files: RunFiles, dir: string): GitFiles {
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
const decoder = new TextDecoder();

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

/** `path` (relative or absolute) resolved from the folder `from`, `.` and `..` folded. */
function resolvePath(from: string, path: string): string {
  const parts = path.startsWith("/") ? [] : trimSlashes(from).split("/").filter(Boolean);
  for (const part of path.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return `/${parts.join("/")}`;
}

/** `to` relative to the folder `from` (both absolute FilesApi paths). */
function relativePath(from: string, to: string): string {
  const a = trimSlashes(from).split("/").filter(Boolean);
  const b = trimSlashes(to).split("/").filter(Boolean);
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return [...a.slice(i).map(() => ".."), ...b.slice(i)].join("/") || ".";
}

async function readFileText(files: RunFiles, path: string): Promise<string | undefined> {
  if (!(await files.exists(path))) return undefined;
  return decoder.decode(await readAll(files.read(path)));
}

/**
 * Where a run folder's git is: its own `.git` folder, or (a `.git` file, as git writes for a
 * linked worktree) the repository of another folder and the branch the worktree's HEAD names.
 */
async function locate(files: RunFiles, dir: string) {
  const base = `/${trimSlashes(dir)}`;
  const dotGit = `${base}/.git`;
  if (!(await files.exists(dotGit)) || (await files.exists(`${dotGit}/HEAD`))) {
    return { repoDir: base, branch: DEFAULT_BRANCH, linked: false };
  }
  const text = (await readFileText(files, dotGit)) ?? "";
  const m = /^gitdir: (.+)$/m.exec(text);
  if (!m) throw new Error(`${dotGit} is neither a git folder nor a gitdir file`);
  const admin = resolvePath(base, m[1].trim());
  const common = resolvePath(
    admin,
    ((await readFileText(files, `${admin}/commondir`)) ?? ".").trim(),
  );
  const head = ((await readFileText(files, `${admin}/HEAD`)) ?? "").trim();
  const ref = /^ref: refs\/heads\/(.+)$/.exec(head);
  if (!ref) throw new Error(`the worktree HEAD of ${base} names no branch: ${head}`);
  if (!common.endsWith("/.git")) throw new Error(`the common git folder ${common} is not a .git`);
  return { repoDir: common.slice(0, -"/.git".length) || "/", branch: ref[1], linked: true };
}

/**
 * Links the run folder `dir` to the repository of the run folder `repo` as a linked worktree
 * on `branch` (git's layout: `<repo>/.git/worktrees/<name>/{HEAD,commondir,gitdir}` and a
 * `<dir>/.git` file), every path relative, and locked so git never prunes it. The branch is
 * born by the first commit.
 */
async function linkWorktree(
  files: RunFiles,
  dir: string,
  options: { repo: string; branch: string; name: string },
): Promise<RunRepository> {
  const base = `/${trimSlashes(dir)}`;
  const repoBase = `/${trimSlashes(options.repo)}`;
  if (await files.exists(`${base}/.git`)) throw new Error(`${base} already has a .git`);
  const admin = `${repoBase}/.git/worktrees/${options.name}`;
  if (await files.exists(admin)) throw new Error(`worktree ${options.name} exists in ${repoBase}`);
  const put = (path: string, text: string) => files.write(path, [encoder.encode(text)]);
  await put(`${admin}/HEAD`, `ref: refs/heads/${options.branch}\n`);
  await put(`${admin}/commondir`, "../..\n");
  await put(`${admin}/gitdir`, `${relativePath(admin, `${base}/.git`)}\n`);
  await put(`${base}/.git`, `gitdir: ${relativePath(base, admin)}\n`);
  // Locked (`git worktree lock`): git's maintenance never prunes the link, whatever it makes of
  // its relative paths.
  await put(`${admin}/locked`, `an alternative run of the engine: its history lives here\n`);
  return open(files, dir);
}

async function open(files: RunFiles, dir: string): Promise<RunRepository> {
  const where = await locate(files, dir);
  const DEFAULT = where.branch;
  // Created only when absent: opening an existing repository rewrites neither config nor HEAD.
  const fresh = !(await files.exists(`${where.repoDir}/.git/HEAD`));
  const { history } = await createGitFilesBackend({
    files: scopedFiles(files, where.repoDir),
    create: fresh,
    defaultBranch: DEFAULT_BRANCH,
  });
  const base = `/${trimSlashes(dir)}`;

  const head = async (branch = DEFAULT) =>
    (await history.refs.resolve(`refs/heads/${branch}`))?.objectId;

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

  const blobAt = async (commit: string, path: string) => {
    const entry = await entryAt(commit, path);
    if (!entry || entry.mode === MODE_TREE) return undefined;
    const content = await history.blobs.load(entry.id);
    return content ? readAll(content) : undefined;
  };

  async function readText(commit: string, path: string) {
    const bytes = await blobAt(commit, path);
    return bytes ? decoder.decode(bytes) : undefined;
  }

  /** The LFS pointer a blob holds, when its path is marked filter=lfs at that commit. */
  async function pointerOf(commit: string, path: string, blob: Uint8Array) {
    if (blob.length > LFS_POINTER_MAX_SIZE) return undefined;
    const pointer = parseLfsPointer(blob);
    if (!pointer) return undefined;
    const { lfs: marked } = parseAttributes(await readText(commit, ATTRIBUTES));
    return marked.has(attributePattern(trimSlashes(path))) ? pointer : undefined;
  }

  return {
    branch: DEFAULT,
    head,
    async commit(options: CommitOptions) {
      const branch = options.branch ?? DEFAULT;
      const parent = options.parent ?? (await head(branch));
      const changes: Changes = new Map();
      const attributes = parseAttributes(parent ? await readText(parent, ATTRIBUTES) : undefined);
      let attributesChanged = false;
      for (const path of options.paths) {
        const rel = trimSlashes(path);
        const full = `${base}/${rel}`;
        let content = (await files.exists(full)) ? await readAll(files.read(full)) : null;
        const pattern = attributePattern(rel);
        if (content && content.length > LFS_THRESHOLD) {
          // The content goes to .git/lfs/objects; the blob is its pointer.
          const pointer = await createLfsPointer(content);
          const put = await lfs.put(content, pointer);
          if (!put.ok) throw new Error(`LFS object of ${rel}: ${put.reason}`);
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
    async read(commit, path) {
      const blob = await blobAt(commit, path);
      if (!blob) return undefined;
      const pointer = await pointerOf(commit, path, blob);
      return pointer ? readAll(lfs.read(pointer.oid)) : blob;
    },
    async open(commit, path, range: ByteRange = {}): Promise<OpenedBlob | undefined> {
      const blob = await blobAt(commit, path);
      if (!blob) return undefined;
      const start = Math.max(0, range.start ?? 0);
      const pointer = await pointerOf(commit, path, blob);
      if (pointer) {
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

/** The run store's git layer on webrun-vcs. */
export function webrunVcs(): RunVcs {
  return { open, worktree: linkWorktree };
}
