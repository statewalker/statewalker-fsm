import { createHash } from "node:crypto";
// PROTOTYPE (statewalker-fsm#195, option "count work"): counts the work the scale scenario does
// through the ports a host gives it, so a gate can check counts that do not depend on the runner.
// Also the deliberately slow builds (`SCALE_SLOW=cpu|io|algo`) the counts are tested against.

import type { LoadedProcess, ProcessLoader, RunFiles, RunStore } from "../../src/core/index.ts";
import { importLoader } from "../../src/core/index.ts";
import type { ProcessBundle } from "../../src/definitions/index.ts";

export type ScaleCounts = {
  /** Run-store calls. */
  writes: number;
  appends: number;
  reads: number;
  rangedReads: number;
  lists: number;
  exists: number;
  removes: number;
  /** Bytes through the run store. */
  bytesWritten: number;
  bytesAppended: number;
  bytesRead: number;
  /** Distinct paths written or appended (files created or replaced). */
  pathsWritten: number;
  /** Per kind of file (see `kindOf`): writes+appends and reads. */
  byKind: Record<string, { w: number; r: number; wb: number; rb: number }>;
  /** Other FilesApi calls (mkdir, stats, move, …), by name. */
  other: Record<string, number>;
  /** Process code: bundles loaded, handler calls, trigger evaluations. */
  bundleLoads: number;
  bundles: number;
  handlerCalls: number;
  triggerEvaluations: number;
  /** JSON calls in this process while the scenario ran (global, includes vitest's own if any). */
  jsonParse: number;
  jsonStringify: number;
};

export function newCounts(): ScaleCounts {
  return {
    writes: 0,
    appends: 0,
    reads: 0,
    rangedReads: 0,
    lists: 0,
    exists: 0,
    removes: 0,
    bytesWritten: 0,
    bytesAppended: 0,
    bytesRead: 0,
    pathsWritten: 0,
    byKind: {},
    other: {},
    bundleLoads: 0,
    bundles: 0,
    handlerCalls: 0,
    triggerEvaluations: 0,
    jsonParse: 0,
    jsonStringify: 0,
  };
}

/** A coarse kind of a run-store path: its segments with ids and numbers folded. */
function kindOf(path: string): string {
  const segs = path.split("/").filter(Boolean);
  const name = segs[segs.length - 1] ?? "";
  if (segs[0] === "__twin__") return "twin";
  if (segs.includes("objects")) return "vcs-object";
  if (segs.includes("refs") || name === "HEAD") return "vcs-ref";
  if (segs.includes("log")) return "log";
  const ext = name.includes(".") ? name.slice(name.lastIndexOf(".")) : "";
  const fold = (s: string) => (/^\d+$|^[0-9a-f-]{8,}$/.test(s) ? "*" : s);
  return `${segs.slice(1, -1).map(fold).join("/")}/*${ext}`;
}

const byKind = (c: ScaleCounts, path: string) => {
  const k = kindOf(path);
  let e = c.byKind[k];
  if (!e) {
    e = { w: 0, r: 0, wb: 0, rb: 0 };
    c.byKind[k] = e;
  }
  return e;
};

const slow = process.env.SCALE_SLOW;

/**
 * The CPU slow build: a fixed amount of hashing per store write or append (about 0.1 ms each on
 * a fast machine, ~2x the scenario's CPU time), scaling with the runner like real code would.
 * Invisible to the counts.
 */
const burn = () => {
  if (slow !== "cpu") return;
  let h: Uint8Array = new Uint8Array(1024).fill(7);
  for (let i = 0; i < 100; i++) h = createHash("sha256").update(h).digest();
};

