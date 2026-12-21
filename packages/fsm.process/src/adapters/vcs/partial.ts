// PROTOTYPE (statewalker/statewalker-fsm#415, "partial clone, blobs lazy"): never merged.
//
// The original's run repository served over git's smart HTTP protocol v2 (upload-pack with
// `uploadpack.allowFilter`), and the alternative's copy made as a partial clone of it: every
// commit and tree fetched eagerly (`filter=blob:none`), the blobs the restart reads fetched by id
// in one more batch, every other blob fetched lazily from the original when first read (the
// copy's object store gets a promisor fetcher), and LFS objects fetched by oid when first read.
//
// The marker `.git/fsm-promisor.json` ({url}) makes a repository a partial clone: every backend
// the vcs opens over it installs the fetcher (`attachPromisor`), with the transport the vcs's
// `remote` option gives for the url (a run object: a fetch to the original's object stub).
import { type History, historyWithoutLazyFetch } from "@statewalker/vcs-core";
import { createGitFilesBackend } from "@statewalker/vcs-store-files";
import {
  createRepositoryFacade,
  createTransportRefStore,
  fetch as gitFetch,
  fetchPromisedObjects,
  fetchRequestToHttpRequest,
  type HttpServerOptions,
  handleInfoRefs,
  handleInfoRefsV2,
  handleUploadPackV2,
  httpResponseToFetchResponse,
  isProtocolV2Request,
  openHttpConnection,
} from "@statewalker/vcs-transport";
import { createFilesLfsStore, parseLfsPointer } from "@statewalker/vcs-transport-lfs";
import type { RunFiles } from "../../history/index.ts";
import { DEFAULT_BRANCH } from "./default-branch.ts";
import { scopedFiles } from "./webrun-vcs.ts";
import { readWorktreeLink } from "./worktree-link.ts";

/** A transport to a remote: one HTTP exchange (a subrequest to another object). */
export type FetchImpl = (request: Request) => Promise<Response>;
/** The transport to a promisor remote's url, when the host has one. */
export type PromisorMarker = { url: string; actor?: unknown };
export type RemoteOf = (marker: PromisorMarker) => FetchImpl | undefined;

export const PROMISOR_MARKER = ".git/fsm-promisor.json";

/** What the prototype counts (one isolate: every object's counters together). */
export type PartialStats = {
  /** Lazy fetches of absent blobs (each one fetch: 2 subrequests). */
  lazyFetches: number;
  lazyObjects: number;
  lazyMs: number;
  prefetches: number;
  prefetchObjects: number;
  lfsFetches: number;
  lfsBytes: number;
  /** Bytes the server sent over the git and LFS routes, and requests it answered. */
  servedBytes: number;
  servedRequests: number;
  /** Subrequests the client made (git and LFS), and the bytes they brought. */
  subrequests: number;
  receivedBytes: number;
  /** Clone: the pack's objects and bytes. */
  clonePackObjects: number;
  clonePackBytes: number;
  prefetchPackBytes: number;
  lazyPackBytes: number;
  /** The longest exchange, from the request to the body's end: served, and as the client saw it. */
  servedMaxMs: number;
  subrequestMaxMs: number;
};

const g = globalThis as unknown as { __proto415?: PartialStats };
export function partialStats(): PartialStats {
  g.__proto415 ??= {
    lazyFetches: 0,
    lazyObjects: 0,
    lazyMs: 0,
    prefetches: 0,
    prefetchObjects: 0,
    lfsFetches: 0,
    lfsBytes: 0,
    servedBytes: 0,
    servedRequests: 0,
    subrequests: 0,
    receivedBytes: 0,
    clonePackObjects: 0,
    clonePackBytes: 0,
    prefetchPackBytes: 0,
    lazyPackBytes: 0,
    servedMaxMs: 0,
    subrequestMaxMs: 0,
  };
  return g.__proto415;
}
export function resetPartialStats() {
  g.__proto415 = undefined;
  return partialStats();
}

/** A body counted as it is read. */
function counted(
  response: Response,
  count: (n: number) => void,
  done?: () => void,
): Response {
  if (!response.body) {
    done?.();
    return response;
  }
  const reader = response.body.getReader();
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { value, done: end } = await reader.read();
      if (end) {
        done?.();
        controller.close();
      }
      else {
        count(value.length);
        controller.enqueue(value);
      }
    },
    cancel(reason) {
      return reader.cancel(reason);
    },
  });
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

