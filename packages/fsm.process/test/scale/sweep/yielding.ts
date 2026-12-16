// A run store that lets its isolate's event loop turn while the scenario runs (statewalker-root
// #773). An isolate answers its inspector only between tasks; the engine's store calls on
// workerd's SQLite are synchronous, so a scenario runs as one long task and the heap could only be
// sampled at its end. Yielding a macrotask every `everyMs` lets the sweep sample its peak.
import type { RunStore } from "../../../src/core/index.ts";

export type YieldingOptions = {
  /** Yield before a call once this many ms passed since the last yield. */
  everyMs: number;
  now?: () => number;
  /** Lets the event loop turn: a macrotask by default. */
  yield?: () => Promise<void>;
};

/** The promise-returning calls of a run store's files (reads and lists are iterated as given). */
const CALLS = ["write", "exists", "remove", "mkdir", "stats", "move", "copy"] as const;

/** `store`, yielding to the event loop before a call at most every `everyMs`. */
export function yieldingRunStore(store: RunStore, options: YieldingOptions): RunStore {
  const now = options.now ?? (() => performance.now());
  const pause = options.yield ?? (() => new Promise<void>((resolve) => setTimeout(resolve, 0)));
  let last = now();
  const turn = async () => {
    if (now() - last < options.everyMs) return;
    await pause();
    last = now();
  };
  const wrapped = new Map<PropertyKey, unknown>();
  const calls = new Set<PropertyKey>(CALLS);
  // A proxy: the files' own and inherited methods stay, bound to the files.
  const files = new Proxy(store.files, {
    get(target, key) {
      const value = Reflect.get(target, key, target);
      if (typeof value !== "function") return value;
      if (!wrapped.has(key)) {
        wrapped.set(
          key,
          calls.has(key)
            ? async (...args: unknown[]) => {
                await turn();
                return value.apply(target, args);
              }
            : value.bind(target),
        );
      }
      return wrapped.get(key);
    },
  });
  const append = store.append;
  return {
    files,
    ...(append
      ? {
          append: async (path: string, bytes: Uint8Array) => {
            await turn();
            return append.call(store, path, bytes);
          },
        }
      : {}),
  };
}