/** A run store that counts every call and byte; with SCALE_SLOW=io, one that writes twice. */
export function countingStore(store: RunStore, c: ScaleCounts, written: Set<string>): RunStore {
  const f = store.files;
  const files: RunFiles = {
    read(path, options) {
      c.reads++;
      if (options) c.rangedReads++;
      const k = byKind(c, path);
      k.r++;
      return (async function* () {
        for await (const part of f.read(path, options)) {
          c.bytesRead += part.byteLength;
          k.rb += part.byteLength;
          yield part;
        }
      })();
    },
    async write(path, content) {
      const parts: Uint8Array[] = [];
      for await (const part of content as AsyncIterable<Uint8Array>) parts.push(part);
      const once = async () => {
        c.writes++;
        written.add(path);
        const k = byKind(c, path);
        k.w++;
        for (const p of parts) {
          c.bytesWritten += p.byteLength;
          k.wb += p.byteLength;
        }
        await f.write(path, parts);
      };
      burn();
      await once();
      if (slow === "io") await once();
    },
    list(path, options) {
      c.lists++;
      return f.list(path, options);
    },
    exists(path) {
      c.exists++;
      return f.exists(path);
    },
    remove(path) {
      c.removes++;
      return f.remove(path);
    },
  };
  // The vcs adapter uses the whole FilesApi (mkdir, stats, move, …): those calls go through,
  // counted by name.
  const proxied = new Proxy(f as RunFiles & Record<string, unknown>, {
    get(target, prop) {
      if (typeof prop === "string" && prop in files)
        return (files as Record<string, unknown>)[prop];
      const value = Reflect.get(target, prop);
      if (typeof prop !== "string" || typeof value !== "function") return value;
      return (...args: unknown[]) => {
        c.other[prop] = (c.other[prop] ?? 0) + 1;
        return (value as (...a: unknown[]) => unknown).apply(target, args);
      };
    },
  }) as RunFiles;
  const out: RunStore = { files: proxied };
  if (store.append) {
    const append = store.append.bind(store);
    out.append = async (path, bytes) => {
      // The I/O slow build appends twice: to a twin file, so the run stays correct.
      const once = async (p: string) => {
        c.appends++;
        written.add(p);
        c.bytesAppended += bytes.byteLength;
        const k = byKind(c, p);
        k.w++;
        k.wb += bytes.byteLength;
        await append(p, bytes);
      };
      burn();
      await once(path);
      if (slow === "io") await once(`/__twin__${path}`);
    };
  }
  return out;
}

/** The default loader, counting loads, handler calls and trigger evaluations. */
export function countingLoader(c: ScaleCounts) {
  return (bundles: Map<string, ProcessBundle>): ProcessLoader => {
    const base = importLoader(async (hash) => bundles.get(hash));
    const wrapped = new Map<string, Promise<LoadedProcess>>();
    return {
      load(hash) {
        c.bundleLoads++;
        let got = wrapped.get(hash);
        if (!got) {
          c.bundles++;
          got = base.load(hash).then(({ bundle, module }) => {
            const handlers: typeof module.handlers = {};
            for (const [file, fns] of Object.entries(module.handlers)) {
              handlers[file] = {};
              for (const [name, fn] of Object.entries(fns)) {
                handlers[file][name] = ((...args: unknown[]) => {
                  c.handlerCalls++;
                  return (fn as (...a: unknown[]) => unknown)(...args);
                }) as typeof fn;
              }
            }
            const triggers: typeof module.triggers = {};
            for (const [name, t] of Object.entries(module.triggers)) {
              triggers[name] = {
                ...t,
                watch: t.watch,
                kind: t.kind,
                evaluate: (input) => {
                  c.triggerEvaluations++;
                  return t.evaluate(input);
                },
              };
            }
            return { bundle, module: { ...module, handlers, triggers } };
          });
          wrapped.set(hash, got);
        }
        return got;
      },
    };
  };
}

/** Counts JSON.parse/stringify calls until the returned function restores them. */
export function countJson(c: ScaleCounts): () => void {
  const { parse, stringify } = JSON;
  JSON.parse = function (this: unknown, ...a: Parameters<typeof parse>) {
    c.jsonParse++;
    return parse.apply(JSON, a);
  } as typeof parse;
  JSON.stringify = function (this: unknown, ...a: Parameters<typeof stringify>) {
    c.jsonStringify++;
    return stringify.apply(JSON, a);
  } as typeof stringify;
  return () => {
    JSON.parse = parse;
    JSON.stringify = stringify;
  };
}

/** The CPU slow build: a hog that busy-spins ~10 ms every 10 ms while the scenario runs. */
export function cpuHog(): () => void {
  if (slow !== "hog") return () => {};
  const timer = setInterval(() => {
    const until = performance.now() + 10;
    while (performance.now() < until) {}
  }, 10);
  return () => clearInterval(timer);
}
