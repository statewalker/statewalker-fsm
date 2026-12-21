// The run directory: one Durable Object per host, beside the objects of its runs. It keeps what
// spans runs, in its own SQLite run store (the Node host's layout):
//
//   /index/runs/<run>.json             the run index: one small file per run, written by each
//                                      run's object at its run commits
//   /bundles/<hash>/…                  published bundles, by definition hash (never removed)
//   /index/processes/<name>.json       {"name", "hashes": [oldest … newest]}
//
// Run objects reach it over `fetch` (any runtime's object stubs have it), through
// `runDirectoryClient`.
//
// Given its options (statewalker/statewalker-root#770), it is also what the explorer connects to
// over a hibernating WebSocket (`…/connect`): it serves the explorer and the engine API spanning
// the run objects (debug's `federatedEngineApi`), answering the calls that span runs from its own
// storage and forwarding a run's calls to the run's object (run-calls.ts). Run objects tell it of
// their changes (`POST …/changed`), gathered, and the explorer re-reads then: there is no engine
// bus across objects.

import { webrunVcs } from "../adapters/vcs/index.ts";
import { type ChannelRoute, serveEngineApi } from "../adapters/wire/index.ts";
import {
  type AccessPolicy,
  type Actor,
  createEngine,
  filesProcessLibrary,
  indexBundle,
  isDefinitionHash,
  isProcessName,
  isPublished,
  type LibraryEntry,
  listLibraryEntries,
  type ProcessLibrary,
  type ProcessLoader,
  RUN_INDEX,
  type RunFiles,
  readBundleFiles,
  readBundleName,
  readLibraryEntry,
  runIndexFile,
  systemClock,
  utf8Text,
  writeBundle,
} from "../core/index.ts";
import {
  createDebuggerViews,
  createEngineApi,
  type DebuggerViews,
  type DebuggerViewsOptions,
  type EngineApi,
  federatedEngineApi,
} from "../debug/index.ts";
import { loadBundle, type ProcessBundle } from "../definitions/index.ts";
import { createExplorer, type Explorer } from "../explorer/index.ts";
import {
  createHistory,
  listIndexedRuns,
  type RunIndexEntry,
  readIndexEntry,
} from "../history/index.ts";
import {
  DURABLE_OBJECT_MEMORY_PROFILE,
  type DurableObjectMemoryProfile,
  historyMemoryOptions,
  queryFactsOptions,
  sqlStoreOptions,
} from "./memory-profile.ts";
import { restartAcrossObjects, runObjectApi } from "./run-calls.ts";
import type { WebSocketPairLike } from "./run-object.ts";
import { type SqlRunStore, sqlRunStore } from "./sql-store.ts";
import type { DurableObjectStateLike, HibernatableWebSocketLike } from "./types.ts";
import { type Channel, type HibernatingConnections, hibernatingConnections } from "./websockets.ts";

/** What a run object needs of the run directory's object: its `fetch`. */
export type FetcherLike = {
  fetch(input: string | Request, init?: RequestInit): Promise<Response>;
};

const NAMED = new Set(["index", "bundles", "resolve", "name"]);
const UNNAMED = new Set(["index", "publish", "runs", "processes", "changed", "connect"]);
/** A run index file's name: one path segment. */
const NAME = /^[A-Za-z0-9._-]+$/;

async function readText(store: SqlRunStore, path: string): Promise<string | undefined> {
  if (!(await store.files.exists(path))) return undefined;
  return utf8Text(store.files.read(path));
}

const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json" },
  });
const notFound = () => new Response("not found", { status: 404 });
const text = (body: string, status: number) => new Response(body, { status });

