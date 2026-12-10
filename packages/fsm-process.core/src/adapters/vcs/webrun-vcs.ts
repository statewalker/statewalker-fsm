// The run store's git layer on webrun-vcs: each run folder is a git repository written through
// webrun-vcs's History API (blobs, trees, commits, refs), never the git CLI. A commit applies the
// changed paths to its parent's tree, loading and storing only the trees on their way, so the
// folders of untouched instances keep their tree ids. No index and no worktree are written: the
// run folder's files are the run's working state, read at each commit.
import type { History, TreeEntry } from "@statewalker/vcs-core";
import { createGitFilesBackend } from "@statewalker/vcs-store-files";
import type {
  CommitOptions,
  RunCommitInfo,
  RunFiles,
  RunRepository,
  RunVcs,
} from "../../history/index.ts";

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

async function open(files: RunFiles, dir: string): Promise<RunRepository> {
  const { history } = await createGitFilesBackend({
    files: scopedFiles(files, dir),
    create: true,
    defaultBranch: DEFAULT_BRANCH,
  });
  const base = `/${trimSlashes(dir)}`;

  const head = async (branch = DEFAULT_BRANCH) =>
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

  return {
    head,
    async commit(options: CommitOptions) {
      const branch = options.branch ?? DEFAULT_BRANCH;
      const parent = options.parent ?? (await head(branch));
      const changes: Changes = new Map();
      for (const path of options.paths) {
        const rel = trimSlashes(path);
        const full = `${base}/${rel}`;
        changes.set(rel, (await files.exists(full)) ? await readAll(files.read(full)) : null);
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
      const entry = await entryAt(commit, path);
      if (!entry || entry.mode === MODE_TREE) return undefined;
      const content = await history.blobs.load(entry.id);
      return content ? readAll(content) : undefined;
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
  return { open };
}
