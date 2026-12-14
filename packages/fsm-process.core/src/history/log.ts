// Log streams: a writer appends each entry, at once, to the instance's current log chunk; a reader
// reads an instance's entries across its chunks, after a stamp, and follows a live instance.
// Chunks are `<instance folder>/log/<stamp of the first entry>.jsonl` (see core/layout.ts).
import {
  chunkFile,
  chunkName,
  chunkStamp,
  encodeInstanceId,
  instanceIdPath,
  LOG_CHUNK_LIMITS,
  logFolder,
  type RunStore,
  runFilePath,
} from "../core/index.ts";
import type { HistoryEntry } from "./entries.ts";

export type LogOptions = {
  /** A chunk closes once it holds this many bytes (default 1 MiB). */
  chunkBytes?: number;
  /** A chunk closes once it holds this many entries (default 10,000). */
  chunkEntries?: number;
};

export type LogWriter = {
  /** Appends one entry to the current chunk; resolves once it is stored. */
  append(entry: HistoryEntry): Promise<void>;
  /** Appends every entry of `entries`, each as it comes. */
  consume(entries: AsyncIterable<HistoryEntry>): Promise<void>;
  /** Closes the current chunk: the next entry starts a new one. */
  closeChunk(): void;
  /** The path of the current chunk, if one is open. */
  readonly chunk: string | undefined;
};

export type ReadOptions = {
  /** Keep reading as the instance writes, until its `end` entry or the signal aborts. */
  follow?: boolean;
  signal?: AbortSignal;
};

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** One log line as its entry. */
const parseLine = (line: string) => JSON.parse(line) as HistoryEntry;

/**
 * A chunk cut after `stamp`: its bytes as they are when every entry is at or before it, its
 * entries up to it otherwise; undefined when none is. A torn last line is left out.
 */
export function cutChunk(bytes: Uint8Array, stamp: string): Uint8Array | undefined {
  const text = decoder.decode(bytes);
  const complete = text.slice(0, text.lastIndexOf("\n") + 1);
  const lines = complete.split("\n").filter(Boolean);
  const kept = lines.filter((line) => parseLine(line).stamp <= stamp);
  if (!kept.length) return undefined;
  if (kept.length === lines.length && complete.length === text.length) return bytes;
  return encoder.encode(`${kept.join("\n")}\n`);
}

/** The names of an instance's log chunks, in order. */
export const listChunks = (store: RunStore, run: string, instance: string) =>
  chunkNames(store, logFolder(run, instance));

/** Wakes readers following an instance whenever its writer appends. */
class Notifier {
  private readonly versions = new Map<string, number>();
  private readonly waiters = new Map<string, Set<() => void>>();

  version(key: string): number {
    return this.versions.get(key) ?? 0;
  }

  notify(key: string) {
    this.versions.set(key, this.version(key) + 1);
    const waiting = this.waiters.get(key);
    this.waiters.delete(key);
    for (const wake of waiting ?? []) wake();
  }

  /** Resolves when `key` changes after `version`, or when `signal` aborts. */
  wait(key: string, version: number, signal?: AbortSignal): Promise<void> {
    if (this.version(key) !== version || signal?.aborted) return Promise.resolve();
    return new Promise((resolve) => {
      const set = this.waiters.get(key) ?? new Set();
      const wake = () => {
        signal?.removeEventListener("abort", wake);
        set.delete(wake);
        resolve();
      };
      set.add(wake);
      this.waiters.set(key, set);
      signal?.addEventListener("abort", wake, { once: true });
    });
  }
}

async function readText(store: RunStore, path: string): Promise<string> {
  let text = "";
  for await (const bytes of store.files.read(path)) text += decoder.decode(bytes, { stream: true });
  return text + decoder.decode();
}

/** The chunk names of an instance's log, in stamp order. */
async function chunkNames(store: RunStore, folder: string): Promise<string[]> {
  const names: string[] = [];
  if (!(await store.files.exists(folder))) return names;
  for await (const entry of store.files.list(folder)) {
    if (entry.kind === "file" && chunkStamp(entry.name) !== undefined) names.push(entry.name);
  }
  return names.sort();
}

export class HistoryLog {
  private readonly notifier = new Notifier();
  private readonly chunkBytes: number;
  private readonly chunkEntries: number;

  constructor(
    readonly store: RunStore,
    options: LogOptions = {},
  ) {
    this.chunkBytes = options.chunkBytes ?? LOG_CHUNK_LIMITS.bytes;
    this.chunkEntries = options.chunkEntries ?? LOG_CHUNK_LIMITS.entries;
  }