/** What the run directory serves the explorer and the engine API with (statewalker-root#770). */
export type RunDirectoryOptions = {
  /** What the object may hold in memory (default `DURABLE_OBJECT_MEMORY_PROFILE`). */
  memory?: DurableObjectMemoryProfile;
  /** The access policy; there is no default. */
  policy: AccessPolicy;
  /**
   * Who a request comes from, as the host authenticated it; undefined refuses it (401). The actor
   * of a WebSocket is kept for its whole life (across hibernation).
   */
  actorOf(request: Request): Actor | undefined | Promise<Actor | undefined>;
  /** The object of a run (its stub): where the run's calls go. */
  runObject(run: string): FetcherLike;
  /** The headers that make a run object's `actorOf` see `actor` (a call made for it). */
  actorHeaders(actor: Actor): Record<string, string>;
  /**
   * The explorer re-reads at most once per this many ms after the run objects told it of changes
   * (100 by default).
   */
  refreshMs?: number;
  /** Makes a WebSocket pair; the runtime's `WebSocketPair` by default. */
  webSocketPair?(): WebSocketPairLike;
  /** The host's actor: the publisher of `bundles`. */
  actor?: Actor;
  /** Published at every start of the object, by `actor` (the host's library). */
  bundles?(): Promise<ProcessBundle[]>;
  /** The options of a definition's debugger (`debugger:process:<name>`). */
  debugger?: DebuggerViewsOptions;
};

/**
 * A loader of bundles' definitions only: the directory reads manifests and charts, and never runs
 * a process.
 */
function definitionsLoader(files: SqlRunStore["files"]): ProcessLoader {
  return {
    async load(hash) {
      const found = await readBundleFiles(files, hash);
      if (!found) throw new Error(`no process bundle ${hash}`);
      const bundle = await loadBundle(found, { hash });
      return {
        bundle,
        get module(): never {
          throw new Error("the run directory runs no process");
        },
      };
    },
  };
}

/**
 * The run directory's object. Its `fetch` answers (paths relative to the object, any prefix the
 * host routes with is ignored up to the last of these segments):
 *
 * - `GET|PUT|DELETE /index/<file>`, `GET /index`: the run index files (run objects mount them at
 *   `/index/runs`);
 * - `POST /publish` `{bundles}`: adds bundles and their names' indexes;
 * - `GET /bundles/<hash>`: a bundle's files (JSON), 404 when unknown;
 * - `GET /resolve/<process>`: `{hash}` of a published name's newest bundle (or a published hash);
 * - `POST /runs` `{status?}`: the run index entries, with that status when given.
 */
export class RunDirectory {
  readonly store: SqlRunStore;
  /** The engine API spanning the run objects, with the directory's options. */
  readonly api?: EngineApi;
  readonly explorer?: Explorer;
  /** A definition's debugger (`debugger:process:<name>`): a run's is its object's. */
  readonly debuggers?: DebuggerViews;
  readonly connections?: HibernatingConnections;
  private readonly ctx: Pick<DurableObjectStateLike, "storage"> & Partial<DurableObjectStateLike>;
  private readonly options?: RunDirectoryOptions;
  private readonly ready: Promise<void>;

  constructor(
    ctx: Pick<DurableObjectStateLike, "storage"> & Partial<DurableObjectStateLike>,
    options?: RunDirectoryOptions,
  ) {
    this.ctx = ctx;
    this.options = options;
    const memory = options?.memory ?? DURABLE_OBJECT_MEMORY_PROFILE;
    this.store = sqlRunStore(ctx.storage, sqlStoreOptions(memory));
    if (!options) {
      this.ready = Promise.resolve();
      return;
    }
    const files = this.store.files;
    // An engine that runs nothing: the engine API's calls that span runs, from this storage.
    const engine = createEngine({
      runStore: this.store,
      clock: systemClock(),
      loader: definitionsLoader(files),
      policy: options.policy,
    });
    const library = filesProcessLibrary(files);
    const directory = createEngineApi({
      engine,
      history: createHistory(this.store, {
        vcs: webrunVcs({ reflog: false, ...(memory.vcs ? { memory: memory.vcs } : {}) }),
        ...historyMemoryOptions(memory),
      }),
      library,
      queryFacts: queryFactsOptions(memory),
    });
    this.api = federatedEngineApi({
      directory,
      runOf: (run) => runObjectApi(options.runObject(run), run, options.actorHeaders),
      restart: restartAcrossObjects(options.runObject, options.actorHeaders),
    });
    this.debuggers = createDebuggerViews(this.api, options.debugger);
    this.explorer = createExplorer({
      api: this.api,
      policy: options.policy,
      ...(options.refreshMs !== undefined ? { refreshMs: options.refreshMs } : {}),
    });
    this.connections = hibernatingConnections((channel, route, actor) =>
      this.serveChannel(channel, route, actor as Actor),
    );
    const connections = this.connections;
    const state = ctx as DurableObjectStateLike;
    const api = this.api;
    const start = async () => {
      const bundles = await options.bundles?.();
      if (bundles?.length) {
        if (!options.actor) throw new Error("the run directory publishes its bundles as `actor`");
        await api.publish(options.actor, bundles);
      }
    };
    this.ready = state.blockConcurrencyWhile
      ? state.blockConcurrencyWhile(async () => {
          await start();
          connections.resume(state.getWebSockets());
        })
      : start();
  }