/** A transport whose exchanges are counted (subrequests, bytes received). */
export function countedFetch(fetchImpl: FetchImpl): FetchImpl {
  return async (request) => {
    const stats = partialStats();
    stats.subrequests++;
    const begin = Date.now();
    return counted(
      await fetchImpl(request),
      (n) => {
        stats.receivedBytes += n;
      },
      () => {
        stats.subrequestMaxMs = Math.max(stats.subrequestMaxMs, Date.now() - begin);
      },
    );
  };
}

const trim = (p: string) => p.replace(/^\/+|\/+$/g, "");

async function repoDirOf(files: RunFiles, dir: string) {
  const link = await readWorktreeLink(files, dir);
  return link?.repoDir ?? `/${trim(dir)}`;
}

const SERVER_OPTIONS: HttpServerOptions = {
  protocolV2: true,
  // uploadpack.allowFilter (blob:none, and any other filter)
  uploadPackFilter: { allowFilter: true },
  keepAliveMs: 0,
} as HttpServerOptions;

/**
 * Serves the run repository of the run folder `dir` over git's smart HTTP (v2 upload-pack, never
 * receive-pack): `sub` is the path after the repository's url (`info/refs`, `git-upload-pack`).
 * The objects are read without lazy fetch (an original that is itself a partial clone serves
 * only what it holds).
 */
export async function serveRunGit(
  files: RunFiles,
  dir: string,
  sub: string,
  request: Request,
): Promise<Response> {
  const begin = Date.now();
  const repoDir = await repoDirOf(files, dir);
  const backend = await createGitFilesBackend({
    files: scopedFiles(files, repoDir),
    create: false,
    logAllRefUpdates: false,
  });
  const repository = createRepositoryFacade({ history: backend.history });
  const refStore = createTransportRefStore(backend.history.refs);
  const http = fetchRequestToHttpRequest(request);
  let response: Response;
  if (sub === "info/refs") {
    response = httpResponseToFetchResponse(
      isProtocolV2Request(http, SERVER_OPTIONS)
        ? handleInfoRefsV2(SERVER_OPTIONS, repository)
        : await handleInfoRefs(refStore, SERVER_OPTIONS, repository),
    );
  } else if (sub === "git-upload-pack" && request.method === "POST") {
    response = httpResponseToFetchResponse(
      await handleUploadPackV2(http, repository, refStore, SERVER_OPTIONS),
    );
  } else {
    return new Response("not found", { status: 404 });
  }
  const stats = partialStats();
  stats.servedRequests++;
  return counted(
    response,
    (n) => {
      stats.servedBytes += n;
    },
    () => {
      stats.servedMaxMs = Math.max(stats.servedMaxMs, Date.now() - begin);
    },
  );
}

/** Serves one LFS object of the run folder `dir` by its oid (the restart's lazy LFS reads). */
export async function serveRunLfs(files: RunFiles, dir: string, oid: string): Promise<Response> {
  if (!/^[0-9a-f]{64}$/.test(oid)) return new Response("not an oid", { status: 400 });
  const repoDir = await repoDirOf(files, dir);
  const lfs = createFilesLfsStore(scopedFiles(files, repoDir) as never, ".git");
  const size = await lfs.size(oid);
  if (size === undefined) return new Response("no such LFS object", { status: 404 });
  const it = lfs.read(oid)[Symbol.asyncIterator]();
  const stats = partialStats();
  stats.servedRequests++;
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { value, done } = await it.next();
      if (done) controller.close();
      else {
        stats.servedBytes += value.length;
        controller.enqueue(value);
      }
    },
    async cancel() {
      await it.return?.();
    },
  });
  return new Response(body, {
    headers: { "content-type": "application/octet-stream", "content-length": String(size) },
  });
}

type Backend = Awaited<ReturnType<typeof createGitFilesBackend>>;

