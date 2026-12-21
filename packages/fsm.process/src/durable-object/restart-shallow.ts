// statewalker-fsm#415 prototype "shallow + lazy from the original's object" (throwaway, never
// merged). Restart from here across run objects without copying the original's whole repository:
//
// - the original's object serves its run repository over git's protocol (smart HTTP, protocol v2
//   upload-pack only) at `…/<run>/git/…`, and two small routes beside it: `…/<run>/point?at=`
//   (the commit at or before the stamp, the head, and how many commits from the head down to it)
//   and `…/<run>/working` (the run folder's working files, as today, and the LFS objects asked
//   for), each checked for `run.restore` as `…/<run>/bundle` is;
// - the alternative's object fetches the original's main shallowly (`depth` = the commits from the
//   head down to the restart's parent, `filter=blob:none`), prefetches the parent tree's blobs and
//   the head's run.json in one batch, fetches the parent tree's LFS objects with the working files,
//   and registers the original's object as its promisor remote: anything else a read needs later
//   is fetched lazily (vcs-core `ObjectPromisor`), one fetch per absent object unless prefetched.
import { createGitFilesBackend } from "@statewalker/vcs-store-files";
import {
  type PromisorFetcher,
  historyWithoutLazyFetch,
} from "@statewalker/vcs-core";
import { createFilesLfsStore, parseLfsPointer } from "@statewalker/vcs-transport-lfs";
import {
  fetchRequestToHttpRequest,
  handleInfoRefsV2,
  handleUploadPackV2,
  httpResponseToFetchResponse,
  createRepositoryFacade,
  createTransportRefStore,
  fetchFromConnection,
  fetchPromisedObjects,
  openHttpConnection,
} from "@statewalker/vcs-transport";
import { AccessDeniedError, type Actor, type Engine, runFolder } from "../core/index.ts";
import { readIndexEntry, type RunVcs } from "../history/index.ts";
import { commitStamp } from "../history/run-files.ts";
import { scopedFiles } from "../adapters/vcs/webrun-vcs.ts";
import { DEFAULT_BRANCH } from "../adapters/vcs/default-branch.ts";
import { type RunCopy, type RunCopyFile, UnknownRunError } from "../debug/index.ts";
import { decodeRunCopy, encodeRunCopy } from "./run-calls.ts";
import type { FetcherLike } from "./directory.ts";

type RunFiles = Engine["ports"]["runStore"]["files"];
type Backend = Awaited<ReturnType<typeof createGitFilesBackend>>;

/** The marker of a copy fetched shallowly: the original it lazily fetches from, and as whom. */
export const PROMISOR_MARKER = ".git/fsm-promisor.json";

/** What the prototype counts (one isolate: the objects of a local workerd share it). */
export type ShallowStats = {
  lazyFetches: number;
  lazyIds: number;
  lazyMs: number;
  lazyLog: Array<{
    ids: number;
    first: string;
    ms: number;
    ok: boolean;
    error?: string;
    phase?: string;
  }>;
  phase: string;
  requests: Array<{ what: string; ms: number; bytes: number }>;
  reads: Array<{ kind: string; op: string; id: string; repo: string }>;
  tracing: boolean;
};
export const shallowStats: ShallowStats = {
  lazyFetches: 0,
  lazyIds: 0,
  lazyMs: 0,
  lazyLog: [],
  requests: [],
  reads: [],
  tracing: false,
  phase: "",
};
export function resetShallowStats(tracing = false) {
  shallowStats.lazyFetches = 0;
  shallowStats.lazyIds = 0;
  shallowStats.lazyMs = 0;
  shallowStats.lazyLog = [];
  shallowStats.requests = [];
  shallowStats.reads = [];
  shallowStats.tracing = tracing;
  shallowStats.phase = "";
}

const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json" },
  });

const BASE = "https://run-object/runs";
const isOid = (s: string) => /^[0-9a-f]{40}$/.test(s);

/** A body counted as it is read: its bytes go to `done` at its end. */
function counted(body: ReadableStream<Uint8Array>, done: (bytes: number) => void) {
  let bytes = 0;
  return body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        bytes += chunk.length;
        controller.enqueue(chunk);
      },
      flush() {
        done(bytes);
      },
    }),
  );
}

