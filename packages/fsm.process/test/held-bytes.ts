// A run store that measures the bytes the engine holds in the buffers that cross it
// (statewalker-fsm#227): each chunk a caller writes, and each chunk a read gives, is tracked by a
// weak reference; at each call that moves a large chunk the garbage is collected and the bytes of
// the tracked buffers still alive are summed. The inner store gets copies and gives copies (in
// extents, as the hosts' stores read), so what it keeps never counts: only what the caller still
// references does.
import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";
import { FILE_EXTENT, type RunFiles, type RunStore } from "../src/core/index.ts";

setFlagsFromString("--expose-gc");
const gc = runInNewContext("gc") as () => void;

/** Chunks at least this large are sampled at (a smaller one cannot be a whole large file). */
const SAMPLE_FROM = 16 * 1024;

export type HeldBytes = {
  readonly store: RunStore;
  /**
   * The most bytes of tracked buffers alive at once, at the samples so far, measured exactly when
   * above the bound (below it, a sample only tells that it is not above).
   */
  readonly peak: number;
  /** Where the peak was sampled (the call and its path). */
  readonly peakAt: string;
  /** The bytes written to each path, by every write and append. */
  readonly written: Map<string, number>;
  /** Forgets the peak (to measure a later phase on its own). */
  reset(): void;
};

/** A macrotask turn: what the last job kept alive for its weak references is released. */
const turn = () => new Promise<void>((resolve) => setImmediate(resolve));

/**
 * The store over `inner`. Collecting the garbage at each sample would be slow: a sample first
 * sums what is not collected yet (garbage included, so never less than what is alive), and
 * collects and sums again only when that is above `bound`.
 */
export function heldBytes(inner: RunStore, bound: number): HeldBytes {
  let refs: Array<{ ref: WeakRef<ArrayBufferLike>; bytes: number }> = [];
  const seen = new WeakSet<ArrayBufferLike>();
  const written = new Map<string, number>();
  let peak = 0;
  let peakAt = "";
  const track = (chunk: Uint8Array) => {
    if (seen.has(chunk.buffer)) return;
    seen.add(chunk.buffer);
    refs.push({ ref: new WeakRef(chunk.buffer), bytes: chunk.buffer.byteLength });
  };
  const sum = () => {
    refs = refs.filter((r) => r.ref.deref() !== undefined);
    return refs.reduce((n, r) => n + r.bytes, 0);
  };
  const sample = async (at: string) => {
    if (sum() <= bound) return;
    await turn();
    gc();
    const alive = sum();
    if (alive > peak) {
      peak = alive;
      peakAt = at;
    }
  };
  const count = (path: string, bytes: number) =>
    written.set(path, (written.get(path) ?? 0) + bytes);
  const files = new Proxy(inner.files, {
    get(target, key) {
      const value = Reflect.get(target, key) as unknown;
      if (key === "write") {
        const write = (value as RunFiles["write"]).bind(target);
        return async (path: string, content: Parameters<RunFiles["write"]>[1]) => {
          async function* copies() {
            for await (const chunk of content) {
              track(chunk);
              count(path, chunk.length);
              if (chunk.buffer.byteLength >= SAMPLE_FROM) await sample(`write ${path}`);
              yield chunk.slice();
            }
          }
          await write(path, copies());
        };
      }
      if (key === "read") {
        const read = (value as RunFiles["read"]).bind(target);
        return (path: string, options?: Parameters<RunFiles["read"]>[1]) =>
          (async function* () {
            // In extents, as the hosts' stores read (the in-memory one gives a file whole).
            for await (const chunk of read(path, options)) {
              for (let at = 0; at < chunk.length; at += FILE_EXTENT) {
                const copy = chunk.slice(at, at + FILE_EXTENT);
                track(copy);
                if (copy.length >= SAMPLE_FROM) await sample(`read ${path}`);
                yield copy;
              }
            }
          })();
      }
      return typeof value === "function" ? value.bind(target) : value;
    },
  }) as RunFiles;
  const store: RunStore = { files };
  if (inner.append) {
    const append = inner.append.bind(inner);
    store.append = async (path, bytes) => {
      track(bytes);
      count(path, bytes.length);
      if (bytes.buffer.byteLength >= SAMPLE_FROM) await sample(`append ${path}`);
      await append(path, bytes.slice());
    };
  }
  return {
    store,
    get peak() {
      return peak;
    },
    get peakAt() {
      return peakAt;
    },
    written,
    reset() {
      peak = 0;
      peakAt = "";
    },
  };
}