/** The promisor marker of a repository, when it is a partial clone. */
export async function readPromisorMarker(
  files: RunFiles,
  repoDir: string,
): Promise<PromisorMarker | undefined> {
  const path = `/${trim(repoDir)}/${PROMISOR_MARKER}`;
  if (!(await files.exists(path))) return undefined;
  const parts: Uint8Array[] = [];
  for await (const p of files.read(path)) parts.push(p);
  const text = new TextDecoder().decode(
    parts.length === 1 ? parts[0] : new Uint8Array(parts.flatMap((p) => [...p])),
  );
  return JSON.parse(text) as PromisorMarker;
}

/** One fetch of `ids` by id from the promisor remote at `url` (v2: info/refs, then fetch). */
async function fetchIds(
  history: History,
  url: string,
  fetchImpl: FetchImpl,
  ids: readonly string[],
): Promise<number> {
  const connection = await openHttpConnection({
    url,
    fetchImpl,
    protocolVersion: 2,
    gzipRequests: false,
  });
  try {
    const result = await fetchPromisedObjects(connection, {
      repository: createRepositoryFacade({ history: historyWithoutLazyFetch(history) }),
      ids,
      filter: "blob:none",
      url,
      // keep every pack (an object store of packs, never thousands of loose objects)
      unpackLimit: 1,
    });
    return result.packBytes;
  } finally {
    await (connection as { close?: () => Promise<void> }).close?.();
  }
}

/**
 * Installs the promisor fetcher on a backend opened over `repoDir` when it is a partial clone:
 * an absent object read is fetched from the original (one fetch, two subrequests), then read.
 */
export async function attachPromisor(
  files: RunFiles,
  repoDir: string,
  backend: Backend,
  remoteOf: RemoteOf | undefined,
): Promise<{ url: string; fetchImpl: FetchImpl } | undefined> {
  const marker = await readPromisorMarker(files, repoDir);
  if (!marker) return undefined;
  const fetchImpl = remoteOf?.(marker);
  const promisor = backend.objects.promisor;
  if (!promisor) throw new Error("this object store has no promisor");
  promisor.setFetcher({
    hasPromisorRemote: () => true,
    async fetch(ids) {
      if (!fetchImpl) return [...ids];
      const stats = partialStats();
      const begin = performance.now();
      stats.lazyFetches++;
      if ((globalThis as { __proto415Trace?: boolean }).__proto415Trace === true) console.log(`PROTO415 lazy ${ids.join(",")} ${new Error().stack?.split("\n").slice(2, 14).map((l) => l.trim().replace(/^at /, "")).join(" < ")}`);
      stats.lazyObjects += ids.length;
      stats.lazyPackBytes += await fetchIds(backend.history, marker.url, fetchImpl, ids);
      stats.lazyMs += performance.now() - begin;
      return [];
    },
  });
  return fetchImpl ? { url: marker.url, fetchImpl } : undefined;
}

/**
 * The LFS store of a partial clone: an object it lacks is fetched by oid from the original's
 * LFS route (`<url>/../lfs/<oid>`) when first asked for, streamed into the store.
 */
