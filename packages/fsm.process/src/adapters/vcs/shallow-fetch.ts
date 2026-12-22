// A run repository copied shallowly from another object's git route (statewalker-fsm#491): main
// fetched down to the restart's parent commit without blobs, the copy marked as a partial clone of
// the original (partial-copy.ts), then the blobs of the head's and the parent's trees in one batch
// (the checkout reads the head's files, the restart the parent's). Anything else is fetched when
// it is read.
import { historyWithoutLazyFetch } from "@statewalker/vcs-core";
import { createGitFilesBackend } from "@statewalker/vcs-store-files";
import {
  createRepositoryFacade,
  createTransportRefStore,
  fetchFromConnection,
  openHttpConnection,
} from "@statewalker/vcs-transport";
import type { RunFiles, ShallowSource } from "../../history/index.ts";
import { DEFAULT_BRANCH, DEFAULT_BRANCH_REF } from "./default-branch.ts";
import { promisorFetcher, writeCopyRemote } from "./partial-copy.ts";
import { scopedFiles } from "./webrun-vcs.ts";

const MODE_TREE = 0o040000;

/**
 * The original's main moved between the point and the fetch (a running original committed): the
 * copy asked for `asked` and found `fetched`.
 */
export class OriginalMovedError extends Error {
  constructor(
    readonly asked: string,
    readonly fetched: string | undefined,
  ) {
    super(`the original's main moved: ${asked} asked, ${fetched ?? "none"} fetched`);
    this.name = "OriginalMovedError";
  }
}

/** Copies `source` into the empty or absent run folder `dir`; resolves with the parent commit. */
export async function fetchShallow(
  files: RunFiles,
  dir: string,
  source: ShallowSource,
): Promise<string> {
  const backend = await createGitFilesBackend({
    files: scopedFiles(files, dir),
    create: true,
    defaultBranch: DEFAULT_BRANCH,
    logAllRefUpdates: false,
  });
  const remote = { url: source.url, filter: source.filter };
  await writeCopyRemote(files, dir, remote);
  backend.objects.promisor?.setFetcher(promisorFetcher(backend, remote, source.fetch));
  // What is here, never fetched: the reads below look only at what the fetch brought.
  const local = historyWithoutLazyFetch(backend.history);
  const connection = await openHttpConnection({
    url: source.url,
    fetchImpl: source.fetch,
    protocolVersion: 2,
  });
  try {
    await fetchFromConnection(connection, {
      repository: createRepositoryFacade({ history: local, hasPromisorRemote: () => true }),
      refStore: createTransportRefStore(backend.history.refs),
      refspecs: [`+${DEFAULT_BRANCH_REF}:${DEFAULT_BRANCH_REF}`],
      depth: source.depth,
      filter: source.filter,
      tags: "none",
    });
  } finally {
    await connection.close();
  }
  const head = (await backend.history.refs.resolve(DEFAULT_BRANCH_REF))?.objectId;
  if (head !== source.head) throw new OriginalMovedError(source.head, head);
  // The parent: `depth` commits down main from the head (the head is the first).
  let parent = head;
  for (let n = 1; n < source.depth; n++) {
    const commit = await local.commits.load(parent);
    const next = commit?.parents[0];
    if (!next) throw new Error(`the shallow copy ends above its parent, at ${parent}`);
    parent = next;
  }
  const wanted = new Set<string>();
  const walk = async (tree: string) => {
    const entries = await local.trees.load(tree);
    if (!entries) throw new Error(`the tree ${tree} is not in the shallow copy`);
    for await (const entry of entries) {
      if (entry.mode === MODE_TREE) await walk(entry.id);
      else wanted.add(entry.id);
    }
  };
  for (const id of new Set([head, parent])) {
    const commit = await local.commits.load(id);
    if (!commit) throw new Error(`the commit ${id} is not in the shallow copy`);
    await walk(commit.tree);
  }
  const absent: string[] = [];
  for (const id of wanted) if (!(await local.blobs.has(id))) absent.push(id);
  if (absent.length) await backend.objects.promisor?.prefetch(absent);
  return parent;
}
