// A shallow copy completed slice by slice (statewalker-fsm#492): each slice recomputes what the
// copy lacks (measured at 23 ms for 216 absent blobs: no cursor is kept), then makes one fetch
// from the original, the first of:
//   1. commits below the shallow boundary: main deepened by `slice.commits`, without blobs;
//   2. the sizes of absent blobs not known yet (git v2 `object-info`);
//   3. absent blobs, at most `slice.bytes` of them by size (at least one);
//   4. absent LFS objects of the original, at most `slice.bytes` by size (at least one).
// Once nothing is absent, it says so; `finishCopy` then removes the shallow file and the promisor
// remote: the copy is a repository of its own.
import { historyWithoutLazyFetch } from "@statewalker/vcs-core";
import { createGitFilesBackend } from "@statewalker/vcs-store-files";
import {
  createRepositoryFacade,
  createTransportRefStore,
  fetchFromConnection,
  fetchObjectInfo,
  openHttpConnection,
} from "@statewalker/vcs-transport";
import { createFilesLfsStore } from "@statewalker/vcs-transport-lfs";
import type { CopyLfsSource, CopySlice, CopySliceResult, RunFiles } from "../../history/index.ts";
import { putLfsObjects } from "./bundle.ts";
import { DEFAULT_BRANCH_REF } from "./default-branch.ts";
import {
  clearCopyRemote,
  promisorFetcher,
  type RemoteFetch,
  readCopyRemote,
} from "./partial-copy.ts";
import { scopedFiles } from "./webrun-vcs.ts";

const MODE_TREE = 0o040000;
const BRANCHES = "refs/heads/";

/** At most `bytes` of `items` by size, in order; at least the first. */
function upTo<T>(items: T[], size: (item: T) => number, bytes: number): T[] {
  const out: T[] = [];
  let total = 0;
  for (const item of items) {
    if (out.length && total + size(item) > bytes) break;
    out.push(item);
    total += size(item);
  }
  return out;
}

/** One slice of the completion of the copy in `repoDir`. */
export async function completeSlice(
  files: RunFiles,
  repoDir: string,
  remoteFetch: RemoteFetch | undefined,
  slice: CopySlice,
  lfsSource: CopyLfsSource,
  sizes: Map<string, number>,
): Promise<CopySliceResult> {
  const remote = await readCopyRemote(files, repoDir);
  if (!remote) return { complete: true };
  if (!remoteFetch) throw new Error(`${repoDir} is a copy but nothing fetches its original`);
  const fetchImpl = remoteFetch(remote.url);
  const backend = await createGitFilesBackend({
    files: scopedFiles(files, repoDir),
    create: false,
    logAllRefUpdates: false,
  });
  const local = historyWithoutLazyFetch(backend.history);
  const repository = createRepositoryFacade({ history: local, hasPromisorRemote: () => true });
  const connect = () => openHttpConnection({ url: remote.url, fetchImpl, protocolVersion: 2 });
  const filter = remote.filter ? { filter: remote.filter } : {};

  // 1. Commits below the shallow boundary.
  const shallow = (await backend.history.refs.getShallow?.()) ?? [];
  if (shallow.length) {
    const connection = await connect();
    try {
      await fetchFromConnection(connection, {
        repository,
        refStore: createTransportRefStore(backend.history.refs),
        refspecs: [`+${DEFAULT_BRANCH_REF}:${DEFAULT_BRANCH_REF}`],
        depth: slice.commits,
        deepenRelative: true,
        ...filter,
        tags: "none",
      });
    } finally {
      await connection.close();
    }
    return { complete: false, did: "deepen", objects: shallow.length };
  }

  // What every branch reaches: each commit's tree, walked through what is here.
  const absent = new Set<string>();
  const trees = new Set<string>();
  const commits = new Set<string>();
  const heads: string[] = [];
  for await (const ref of backend.history.refs.list(BRANCHES)) {
    const id = (await backend.history.refs.resolve(ref.name))?.objectId;
    if (id) heads.push(id);
  }
  const walk = async (tree: string) => {
    if (trees.has(tree)) return;
    trees.add(tree);
    const entries = await local.trees.load(tree);
    if (!entries) throw new Error(`the tree ${tree} is absent from a copy without shallow commits`);
    for await (const entry of entries) {
      if (entry.mode === MODE_TREE) await walk(entry.id);
      else if (!absent.has(entry.id) && !(await local.blobs.has(entry.id))) absent.add(entry.id);
    }
  };
  for (const head of heads) {
    for (let id: string | undefined = head; id && !commits.has(id); ) {
      commits.add(id);
      const commit = await local.commits.load(id);
      if (!commit)
        throw new Error(`the commit ${id} is absent from a copy without shallow commits`);
      await walk(commit.tree);
      for (const parent of commit.parents.slice(1)) heads.push(parent);
      id = commit.parents[0];
    }
  }

  if (absent.size) {
    // 2. Their sizes, once.
    const unsized = [...absent].filter((id) => !sizes.has(id));
    if (unsized.length) {
      const connection = await connect();
      try {
        const answer = await fetchObjectInfo(connection, { ids: unsized, size: true });
        for (const entry of answer.objects) {
          if (entry.size !== undefined) sizes.set(entry.id, entry.size);
          else if (entry.missing) throw new Error(`the original has no object ${entry.id}`);
        }
      } finally {
        await connection.close();
      }
      return { complete: false, did: "sizes", objects: unsized.length };
    }
    // 3. Some of them, by id.
    const ids = upTo([...absent].sort(), (id) => sizes.get(id) ?? 0, slice.bytes);
    backend.objects.promisor?.setFetcher(promisorFetcher(backend, remote, fetchImpl));
    await backend.objects.promisor?.prefetch(ids);
    for (const id of ids) {
      if (!(await local.blobs.has(id))) throw new Error(`the original did not send ${id}`);
    }
    const bytes = ids.reduce((n, id) => n + (sizes.get(id) ?? 0), 0);
    return { complete: false, did: "fetch", objects: ids.length, bytes };
  }

  // 4. The original's LFS objects the copy lacks.
  const lfs = createFilesLfsStore(scopedFiles(files, repoDir) as never, ".git");
  const lacking: Array<{ oid: string; size: number }> = [];
  for (const object of await lfsSource.list()) {
    if ((await lfs.size(object.oid)) === undefined) lacking.push(object);
  }
  if (lacking.length) {
    const some = upTo(lacking, (o) => o.size, slice.bytes);
    await putLfsObjects(files, repoDir, await lfsSource.fetch(some.map((o) => o.oid)));
    const bytes = some.reduce((n, o) => n + o.size, 0);
    return { complete: false, did: "lfs", objects: some.length, bytes };
  }

  // Nothing is absent: the caller tells the original, then makes it a repository of its own
  // (`finishCopy`), so a notice that failed is given again at the next slice.
  return { complete: true };
}

/** A complete copy becomes a repository of its own: its shallow state and promisor remote go. */
export async function finishCopy(files: RunFiles, repoDir: string): Promise<void> {
  const backend = await createGitFilesBackend({
    files: scopedFiles(files, repoDir),
    create: false,
    logAllRefUpdates: false,
  });
  await backend.history.refs.setShallow?.([]);
  await clearCopyRemote(files, repoDir);
}
