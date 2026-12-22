// A git client of a run object's run repository (statewalker-fsm#490), in Node: a repository of
// its own in memory, fetching over smart HTTP from the test's workerd with vcs-transport.
import { createGitFilesBackend } from "@statewalker/vcs-store-files";
import {
  createRepositoryFacade,
  createTransportRefStore,
  fetchFromConnection,
  fetchPromisedObjects,
  openHttpConnection,
} from "@statewalker/vcs-transport";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import type { Workerd } from "./harness.ts";

/** `fetch` for a git client: each request dispatched to `workerd`, as `actor`. */
export function workerdFetch(workerd: Workerd, actor = "me") {
  const requests: string[] = [];
  const fetchImpl = async (request: Request): Promise<Response> => {
    const url = new URL(request.url);
    requests.push(`${request.method} ${url.pathname}${url.search}`);
    const headers = new Headers(request.headers);
    headers.set("x-actor", actor);
    const body = request.body ? new Uint8Array(await request.arrayBuffer()) : undefined;
    return (await workerd.mf.dispatchFetch(request.url, {
      method: request.method,
      headers: Object.fromEntries(headers),
      ...(body ? { body } : {}),
    })) as unknown as Response;
  };
  return { fetchImpl, requests };
}

/** An empty repository in memory, and what a test reads of it. */
export async function memoryRepository() {
  const backend = await createGitFilesBackend({ files: new MemFilesApi(), create: true });
  const repository = createRepositoryFacade({ history: backend.history });
  return {
    backend,
    repository,
    refStore: createTransportRefStore(backend.history.refs),
    /** The commit ids from `id` down its first parents, as far as the repository has them. */
    async firstParents(id: string): Promise<string[]> {
      const out: string[] = [];
      for (let at: string | undefined = id; at; ) {
        const commit = await backend.history.commits.load(at);
        if (!commit) break;
        out.push(at);
        at = commit.parents[0];
      }
      return out;
    },
    async hasBlob(id: string) {
      return backend.history.blobs.has(id);
    },
    /** The blob ids of a commit's tree, walked as far as the repository has its trees. */
    async blobsOf(commitId: string): Promise<string[]> {
      const commit = await backend.history.commits.load(commitId);
      if (!commit) return [];
      const out: string[] = [];
      const walk = async (treeId: string) => {
        const entries = await backend.history.trees.load(treeId);
        if (!entries) return;
        for await (const entry of entries) {
          if (entry.mode === 0o040000) await walk(entry.id);
          else out.push(entry.id);
        }
      };
      await walk(commit.tree);
      return out;
    },
  };
}

export type MemoryRepository = Awaited<ReturnType<typeof memoryRepository>>;

/** Opens a protocol v2 connection to `url` through `fetchImpl`. */
export const connectTo = (url: string, fetchImpl: (request: Request) => Promise<Response>) =>
  openHttpConnection({ url, fetchImpl, protocolVersion: 2 });

/** A fetch of `main` into `into` over `url`, with git's shallow and filter options. */
export async function fetchMain(
  into: MemoryRepository,
  url: string,
  fetchImpl: (request: Request) => Promise<Response>,
  options: { depth?: number; filter?: string } = {},
) {
  const connection = await connectTo(url, fetchImpl);
  try {
    return await fetchFromConnection(connection, {
      repository: into.repository,
      refStore: into.refStore,
      refspecs: ["+refs/heads/main:refs/remotes/origin/main"],
      ...(options.depth ? { depth: options.depth } : {}),
      ...(options.filter ? { filter: options.filter } : {}),
    });
  } finally {
    await connection.close();
  }
}

/** A fetch of objects by id into `into` (what a lazy fetch of a promisor remote asks). */
export async function fetchByIds(
  into: MemoryRepository,
  url: string,
  fetchImpl: (request: Request) => Promise<Response>,
  ids: string[],
) {
  const connection = await connectTo(url, fetchImpl);
  try {
    return await fetchPromisedObjects(connection, {
      repository: into.repository,
      ids,
      filter: "blob:none",
    });
  } finally {
    await connection.close();
  }
}
