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

import { RUN_INDEX, type RunFiles } from "../core/index.ts";
import { bundleFiles, type ProcessBundle } from "../definitions/index.ts";
import { listIndexedRuns, type RunIndexEntry, readIndexEntry } from "../history/index.ts";
import { type SqlRunStore, sqlRunStore } from "./sql-store.ts";
import type { DurableObjectStateLike } from "./types.ts";

/** What a run object needs of the run directory's object: its `fetch`. */
export type FetcherLike = {
  fetch(input: string | Request, init?: RequestInit): Promise<Response>;
};

const HASH = /^[0-9a-f]{64}$/;
const NAMED = new Set(["index", "bundles", "resolve"]);
const UNNAMED = new Set(["index", "publish", "runs"]);
/** A run index file's name or a process name: one path segment. */
const NAME = /^[A-Za-z0-9._-]+$/;
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const toJson = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

async function readText(store: SqlRunStore, path: string): Promise<string | undefined> {
  if (!(await store.files.exists(path))) return undefined;
  let text = "";
  for await (const bytes of store.files.read(path)) text += decoder.decode(bytes, { stream: true });
  return text + decoder.decode();
}

const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json" },
  });
const notFound = () => new Response("not found", { status: 404 });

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

  constructor(ctx: Pick<DurableObjectStateLike, "storage">) {
    this.store = sqlRunStore(ctx.storage);
  }

  async fetch(request: Request): Promise<Response> {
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
        if (!name || !HASH.test(name)) return notFound();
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
      default:
        return notFound();
    }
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
    const path = `${RUN_INDEX}/${name}`;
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
      if (!HASH.test(hash) || !NAME.test(name)) throw new Error(`bad bundle ${name} ${hash}`);
      const folder = `/bundles/${hash}`;
      if (!(await files.exists(folder))) {
        for (const [path, text] of Object.entries(bundleFiles(bundle))) {
          await files.write(`${folder}/${path}`, [encoder.encode(text)]);
        }
      }
      const indexPath = `/index/processes/${name}.json`;
      const index = JSON.parse((await readText(this.store, indexPath)) ?? "null") ?? {
        name,
        hashes: [],
      };
      if (index.hashes[index.hashes.length - 1] !== hash) {
        index.hashes = [...index.hashes.filter((h: string) => h !== hash), hash];
        await files.write(indexPath, [encoder.encode(toJson(index))]);
      }
    }
  }

  /** A published bundle's files, by path in the bundle. */
  async bundle(hash: string): Promise<Record<string, string> | undefined> {
    const folder = `/bundles/${hash}`;
    if (!HASH.test(hash) || !(await this.store.files.exists(folder))) return undefined;
    const out: Record<string, string> = {};
    for await (const entry of this.store.files.list(folder, { recursive: true })) {
      if (entry.kind !== "file") continue;
      out[entry.path.slice(folder.length + 1)] = (await readText(this.store, entry.path)) ?? "";
    }
    return out;
  }

  /** A process's definition hash: a published name's newest, or a published hash itself. */
  async resolve(process: string): Promise<string | undefined> {
    if (HASH.test(process)) {
      return (await this.store.files.exists(`/bundles/${process}`)) ? process : undefined;
    }
    if (!NAME.test(process)) return undefined;
    const index = JSON.parse(
      (await readText(this.store, `/index/processes/${process}.json`)) ?? "null",
    );
    return index?.hashes?.[index.hashes.length - 1];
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

/** A run object's view of the run directory, over the directory object's `fetch`. */
export type RunDirectoryClient = {
  /** The run index files, flat: what a run object mounts at `/index/runs`. */
  readonly indexFiles: RunFiles;
  /** A published bundle's files; undefined when unknown. */
  bundle(hash: string): Promise<Record<string, string> | undefined>;
  /** A process's definition hash (a published name's newest, or a hash); undefined when unknown. */
  resolve(process: string): Promise<string | undefined>;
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
  };
}
