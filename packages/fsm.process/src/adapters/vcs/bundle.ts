// Run archives as git bundles (statewalker-root#664), the one owner of their bytes: a git bundle
// v2 (`# v2 git bundle`, then one `<id> <ref>` line per ref, an empty line, then a pack) of every
// object reachable from the repository's branches, written with a delta search between the
// versions of each path (`deltaCandidates`). The branches are `HEAD` and every `refs/heads/*`
// (an alternative's included). Of an alternative's run folder (a linked worktree), its branch
// alone, as `main`, with every commit it shares with its original: a repository of its own that
// reloads alone (statewalker-fsm#458). Native git reads it (`git bundle verify`, `git clone`). Decided on
// #664 (the human approved the recommended format, 2026-12-10). Git LFS objects go beside the
// bundle, each streamed from the LFS store (statewalker-fsm#411): they are never turned into git
// blobs. Bundles of before #411 carried them in the pack as extra blobs named by
// `refs/lfs/<sha256>` lines; those still load.
import { importPack, listObjects, writePack } from "@statewalker/vcs-core";
import { createGitFilesBackend } from "@statewalker/vcs-store-files";
import { createFilesLfsStore } from "@statewalker/vcs-transport-lfs";
import type { RunBundle, RunFiles, RunLfsObject } from "../../history/index.ts";
import { utf8Decode } from "../../history/index.ts";
import { DEFAULT_BRANCH, DEFAULT_BRANCH_REF } from "./default-branch.ts";
import {
  backendMemoryOptions,
  bundleImportOptions,
  bundleWriteOptions,
  type VcsMemoryProfile,
} from "./memory.ts";
import { packsSeen, retryingAfterRepack } from "./open-packs.ts";
import { scopedFiles, type VcsOptions, webrunVcs } from "./webrun-vcs.ts";
import { readWorktreeLink } from "./worktree-link.ts";

const SIGNATURE = "# v2 git bundle";
const LFS_REF = "refs/lfs/";
const BRANCH_REF = "refs/heads/";
const ATTRIBUTES = ".gitattributes";

const encoder = new TextEncoder();

/** Every file below `dir` of `files`, as paths relative to it. */
async function filesBelow(files: RunFiles, dir: string): Promise<string[]> {
  const out: string[] = [];
  if (!(await files.exists(dir))) return out;
  for await (const entry of files.list(dir, { recursive: true })) {
    if (entry.kind === "file") out.push(entry.path.slice(dir.length + 1));
  }
  return out.sort();
}

type Listed = { id: string; type?: "blob" | "commit" | "tree" | "tag"; path?: string };

