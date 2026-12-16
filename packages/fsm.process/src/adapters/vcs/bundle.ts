// Run archives as git bundles (statewalker-root#664), the one owner of their bytes: a git bundle
// v2 (`# v2 git bundle`, then one `<id> <ref>` line per ref, an empty line, then a pack) of every
// object reachable from the repository's branches, written with a delta search between the
// versions of each path (`deltaCandidates`). The branches are `HEAD` and every `refs/heads/*`
// (an alternative's included). Git LFS objects ride in the same pack as extra blobs named by
// `refs/lfs/<sha256>` lines, so one file holds the whole run, and native git still reads it (`git bundle verify`, `git clone`). Decided on #664 (the human
// approved the recommended format, 2026-12-10).
import { importPack, listObjects, writePack } from "@statewalker/vcs-core";
import { createGitFilesBackend } from "@statewalker/vcs-store-files";
import { createFilesLfsStore } from "@statewalker/vcs-transport-lfs";
import type { RunFiles } from "../../history/index.ts";
import { utf8Decode } from "../../history/index.ts";
import { DEFAULT_BRANCH, DEFAULT_BRANCH_REF } from "./default-branch.ts";
import { bundleImportOptions, bundleWriteOptions, type VcsMemoryProfile } from "./memory.ts";
import { scopedFiles, webrunVcs } from "./webrun-vcs.ts";

const SIGNATURE = "# v2 git bundle";
const LFS_REF = "refs/lfs/";
const BRANCH_REF = "refs/heads/";
const ATTRIBUTES = ".gitattributes";

const encoder = new TextEncoder();

async function readAll(content: AsyncIterable<Uint8Array> | Iterable<Uint8Array>) {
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

async function* once(bytes: Uint8Array) {
  yield bytes;
}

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
 * The bundle of the repository in the run folder `dir`; throws when it has no commit. `memory`
 * bounds its delta search (statewalker-fsm#412).
 */
export async function writeBundle(
  files: RunFiles,
  dir: string,
  memory?: VcsMemoryProfile,
): Promise<Uint8Array> {
  const scoped = scopedFiles(files, dir);
  const { history, objects, packs } = await createGitFilesBackend({
    files: scoped,
    create: false,
    logAllRefUpdates: false,
  });
  const refs: Array<[string, string]> = [];
  for await (const ref of history.refs.list(BRANCH_REF)) {
    const resolved = await history.refs.resolve(ref.name);
    if (resolved?.objectId) refs.push([ref.name, resolved.objectId]);
  }
  refs.sort(([a], [b]) => (a < b ? -1 : 1));
  const main = refs.find(([name]) => name === DEFAULT_BRANCH_REF)?.[1];
  if (!main) throw new Error(`${dir} has no commits on main`);
  const listed: Listed[] = [];
  for await (const o of listObjects(objects, { wants: refs.map(([, id]) => id) })) listed.push(o);
  const lfs = createFilesLfsStore(scoped as never, ".git");
  const lfsDir = `/${dir.replace(/^\/+|\/+$/g, "")}/.git/lfs/objects`;
  for (const path of await filesBelow(files, lfsDir)) {
    const oid = path.split("/").pop() as string;
    const id = await history.blobs.store([await readAll(lfs.read(oid))]);
    listed.push({ id, type: "blob", path: `lfs/${oid}` });
    refs.push([`${LFS_REF}${oid}`, id]);
  }
  const lines = [["HEAD", main] as [string, string], ...refs].map(([name, id]) => `${id} ${name}`);
  const header = encoder.encode(`${SIGNATURE}\n${lines.join("\n")}\n\n`);
  const pack = await readAll(
    writePack(objects, deltaCandidates(listed), { packs, ...bundleWriteOptions(memory) }),
  );
  const out = new Uint8Array(header.length + pack.length);
  out.set(header, 0);
  out.set(pack, header.length);
  return out;
}

/** A bundle's refs and pack; throws when it is not a v2 bundle without prerequisites. */
export function parseBundle(bytes: Uint8Array): { refs: Map<string, string>; pack: Uint8Array } {
  let end = 0;
  while (end + 1 < bytes.length && !(bytes[end] === 10 && bytes[end + 1] === 10)) end++;
  if (end + 1 >= bytes.length) throw new Error("not a git bundle: no end of header");
  const [signature, ...lines] = utf8Decode(bytes.subarray(0, end)).split("\n");
  if (signature !== SIGNATURE) throw new Error(`not a git bundle v2: ${signature}`);
  const refs = new Map<string, string>();
  for (const line of lines) {
    if (line.startsWith("-")) throw new Error("a bundle with prerequisites is not a run archive");
    const space = line.indexOf(" ");
    refs.set(line.slice(space + 1), line.slice(0, space));
  }
  return { refs, pack: bytes.subarray(end + 2) };
}

/**
 * Loads a bundle into the run folder `dir` (empty or absent): its objects, its branches, its LFS
 * objects, then the files of main's head written back into the folder (the run's working state).
 * Resolves main's head.
 */
export async function readBundle(
  files: RunFiles,
  dir: string,
  bytes: Uint8Array,
  memory?: VcsMemoryProfile,
): Promise<string> {
  const { refs, pack } = parseBundle(bytes);
  const head = refs.get(DEFAULT_BRANCH_REF);
  if (!head) throw new Error("the bundle has no main branch");
  const scoped = scopedFiles(files, dir);
  const { history, objects, packs } = await createGitFilesBackend({
    files: scoped,
    create: true,
    defaultBranch: DEFAULT_BRANCH,
    logAllRefUpdates: false,
  });
  await importPack(objects, once(pack), { packs, ...bundleImportOptions(memory) });
  const lfs = createFilesLfsStore(scoped as never, ".git");
  for (const [name, id] of refs) {
    if (name.startsWith(BRANCH_REF)) await history.refs.set(name, id);
    if (!name.startsWith(LFS_REF)) continue;
    const content = await readAll((await history.blobs.load(id)) as AsyncIterable<Uint8Array>);
    const put = await lfs.put(content, { oid: name.slice(LFS_REF.length), size: content.length });
    if (!put.ok) throw new Error(`the LFS object ${name}: ${put.reason}`);
  }
  // The working state: main's head files, LFS files as their content (read through the pointers).
  const repo = await webrunVcs({ reflog: false }).read(files, dir);
  if (!repo) throw new Error(`${dir} holds no repository after loading the bundle`);
  const base = `/${dir.replace(/^\/+|\/+$/g, "")}`;
  const walk = async (path: string) => {
    for (const name of await repo.list(head, path)) {
      const rel = path ? `${path}/${name}` : name;
      if (rel === ATTRIBUTES) continue;
      if (await repo.treeId(head, rel)) await walk(rel);
      else await files.write(`${base}/${rel}`, [(await repo.read(head, rel)) as Uint8Array]);
    }
  };
  await walk("");
  return head;
}