  async fetch(request: Request): Promise<Response> {
    await this.ready;
    const parts = new URL(request.url).pathname.split("/").filter(Boolean).map(decodeURIComponent);
    // The route is the last segment (`publish`, `runs`, `index`) or the one before it, with a
    // name (`index/<file>`, `bundles/<hash>`, `resolve/<process>`): a name may be a route's word.
    const [prev, last] = parts.slice(-2);
    let route: string | undefined;
    let name: string | undefined;
    const final = last ?? prev;
    if (last !== undefined && prev !== undefined && NAMED.has(prev)) [route, name] = [prev, last];
    else if (final !== undefined && UNNAMED.has(final)) route = final;
    if (!route) return notFound();
    const method = request.method;
    switch (route) {
      case "index":
        return this.index(method, name, request);
      case "publish":
        if (method !== "POST" || name) return notFound();
        await this.publish(((await request.json()) as { bundles: ProcessBundle[] }).bundles);
        return new Response(null, { status: 204 });
      case "bundles": {
        if (!name || !isDefinitionHash(name)) return notFound();
        const files = await this.bundle(name);
        return files ? json(files) : notFound();
      }
      case "resolve": {
        if (!name) return notFound();
        const hash = await this.resolve(name);
        return hash ? json({ hash }) : notFound();
      }
      case "runs": {
        if (method !== "POST" || name) return notFound();
        const query = (await request.json().catch(() => ({}))) as { status?: string };
        return json(await this.runs(query));
      }
      case "processes":
        return method === "GET" ? json(await listLibraryEntries(this.store.files)) : notFound();
      case "name": {
        if (!name || !isDefinitionHash(name)) return notFound();
        const named = await readBundleName(this.store.files, name);
        return named ? json({ name: named }) : notFound();
      }
      case "changed":
        // A run object's run changed: the explorer re-reads (its own pace gathers the changes).
        if (method !== "POST") return notFound();
        this.explorer?.changed();
        return new Response(null, { status: 204 });
      case "connect":
        return this.connect(request);
      default:
        return notFound();
    }
  }

  /**
   * A hibernating WebSocket carrying the `explorer`, `api` and `debugger:process:<name>` channels,
   * as the request's actor.
   */
  private async connect(request: Request): Promise<Response> {
    const { options, connections } = this;
    const state = this.ctx as DurableObjectStateLike;
    if (!options || !connections || !state.acceptWebSocket) return notFound();
    if (request.headers.get("upgrade")?.toLowerCase() !== "websocket") {
      return text("expected a WebSocket upgrade", 426);
    }
    const actor = await options.actorOf(request);
    if (!actor) return text("unauthorized", 401);
    const pair = options.webSocketPair?.() ?? newWebSocketPair();
    state.acceptWebSocket(pair[1]);
    connections.accept(pair[1], actor);
    return new Response(null, { status: 101, webSocket: pair[0] } as ResponseInit);
  }