/** A 32-bit FNV-1a hash of a path. */
function pathHash(path: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < path.length; i++) {
    h ^= path.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/**
 * The objects of a bundle as its delta search takes them (statewalker-fsm#230): a blob's name
 * hash is its whole path's, so only the versions of one path are compared (git's hash of a
 * path's last characters puts every log chunk side by side, and one chunk is no base for
 * another), and a path with one version is not searched at all.
 */
export function deltaCandidates<T extends Listed>(
  listed: readonly T[],
): Array<T & { nameHash?: number; noDelta?: boolean }> {
  const versions = new Map<string, number>();
  for (const o of listed) {
    if (o.type === "blob" && o.path) versions.set(o.path, (versions.get(o.path) ?? 0) + 1);
  }
  return listed.map((o) => {
    if (o.type !== "blob" || !o.path) return o;
    if (versions.get(o.path) === 1) return { ...o, noDelta: true };
    return { ...o, nameHash: pathHash(o.path) };
  });
}

/**
 * The bundle of the repository in the run folder `dir`, and its LFS objects; throws when it has
 * no commit. The refs, the objects and the LFS objects are listed now (the bundle's moment); the
 * header, then the pack, are written as the stream is read, then each LFS object's bytes as its
 * entry is (statewalker-fsm#410, #411: nothing is held, the repository gains nothing). `memory`
 * bounds its delta search and the repository's pack reads (statewalker-fsm#412).
 */
export async function writeBundle(
  files: RunFiles,
  dir: string,
  memory?: VcsMemoryProfile,
): Promise<RunBundle> {
  // An alternative's folder: its branch of the repository it links to.
  const link = await readWorktreeLink(files, dir);
  const repoDir = link?.repoDir ?? dir;
  const scoped = scopedFiles(files, repoDir);
  // Before the backend scans its packs: a repack counted meanwhile is one it may not have seen.
  const seen = packsSeen();
  const backend = await createGitFilesBackend({
    files: scoped,
    create: false,
    logAllRefUpdates: false,
    ...backendMemoryOptions(memory),
  });
  const { history, packs } = backend;
  // An object a repack moves into a new pack while the bundle is made is looked up again there.
  const objects = retryingAfterRepack(backend.objects, packs, seen);
  const refs: Array<[string, string]> = [];
  if (link) {
    const resolved = await history.refs.resolve(`${BRANCH_REF}${link.branch}`);
    if (resolved?.objectId) refs.push([DEFAULT_BRANCH_REF, resolved.objectId]);
  } else {
    for await (const ref of history.refs.list(BRANCH_REF)) {
      const resolved = await history.refs.resolve(ref.name);
      if (resolved?.objectId) refs.push([ref.name, resolved.objectId]);
    }
  }
  refs.sort(([a], [b]) => (a < b ? -1 : 1));
  const main = refs.find(([name]) => name === DEFAULT_BRANCH_REF)?.[1];
  if (!main) throw new Error(`${dir} has no commits on main`);
  const listed: Listed[] = [];
  for await (const o of listObjects(objects, { wants: refs.map(([, id]) => id) })) listed.push(o);
  const lfs = createFilesLfsStore(scoped as never, ".git");
  // Of an alternative: every LFS object of the repository (its inherited log can name any of the
  // original's content refs from before the point).
  const lfsDir = `/${repoDir.replace(/^\/+|\/+$/g, "")}/.git/lfs/objects`;
  const oids = (await filesBelow(files, lfsDir)).map((path) => path.split("/").pop() as string);
  const lines = [["HEAD", main] as [string, string], ...refs].map(([name, id]) => `${id} ${name}`);
  const header = encoder.encode(`${SIGNATURE}\n${lines.join("\n")}\n\n`);
  return {
    head: main,
    bundle: (async function* () {
      yield header;
      yield* writePack(objects, deltaCandidates(listed), { packs, ...bundleWriteOptions(memory) });
    })(),
    lfs: (async function* (): AsyncGenerator<RunLfsObject> {
      for (const oid of oids) {
        const size = await lfs.size(oid);
        if (size === undefined) throw new Error(`the LFS object ${oid} is gone`);
        yield { oid, size, content: lfs.read(oid) };
      }
    })(),
  };
}

/** The largest bundle header read (its refs): a run's branches and LFS objects. */
const MAX_HEADER = 16 * 1024 * 1024;

/**
 * A bundle's refs and pack, read from its stream: the header up to its empty line, then the rest
 * as the pack, read as it is iterated. Throws when it is not a v2 bundle without prerequisites.
 */
export async function parseBundle(
  bundle: AsyncIterable<Uint8Array> | Iterable<Uint8Array>,
): Promise<{
  refs: Map<string, string>;
  pack: AsyncIterable<Uint8Array>;
  /** Lets the bundle's stream go when the pack is left unread. */
  close(): Promise<void>;
}> {
  const it = (
    Symbol.asyncIterator in bundle
      ? bundle[Symbol.asyncIterator]()
      : (async function* () {
          yield* bundle;
        })()
  ) as AsyncIterator<Uint8Array>;
  let head = new Uint8Array(0);
  let end = -1;
  while (end < 0) {
    const next = await it.next();
    if (next.done) break;
    const from = Math.max(head.length - 1, 0);
    const grown = new Uint8Array(head.length + next.value.length);
    grown.set(head);
    grown.set(next.value, head.length);
    head = grown;
    for (let i = from; i + 1 < head.length; i++) {
      if (head[i] === 10 && head[i + 1] === 10) {
        end = i;
        break;
      }
    }
    if (end < 0 && head.length > MAX_HEADER) break;
  }
  if (end < 0) {
    await it.return?.();
    throw new Error("not a git bundle: no end of header");
  }
  const [signature, ...lines] = utf8Decode(head.subarray(0, end)).split("\n");
  const refs = new Map<string, string>();
  try {
    if (signature !== SIGNATURE) throw new Error(`not a git bundle v2: ${signature}`);
    for (const line of lines) {
      if (line.startsWith("-")) throw new Error("a bundle with prerequisites is not a run archive");
      const space = line.indexOf(" ");
      refs.set(line.slice(space + 1), line.slice(0, space));
    }
  } catch (error) {
    await it.return?.();
    throw error;
  }
  const rest = head.slice(end + 2);
  async function* pack() {
    try {
      if (rest.length) yield rest;
      for (let next = await it.next(); !next.done; next = await it.next()) yield next.value;
    } finally {
      await it.return?.();
    }
  }
  return {
    refs,
    pack: pack(),
    close: async () => {
      await it.return?.();
    },
  };
}

/**
 * Loads a bundle, read as it comes, into the run folder `dir` (empty or absent): its objects, its
 * branches, its LFS objects, then the files of main's head written back into the folder (the run's working state).
 * Resolves main's head.
 */
export async function readBundle(
  files: RunFiles,
  dir: string,
  bundle: AsyncIterable<Uint8Array> | Iterable<Uint8Array>,
  lfsObjects: AsyncIterable<RunLfsObject> | Iterable<RunLfsObject> = [],
  memory?: VcsMemoryProfile,
): Promise<string> {
  const { refs, pack, close } = await parseBundle(bundle);
  const head = refs.get(DEFAULT_BRANCH_REF);
  if (!head) {
    await close();
    throw new Error("the bundle has no main branch");
  }
  const scoped = scopedFiles(files, dir);
  const { history, objects, packs } = await createGitFilesBackend({
    files: scoped,
    create: true,
    defaultBranch: DEFAULT_BRANCH,
    logAllRefUpdates: false,
    ...backendMemoryOptions(memory),
  });
  // The pack goes into index-pack as it comes (spooled to the run store, indexed from there).
  try {
    await importPack(objects, pack, { packs, ...bundleImportOptions(memory) });
  } finally {
    await close();
  }
  const lfs = createFilesLfsStore(scoped as never, ".git");
  for (const [name, id] of refs) {
    if (name.startsWith(BRANCH_REF)) await history.refs.set(name, id);
    if (!name.startsWith(LFS_REF)) continue;
    // A bundle of before #411: the LFS object is a blob of the pack, streamed from it.
    const content = (await history.blobs.load(id)) as AsyncIterable<Uint8Array>;
    const put = await lfs.put(content, { oid: name.slice(LFS_REF.length) });
    if (!put.ok) throw new Error(`the LFS object ${name}: ${put.reason}`);
  }
  // The LFS objects beside the bundle, each streamed into the LFS store (hashed on the way).
  await putLfsObjects(files, dir, lfsObjects);
  await checkOutHead(files, dir, head, { reflog: false, ...(memory ? { memory } : {}) });
  return head;
}

/** Every LFS object of the repository of `dir` (linked or not), with its size. */
export async function lfsListOf(
  files: RunFiles,
  dir: string,
): Promise<Array<{ oid: string; size: number }>> {
  const link = await readWorktreeLink(files, dir);
  const repoDir = link?.repoDir ?? dir;
  const lfs = createFilesLfsStore(scopedFiles(files, repoDir) as never, ".git");
  const lfsDir = `/${repoDir.replace(/^\/+|\/+$/g, "")}/.git/lfs/objects`;
  const out: Array<{ oid: string; size: number }> = [];
  for (const path of await filesBelow(files, lfsDir)) {
    const oid = path.split("/").pop() as string;
    const size = await lfs.size(oid);
    if (size !== undefined) out.push({ oid, size });
  }
  return out;
}

/** The LFS objects `oids` of the repository of `dir` (linked or not), each streamed; absent: throws. */
export async function* lfsObjectsOf(
  files: RunFiles,
  dir: string,
  oids: readonly string[],
): AsyncGenerator<RunLfsObject> {
  const link = await readWorktreeLink(files, dir);
  const lfs = createFilesLfsStore(scopedFiles(files, link?.repoDir ?? dir) as never, ".git");
  for (const oid of oids) {
    const size = await lfs.size(oid);
    if (size === undefined) throw new Error(`the LFS object ${oid} is gone`);
    yield { oid, size, content: lfs.read(oid) };
  }
}

/** LFS objects into the LFS store of the repository of `dir`, each streamed (hashed on the way). */
export async function putLfsObjects(
  files: RunFiles,
  dir: string,
  objects: AsyncIterable<RunLfsObject> | Iterable<RunLfsObject>,
): Promise<void> {
  const lfs = createFilesLfsStore(scopedFiles(files, dir) as never, ".git");
  for await (const { oid, size, content } of objects) {
    const put = await lfs.put(content, { oid, ...(size !== undefined ? { size } : {}) });
    if (!put.ok) throw new Error(`the LFS object ${oid}: ${put.reason}`);
  }
}

/**
 * The working state of `dir`: `head`'s files written, LFS files as their content (read through
 * their pointers; an absent LFS object fails it, statewalker-fsm#491), each streamed
 * (statewalker-fsm#413: a large file is never held).
 */
export async function checkOutHead(
  files: RunFiles,
  dir: string,
  head: string,
  options: VcsOptions = { reflog: false },
): Promise<void> {
  const repo = await webrunVcs(options).read(files, dir);
  if (!repo) throw new Error(`${dir} holds no repository to check out`);
  const base = `/${dir.replace(/^\/+|\/+$/g, "")}`;
  const walk = async (path: string) => {
    for (const name of await repo.list(head, path)) {
      const rel = path ? `${path}/${name}` : name;
      if (rel === ATTRIBUTES) continue;
      if (await repo.treeId(head, rel)) await walk(rel);
      else {
        const opened = await repo.open(head, rel);
        if (opened) await files.write(`${base}/${rel}`, opened.content);
      }
    }
  };
  await walk("");
}