export function lazyLfs(
  lfs: ReturnType<typeof createFilesLfsStore>,
  remote: { url: string; fetchImpl: FetchImpl } | undefined,
): ReturnType<typeof createFilesLfsStore> {
  if (!remote) return lfs;
  const lfsUrl = remote.url.replace(/\/git$/, "/lfs");
  const ensure = async (oid: string) => {
    if ((await lfs.size(oid)) !== undefined) return;
    const response = await remote.fetchImpl(new Request(`${lfsUrl}/${oid}`));
    if (!response.ok || !response.body) {
      throw new Error(`the LFS object ${oid} from the original: ${response.status}`);
    }
    const stats = partialStats();
    stats.lfsFetches++;
    const reader = response.body.getReader();
    async function* content() {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) return;
        stats.lfsBytes += value.length;
        yield value;
      }
    }
    const put = await lfs.put(content(), { oid });
    if (!put.ok) throw new Error(`the LFS object ${oid}: ${put.reason}`);
  };
  return new Proxy(lfs, {
    get(target, key) {
      const value = Reflect.get(target, key, target);
      if (key === "size") {
        return async (oid: string) => {
          const known = await target.size(oid);
          if (known !== undefined) return known;
          await ensure(oid);
          return target.size(oid);
        };
      }
      if (key === "read") {
        return (oid: string, options?: unknown) =>
          (async function* () {
            await ensure(oid);
            yield* target.read(oid, options as never);
          })();
      }
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}

/**
 * A partial clone of the run repository at `url` into the run folder `dir` (empty or absent):
 * every branch, its commits and trees (`filter=blob:none`, one pack kept as a promisor pack),
 * then the marker. Resolves main's head and what came.
 */
export async function partialClone(
  files: RunFiles,
  dir: string,
  url: string,
  fetchImpl: FetchImpl,
  extra: Omit<PromisorMarker, "url"> = {},
): Promise<{ head: string; packObjects: number; packBytes: number }> {
  const scoped = scopedFiles(files, dir);
  const backend = await createGitFilesBackend({
    files: scoped,
    create: true,
    defaultBranch: DEFAULT_BRANCH,
    logAllRefUpdates: false,
  });
  const result = await gitFetch({
    url,
    fetchImpl,
    repository: createRepositoryFacade({ history: historyWithoutLazyFetch(backend.history) }),
    refStore: createTransportRefStore(backend.history.refs),
    refspecs: ["+refs/heads/*:refs/heads/*"],
    filter: "blob:none",
    tags: "none",
    keepPack: true,
    gzipRequests: false,
    updateHeadOk: true,
  } as Parameters<typeof gitFetch>[0]);
  await files.write(`/${trim(dir)}/${PROMISOR_MARKER}`, [
    new TextEncoder().encode(JSON.stringify({ ...extra, url })),
  ]);
  const head = (await backend.history.refs.resolve(`refs/heads/${DEFAULT_BRANCH}`))?.objectId;
  if (!head) throw new Error(`the partial clone of ${url} has no main`);
  const stats = partialStats();
  stats.clonePackObjects += result.packObjects;
  stats.clonePackBytes += result.packBytes;
  return { head, packObjects: result.packObjects, packBytes: result.packBytes };
}

const MODE_TREE = "40000";

/**
 * The blobs of `commits`' trees (every file of each), read without lazy fetch: the commits and
 * trees are here (the clone brought them). Resolves the absent ones.
 */
export async function absentBlobsOf(
  files: RunFiles,
  dir: string,
  commits: readonly string[],
  /** Single paths of other commits (head's run.json). */
  paths: Record<string, readonly string[]> = {},
): Promise<string[]> {
  const backend = await createGitFilesBackend({
    files: scopedFiles(files, dir),
    create: false,
    logAllRefUpdates: false,
  });
  const history = historyWithoutLazyFetch(backend.history);
  const seenTrees = new Set<string>();
  const blobs = new Set<string>();
  const walk = async (tree: string) => {
    if (seenTrees.has(tree)) return;
    seenTrees.add(tree);
    const entries = await history.trees.load(tree);
    if (!entries) return;
    for await (const e of entries) {
      if (String(e.mode.toString(8)) === MODE_TREE || e.mode === 0o040000) await walk(e.id);
      else blobs.add(e.id);
    }
  };
  for (const c of commits) {
    const tree = await history.commits.getTree(c);
    if (tree) await walk(tree);
  }
  for (const [c, list] of Object.entries(paths)) {
    for (const path of list) {
      let id = await history.commits.getTree(c);
      for (const name of path.split("/")) {
        const entry = id ? await history.trees.getEntry(id, name) : undefined;
        id = entry?.id;
      }
      if (id) blobs.add(id);
    }
  }
  const absent: string[] = [];
  for (const id of blobs) if (!(await backend.objects.has(id))) absent.push(id);
  return absent;
}

/** Fetches `ids` (absent blobs) by id in one batch from the promisor remote. */
export async function prefetchBlobs(
  files: RunFiles,
  dir: string,
  url: string,
  fetchImpl: FetchImpl,
  ids: readonly string[],
): Promise<number> {
  if (!ids.length) return 0;
  const backend = await createGitFilesBackend({
    files: scopedFiles(files, dir),
    create: false,
    logAllRefUpdates: false,
  });
  const stats = partialStats();
  stats.prefetches++;
  stats.prefetchObjects += ids.length;
  const bytes = await fetchIds(backend.history, url, fetchImpl, ids);
  stats.prefetchPackBytes += bytes;
  return bytes;
}

/** Whether a blob's bytes are an LFS pointer (its oid), for the prefetch's LFS list. */
export const lfsOidOf = (bytes: Uint8Array) => parseLfsPointer(bytes)?.oid;