/** The original's object as a fetch implementation (as `actor`), each request counted. */
export function objectFetch(
  object: FetcherLike,
  headers: Record<string, string>,
): (request: Request) => Promise<Response> {
  return async (request) => {
    const begin = performance.now();
    const what = new URL(request.url).pathname.split("/").slice(3).join("/");
    const merged = new Headers(request.headers);
    for (const [k, v] of Object.entries(headers)) merged.set(k, v);
    const body = request.body ? new Uint8Array(await request.arrayBuffer()) : undefined;
    const response = await object.fetch(request.url, {
      method: request.method,
      headers: merged,
      ...(body ? { body } : {}),
    });
    if (!response.body) {
      shallowStats.requests.push({ what, ms: performance.now() - begin, bytes: 0 });
      return response;
    }
    const stream = counted(response.body, (bytes) => {
      shallowStats.requests.push({ what, ms: performance.now() - begin, bytes });
    });
    return new Response(stream, { status: response.status, headers: response.headers });
  };
}

// ---------------------------------------------------------------------------------------------
// The original's object

/**
 * Answers `…/<run>/git/…`, `…/<run>/point` and `…/<run>/working` for `actor` (`run.restore`).
 * `rest` is the path after `…/<run>/`.
 */
export async function serveRunShallow(
  request: Request,
  { engine, actor, run, rest }: { engine: Engine; actor: Actor; run: string; rest: string },
): Promise<Response> {
  try {
    const files = engine.ports.runStore.files;
    const entry = await readIndexEntry(files, run);
    const folder = runFolder(run);
    if (!entry || !(await files.exists(`${folder}/.git/HEAD`))) throw new UnknownRunError(run);
    const target = { run, process: entry.process };
    if (!(await engine.allowed(actor, "run.restore", target))) {
      throw new AccessDeniedError(`${actor.kind}:${actor.id} may not run.restore on run ${run}`);
    }
    const backend = await createGitFilesBackend({
      files: scopedFiles(files, folder),
      create: false,
      logAllRefUpdates: false,
    });
    const url = new URL(request.url);
    if (rest === "point") {
      const at = url.searchParams.get("at") ?? "";
      const head = (await backend.history.refs.resolve(`refs/heads/${DEFAULT_BRANCH}`))?.objectId;
      let id = head;
      let depth = 0;
      while (id) {
        const commit = await backend.history.commits.load(id);
        if (!commit) break;
        depth++;
        if (commitStamp(commit.message) <= at) return json({ head, parent: id, depth });
        id = commit.parents[0];
      }
      return json({ error: `no commit at or before ${at}` }, 404);
    }
    if (rest === "working") {
      const asked = (url.searchParams.get("lfs") ?? "").split(",").filter(Boolean);
      const lfs = createFilesLfsStore(scopedFiles(files, folder) as never, ".git");
      async function* objects() {
        for (const oid of asked) {
          const size = await lfs.size(oid);
          if (size === undefined) continue;
          yield { oid, size, content: lfs.read(oid) };
        }
      }
      const paths: string[] = [];
      const only = url.searchParams.get("only");
      for await (const file of files.list(folder, { recursive: true })) {
        const path = file.path.slice(folder.length + 1);
        if (file.kind !== "file" || path === ".git" || path.startsWith(".git/")) continue;
        // `only=history`: the log, checkpoints and records, not the data files (an experiment).
        if (only === "history" && /\/data\//.test(path)) continue;
        if (only === "none") continue;
        paths.push(path);
      }
      async function* working(): AsyncGenerator<RunCopyFile> {
        for (const path of paths) yield { path, content: files.read(`${folder}/${path}`) };
      }
      async function* none(): AsyncGenerator<Uint8Array> {}
      const copy: RunCopy = { bundle: none(), lfs: objects(), working: working() };
      return new Response(encodeRunCopy(copy), {
        headers: { "content-type": "application/octet-stream" },
      });
    }
    if (rest.startsWith("git/")) {
      // upload-pack only: an alternative never pushes into its original.
      if (rest.endsWith("git-receive-pack") || url.searchParams.get("service") === "git-receive-pack") {
        return json({ error: "upload-pack only" }, 403);
      }
      const history = historyWithoutLazyFetch(backend.history);
      const repository = createRepositoryFacade({ history });
      const refStore = createTransportRefStore(backend.history.refs);
      // git's uploadpack.allowFilter: what a partial (blob:none) fetch needs; v2 only.
      const options = { protocolV2: true, uploadPackFilter: { allowFilter: true } };
      if (rest.endsWith("/info/refs")) {
        return httpResponseToFetchResponse(handleInfoRefsV2(options, repository));
      }
      if (rest.endsWith("/git-upload-pack")) {
        return httpResponseToFetchResponse(
          await handleUploadPackV2(fetchRequestToHttpRequest(request), repository, refStore, options),
        );
      }
    }
    return json({ error: `no ${rest}` }, 404);
  } catch (error) {
    const e = error as Error;
    return json({ error: { name: e.name, message: e.message } }, 500);
  }
}

// ---------------------------------------------------------------------------------------------
// The alternative's object

/** The promisor fetcher of a copy: one `fetchPromisedObjects` from the original per batch. */
export function promisorFetcher(
  backend: Backend,
  run: string,
  fetchImpl: (request: Request) => Promise<Response>,
): PromisorFetcher {
  return {
    hasPromisorRemote: () => true,
    async fetch(ids) {
      const begin = performance.now();
      shallowStats.lazyFetches++;
      shallowStats.lazyIds += ids.length;
      try {
        const connection = await openHttpConnection({
          url: `${BASE}/${encodeURIComponent(run)}/git`,
          fetchImpl,
          protocolVersion: 2,
        });
        try {
          await fetchPromisedObjects(connection, {
            repository: createRepositoryFacade({
              history: historyWithoutLazyFetch(backend.history),
              hasPromisorRemote: () => true,
            }),
            ids,
            filter: "blob:none",
          });
        } finally {
          await connection.close();
        }
        const ms = performance.now() - begin;
        shallowStats.lazyMs += ms;
        shallowStats.lazyLog.push({
          ids: ids.length,
          first: ids[0] ?? "",
          ms,
          ok: true,
          phase: shallowStats.phase,
        });
        return [];
      } catch (error) {
        const ms = performance.now() - begin;
        shallowStats.lazyMs += ms;
        shallowStats.lazyLog.push({
          ids: ids.length,
          first: ids[0] ?? "",
          ms,
          ok: false,
          phase: shallowStats.phase,
          error: String((error as Error).message ?? error),
        });
        return ids;
      }
    },
  };
}

/** The ids of the blobs of `tree` (recursively), and its LFS pointer paths' blobs. */
async function treeBlobs(backend: Backend, tree: string, out: Map<string, string>, prefix = "") {
  const entries = await historyWithoutLazyFetch(backend.history).trees.load(tree);
  if (!entries) throw new Error(`the tree ${tree} is not in the shallow copy`);
  for await (const e of entries) {
    const path = prefix ? `${prefix}/${e.name}` : e.name;
    if (e.mode === 0o040000) await treeBlobs(backend, e.id, out, path);
    else out.set(path, e.id);
  }
}

async function readAll(content: AsyncIterable<Uint8Array>) {
  const parts: Uint8Array[] = [];
  let n = 0;
  for await (const p of content) {
    parts.push(p);
    n += p.length;
  }
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

export type ShallowCopyOptions = {
  /** Whether the parent tree's blobs are prefetched in one batch (else each read fetches). */
  prefetch?: boolean;
  /** `history`: ship the log, checkpoints and records, not the data files. */
  working?: "all" | "history";
};

/**
 * The copy of `run` at `at` in the alternative's object (`files`, under the original's run
 * folder): shallow, without blobs, the parent tree's blobs prefetched, its LFS objects and the run
 * folder's working files beside, and the marker that makes later opens fetch lazily.
 */
export async function shallowCopy(
  files: RunFiles,
  run: string,
  at: string,
  fetchImpl: (request: Request) => Promise<Response>,
  actor: Actor,
  options: ShallowCopyOptions = {},
): Promise<{ head: string; parent: string; depth: number }> {
  const folder = runFolder(run);
  const base = `${BASE}/${encodeURIComponent(run)}`;
  const pointed = await fetchImpl(new Request(`${base}/point?at=${encodeURIComponent(at)}`));
  const point = (await pointed.json()) as {
    head: string;
    parent: string;
    depth: number;
    error?: unknown;
  };
  if (!pointed.ok) throw new Error(`point: ${JSON.stringify(point.error)}`);
  const backend = await createGitFilesBackend({
    files: scopedFiles(files, folder),
    create: true,
    defaultBranch: DEFAULT_BRANCH,
    logAllRefUpdates: false,
  });
  await files.write(`${folder}/${PROMISOR_MARKER}`, [
    new TextEncoder().encode(JSON.stringify({ run, actor })),
  ]);
  backend.objects.promisor?.setFetcher(promisorFetcher(backend, run, fetchImpl));
  const connection = await openHttpConnection({ url: `${base}/git`, fetchImpl, protocolVersion: 2 });
  try {
    await fetchFromConnection(connection, {
      repository: createRepositoryFacade({
        history: historyWithoutLazyFetch(backend.history),
        hasPromisorRemote: () => true,
      }),
      refStore: createTransportRefStore(backend.history.refs),
      refspecs: [`+refs/heads/${DEFAULT_BRANCH}:refs/heads/${DEFAULT_BRANCH}`],
      depth: point.depth,
      filter: "blob:none",
      tags: "none",
    });
  } finally {
    await connection.close();
  }
  // The parent tree's blobs and the head's run.json, in one batch (or left to lazy reads).
  const parent = await backend.history.commits.load(point.parent);
  const head = await backend.history.commits.load(point.head);
  if (!parent || !head) throw new Error("the shallow fetch brought neither the head nor the parent");
  const blobs = new Map<string, string>();
  await treeBlobs(backend, parent.tree, blobs);
  const headBlobs = new Map<string, string>();
  await treeBlobs(backend, head.tree, headBlobs);
  const wanted = new Set(blobs.values());
  const headRecord = headBlobs.get("run.json");
  if (headRecord) wanted.add(headRecord);
  const attributes = headBlobs.get(".gitattributes");
  if (attributes) wanted.add(attributes);
  shallowStats.phase = "prefetch";
  if (options.prefetch !== false) await backend.objects.promisor?.prefetch(wanted);
  // The parent tree's LFS objects (the pointers its .gitattributes marks filter=lfs), fetched with
  // the working files: the checkout (restartFrom's step 1) reads them all.
  shallowStats.phase = "lfs-pointers";
  const oids = new Set<string>();
  const attributesId = blobs.get(".gitattributes");
  const attributesBlob = attributesId ? await backend.history.blobs.load(attributesId) : undefined;
  const lfsPaths = new Set<string>();
  if (attributesBlob) {
    for (const line of new TextDecoder().decode(await readAll(attributesBlob)).split("\n")) {
      const m = /^\/(\S+) filter=lfs/.exec(line);
      if (m) lfsPaths.add(m[1]);
    }
  }
  for (const path of lfsPaths) {
    const id = blobs.get(path);
    const open = id ? await backend.history.blobs.load(id) : undefined;
    const pointer = open ? parseLfsPointer(await readAll(open)) : undefined;
    if (pointer) oids.add(pointer.oid);
  }
  shallowStats.phase = "working";
  const only = options.working === "history" ? "&only=history" : "";
  const response = await fetchImpl(
    new Request(`${base}/working?lfs=${[...oids].join(",")}${only}`, { method: "POST" }),
  );
  if (!response.ok || !response.body) throw new Error(`working: ${response.status}`);
  const copy = await decodeRunCopy(response.body);
  for await (const _ of copy.bundle) {
    // none
  }
  const lfs = createFilesLfsStore(scopedFiles(files, folder) as never, ".git");
  for await (const { oid, size, content } of copy.lfs ?? []) {
    const put = await lfs.put(content, { oid, ...(size !== undefined ? { size } : {}) });
    if (!put.ok) throw new Error(`the LFS object ${oid}: ${put.reason}`);
  }
  for await (const file of copy.working) {
    await files.write(`${folder}/${file.path}`, file.content);
  }
  shallowStats.phase = "restart";
  return point;
}

/**
 * The installPromisor hook of the run object's vcs: a repository with the marker fetches lazily
 * from its original's object (`objectOf(run)`), as the actor the marker names.
 */
export function promisorInstaller(
  files: () => RunFiles,
  objectOf: (run: string) => FetcherLike,
  actorHeaders: (actor: Actor) => Record<string, string>,
) {
  return async (backend: Backend, repoDir: string) => {
    if (!backend.objects.promisor || backend.objects.promisor.fetcher) return;
    const marker = `${repoDir}/${PROMISOR_MARKER}`;
    if (!(await files().exists(marker))) return;
    const { run, actor } = JSON.parse(
      new TextDecoder().decode(await readAll(files().read(marker))),
    ) as { run: string; actor: Actor };
    backend.objects.promisor.setFetcher(
      promisorFetcher(backend, run, objectFetch(objectOf(run), actorHeaders(actor))),
    );
  };
}

export type { RunVcs };

/**
 * Completes a copy fetched shallowly (what an archive of its alternative needs first): every
 * commit of its branches (their missing parents fetched lazily, each with its ancestry), every
 * tree and blob they reach that is absent, fetched in one batch (`prefetch`), the LFS objects
 * their pointers name, then the shallow file removed.
 */
export async function backfillCopy(
  files: RunFiles,
  run: string,
  fetchImpl: (request: Request) => Promise<Response>,
): Promise<{ commits: number; trees: number; blobs: number; missing: number; lfs: number }> {
  const folder = runFolder(run);
  const backend = await createGitFilesBackend({
    files: scopedFiles(files, folder),
    create: false,
    logAllRefUpdates: false,
  });
  backend.objects.promisor?.setFetcher(promisorFetcher(backend, run, fetchImpl));
  const commits = new Set<string>();
  const roots: string[] = [];
  // The alternatives' branches: what their archives hold (the original's own main is not theirs).
  for await (const ref of backend.history.refs.list("refs/heads/alternatives/")) {
    const id = (await backend.history.refs.resolve(ref.name))?.objectId;
    if (id) roots.push(id);
  }
  const trees = new Set<string>();
  const blobs = new Set<string>();
  while (roots.length) {
    const id = roots.pop() as string;
    if (commits.has(id)) continue;
    // lazily fetched when absent (the commit with its ancestry, without blobs)
    const commit = await backend.history.commits.load(id);
    if (!commit) throw new Error(`the commit ${id} could not be fetched`);
    commits.add(id);
    roots.push(...commit.parents);
    const walk = async (tree: string) => {
      if (trees.has(tree)) return;
      trees.add(tree);
      const entries = await backend.history.trees.load(tree);
      if (!entries) throw new Error(`the tree ${tree} could not be fetched`);
      for await (const e of entries) {
        if (e.mode === 0o040000) await walk(e.id);
        else blobs.add(e.id);
      }
    };
    await walk(commit.tree);
  }
  const missing: string[] = [];
  for (const id of blobs) if (!(await backend.objects.has(id))) missing.push(id);
  if (missing.length) await backend.objects.promisor?.prefetch(missing);
  // The LFS objects of every pointer the history holds.
  const lfs = createFilesLfsStore(scopedFiles(files, folder) as never, ".git");
  const oids: string[] = [];
  for (const id of blobs) {
    const content = await backend.history.blobs.load(id);
    if (!content) continue;
    const it = content[Symbol.asyncIterator]();
    const first = await it.next();
    await it.return?.();
    const head = first.done ? new Uint8Array(0) : first.value;
    if (head.length > 200) continue;
    const pointer = parseLfsPointer(head);
    if (pointer && (await lfs.size(pointer.oid)) === undefined) oids.push(pointer.oid);
  }
  if (oids.length) {
    const response = await fetchImpl(
      new Request(`${BASE}/${encodeURIComponent(run)}/working?lfs=${oids.join(",")}&only=none`, {
        method: "POST",
      }),
    );
    if (!response.ok || !response.body) throw new Error(`lfs: ${response.status}`);
    const copy = await decodeRunCopy(response.body);
    for await (const _ of copy.bundle) {
      // none
    }
    for await (const { oid, size, content } of copy.lfs ?? []) {
      const put = await lfs.put(content, { oid, ...(size !== undefined ? { size } : {}) });
      if (!put.ok) throw new Error(`the LFS object ${oid}: ${put.reason}`);
    }
    for await (const _ of copy.working) {
      // none
    }
  }
  await files.remove(`${folder}/.git/shallow`).catch(() => false);
  return {
    commits: commits.size,
    trees: trees.size,
    blobs: blobs.size,
    missing: missing.length,
    lfs: oids.length,
  };
}