  /**
   * The explorer, the engine API and a definition's debugger; a run's views and debugger are its
   * object's to serve (the directory refuses them).
   */
  private serveChannel(channel: Channel, route: ChannelRoute, actor: Actor): boolean {
    const { api, explorer } = this;
    if (!api || !explorer) return false;
    switch (route.type) {
      case "api":
        serveEngineApi(channel, api, actor);
        return true;
      case "explorer": {
        const stop = explorer.connect(actor, channel);
        channel.closeSignal?.addEventListener("abort", stop);
        return true;
      }
      case "debugger": {
        if (!("process" in route.target) || !this.debuggers) return false;
        this.debuggers.connect(route.target, actor, channel).then(
          (stop) => {
            if (channel.closeSignal?.aborted) stop();
            else channel.closeSignal?.addEventListener("abort", stop);
          },
          () => channel.close?.(),
        );
        return true;
      }
      default:
        return false;
    }
  }

  /** The object's `webSocketMessage()`. */
  async webSocketMessage(ws: HibernatableWebSocketLike, message: string | ArrayBuffer) {
    await this.ready;
    this.connections?.message(ws, message);
  }

  /** The object's `webSocketClose()` and `webSocketError()`. */
  async webSocketClose(ws: HibernatableWebSocketLike) {
    await this.ready;
    this.connections?.closed(ws);
  }

  private async index(method: string, name: string | undefined, request: Request) {
    const files = this.store.files;
    if (!name) {
      if (method !== "GET") return notFound();
      const names: string[] = [];
      for await (const entry of files.list(RUN_INDEX)) {
        if (entry.kind === "file") names.push(entry.name);
      }
      return json(names);
    }
    if (!NAME.test(name)) return new Response("bad name", { status: 400 });
    // The run index, file by file, as a run object's mount reads and writes it.
    const path = runIndexFile(name);
    switch (method) {
      case "GET": {
        const text = await readText(this.store, path);
        return text === undefined ? notFound() : new Response(text);
      }
      case "PUT":
        await files.write(path, [new Uint8Array(await request.arrayBuffer())]);
        return new Response(null, { status: 204 });
      case "DELETE":
        return json({ removed: await files.remove(path) });
      default:
        return notFound();
    }
  }

  /** Adds bundles by hash, and each name's index. Nothing is ever removed. */
  async publish(bundles: ProcessBundle[]): Promise<void> {
    const files = this.store.files;
    for (const bundle of bundles) {
      const { hash, name } = bundle.manifest;
      if (!isDefinitionHash(hash) || !isProcessName(name)) {
        throw new Error(`bad bundle ${name} ${hash}`);
      }
      await writeBundle(files, bundle);
      await indexBundle(files, name, hash);
    }
  }

  /** A published bundle's files, by path in the bundle. */
  bundle(hash: string): Promise<Record<string, string> | undefined> {
    return readBundleFiles(this.store.files, hash);
  }

  /** A process's definition hash: a published name's newest, or a published hash itself. */
  async resolve(process: string): Promise<string | undefined> {
    if (isDefinitionHash(process)) {
      return (await isPublished(this.store.files, process)) ? process : undefined;
    }
    if (!isProcessName(process)) return undefined;
    return (await readLibraryEntry(this.store.files, process))?.hashes.at(-1);
  }

  /** The run index entries, with `status` when given. */
  async runs(query: { status?: string } = {}): Promise<RunIndexEntry[]> {
    const out: RunIndexEntry[] = [];
    for (const run of await listIndexedRuns(this.store.files)) {
      const entry = await readIndexEntry(this.store.files, run);
      if (!entry || (query.status && entry.status !== query.status)) continue;
      out.push(entry);
    }
    return out;
  }
}

function newWebSocketPair(): WebSocketPairLike {
  const Pair = (globalThis as { WebSocketPair?: new () => WebSocketPairLike }).WebSocketPair;
  if (!Pair) throw new Error("no WebSocketPair in this runtime: pass options.webSocketPair");
  return new Pair();
}