  /** A writer of an instance's log. Its first entry starts a new chunk. */
  writer(run: string, instance: string): LogWriter {
    const key = `${run}/${instance}`;
    let chunk: { path: string; text: string; bytes: number; entries: number } | undefined;
    // Appends run one at a time: a store without `append` rewrites the whole chunk, and two
    // writes at once could land out of order and drop an entry.
    let queue: Promise<unknown> = Promise.resolve();
    // A hashed instance folder names its instance before its first entry (core/layout.ts).
    const idPath = instanceIdPath(instance);
    let named = idPath === undefined;
    const append = (entry: HistoryEntry): Promise<void> => {
      const next = queue.then(() => write(entry));
      queue = next.catch(() => {});
      return next;
    };
    const write = async (entry: HistoryEntry) => {
      const line = `${JSON.stringify(entry)}\n`;
      const size = encoder.encode(line).length;
      if (chunk && (chunk.entries >= this.chunkEntries || chunk.bytes + size > this.chunkBytes)) {
        chunk = undefined;
      }
      if (!named && idPath) {
        const full = runFilePath(run, idPath);
        if (!(await this.store.files.exists(full))) {
          await this.store.files.write(full, [encodeInstanceId(instance)]);
        }
        named = true;
      }
      chunk ??= {
        path: chunkFile(run, instance, chunkName(entry.stamp)),
        text: "",
        bytes: 0,
        entries: 0,
      };
      if (!this.store.append) chunk.text += line;
      chunk.bytes += size;
      chunk.entries++;
      if (this.store.append) {
        await this.store.append(chunk.path, encoder.encode(line));
      } else {
        // A FilesApi has no append: the chunk is rewritten whole, so readers see each entry at once.
        await this.store.files.write(chunk.path, [encoder.encode(chunk.text)]);
      }
      this.notifier.notify(key);
    };
    return {
      append,
      async consume(entries) {
        for await (const entry of entries) await append(entry);
      },
      closeChunk() {
        chunk = undefined;
      },
      get chunk() {
        return chunk?.path;
      },
    };
  }

  /** The entries of one instance after `since` (all when absent), across its chunks. */
  async *entries(
    run: string,
    instance: string,
    since?: string,
    options: ReadOptions = {},
  ): AsyncGenerator<HistoryEntry> {
    const folder = logFolder(run, instance);
    const key = `${run}/${instance}`;
    let last = since;
    for (;;) {
      if (options.signal?.aborted) return;
      const version = this.notifier.version(key);
      let ended = false;
      const names = await chunkNames(this.store, folder);
      // Skip chunks that end at or before `last`: those whose successor starts at or before it.
      let first = 0;
      if (last !== undefined) {
        const after = last;
        while (first + 1 < names.length && (chunkStamp(names[first + 1]) as string) <= after)
          first++;
      }
      for (const name of names.slice(first)) {
        const text = await readText(this.store, chunkFile(run, instance, name));
        // An appended line becomes readable only with its newline: a torn last line is skipped.
        const complete = text.slice(0, text.lastIndexOf("\n") + 1);
        for (const line of complete.split("\n")) {
          if (!line) continue;
          const entry = parseLine(line);
          // An instance that has ended writes nothing more, even when its end entry is skipped.
          if (entry.type === "end") ended = true;
          if (last !== undefined && entry.stamp <= last) continue;
          last = entry.stamp;
          yield entry;
        }
      }
      if (!options.follow || ended) return;
      await this.notifier.wait(key, version, options.signal);
    }
  }

  /**
   * The entries of one instance before `before` (all when absent), newest first: its chunks from
   * the last one back, each read only once the reader reaches it.
   */
  async *entriesBefore(
    run: string,
    instance: string,
    before?: string,
  ): AsyncGenerator<HistoryEntry> {
    const names = await chunkNames(this.store, logFolder(run, instance));
    for (let i = names.length - 1; i >= 0; i--) {
      // A chunk starting at or after `before` holds nothing before it.
      if (before !== undefined && (chunkStamp(names[i]) as string) >= before) continue;
      const text = await readText(this.store, chunkFile(run, instance, names[i]));
      const complete = text.slice(0, text.lastIndexOf("\n") + 1);
      const lines = complete.split("\n");
      for (let l = lines.length - 1; l >= 0; l--) {
        if (!lines[l]) continue;
        const entry = parseLine(lines[l]);
        if (before !== undefined && entry.stamp >= before) continue;
        yield entry;
      }
    }
  }
}