/** A run object's view of the run directory, over the directory object's `fetch`. */
export type RunDirectoryClient = {
  /** The run index files, flat: what a run object mounts at `/index/runs`. */
  readonly indexFiles: RunFiles;
  /** A published bundle's files; undefined when unknown. */
  bundle(hash: string): Promise<Record<string, string> | undefined>;
  /** A process's definition hash (a published name's newest, or a hash); undefined when unknown. */
  resolve(process: string): Promise<string | undefined>;
  /** The published names, sorted, with their hashes. */
  processes(): Promise<LibraryEntry[]>;
  /** The name of a published hash, if it is one. */
  nameOf(hash: string): Promise<string | undefined>;
  /** Tells the directory the run `run` changed (what its explorer shows may have). */
  changed(run: string): Promise<void>;
};

export function runDirectoryClient(directory: FetcherLike): RunDirectoryClient {
  const call = (path: string, init?: RequestInit) =>
    directory.fetch(`https://run-directory${path}`, init);
  const fileName = (path: string) => {
    const name = path.split("/").filter(Boolean);
    if (name.length !== 1) throw new Error(`the run index is flat: "${path}"`);
    return encodeURIComponent(name[0]);
  };
  const ok = async (response: Response) => {
    if (!response.ok) {
      throw new Error(`run directory: ${response.status} ${await response.text()}`);
    }
    return response;
  };
  const indexFiles: RunFiles = {
    async *read(path, options) {
      const response = await call(`/index/${fileName(path)}`);
      if (response.status === 404) return;
      const bytes = new Uint8Array(await (await ok(response)).arrayBuffer());
      const start = options?.start ?? 0;
      const end = options?.length === undefined ? bytes.length : start + options.length;
      yield bytes.subarray(start, end);
    },
    async write(path, content) {
      const parts: Uint8Array[] = [];
      for await (const part of content) parts.push(part);
      const body = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
      let at = 0;
      for (const p of parts) {
        body.set(p, at);
        at += p.length;
      }
      await ok(await call(`/index/${fileName(path)}`, { method: "PUT", body }));
    },
    async *list(path) {
      if (path.split("/").filter(Boolean).length) return;
      const names = (await (await ok(await call("/index"))).json()) as string[];
      for (const name of names) yield { name, path: `/${name}`, kind: "file" as const };
    },
    async exists(path) {
      if (!path.split("/").filter(Boolean).length) return true;
      const response = await call(`/index/${fileName(path)}`);
      if (response.status === 404) return false;
      await ok(response);
      return true;
    },
    async remove(path) {
      const response = await ok(await call(`/index/${fileName(path)}`, { method: "DELETE" }));
      return ((await response.json()) as { removed: boolean }).removed;
    },
  };
  return {
    indexFiles,
    async bundle(hash) {
      const response = await call(`/bundles/${encodeURIComponent(hash)}`);
      if (response.status === 404) return undefined;
      return (await (await ok(response)).json()) as Record<string, string>;
    },
    async resolve(process) {
      const response = await call(`/resolve/${encodeURIComponent(process)}`);
      if (response.status === 404) return undefined;
      return ((await (await ok(response)).json()) as { hash: string }).hash;
    },
    async processes() {
      return (await (await ok(await call("/processes"))).json()) as LibraryEntry[];
    },
    async nameOf(hash) {
      const response = await call(`/name/${encodeURIComponent(hash)}`);
      if (response.status === 404) return undefined;
      return ((await (await ok(response)).json()) as { name: string }).name;
    },
    async changed(run) {
      await (await ok(await call("/changed", { method: "POST", body: run }))).body?.cancel();
    },
  };
}

/**
 * The process library as a run object sees it: the run directory's, read over its `fetch`. A run
 * object publishes nothing; its loader is its engine's own (the Worker Loader over the
 * directory's bundles).
 */
export function directoryLibrary(directory: RunDirectoryClient): ProcessLibrary {
  return {
    publish: () =>
      Promise.reject(new Error("a run object publishes nothing: the run directory does")),
    async resolve(process) {
      const hash = await directory.resolve(process);
      if (!hash) throw new Error(`no published process "${process}"`);
      return hash;
    },
    list: () => directory.processes(),
    nameOf: (hash) => directory.nameOf(hash),
    loader: {
      load: () => Promise.reject(new Error("a run object loads through its engine's loader")),
    },
  };
}
