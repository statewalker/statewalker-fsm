// Log streams: a writer appends each entry, at once, to the instance's current log chunk; a reader
// reads an instance's entries across its chunks, after a stamp, and follows a live instance.
// Chunks are `<instance folder>/log/<stamp of the first entry>.jsonl` (see core/layout.ts).
import {
  chunkFile,
  chunkName,
  chunkStamp,
  encodeInstanceId,
  type InstanceSnapshot,
  instanceIdPath,
  LOG_CHUNK_LIMITS,
  logFolder,
  parentInstance,
  type RunStore,
  runFilePath,
} from "../core/index.ts";
import type { HistoryEntry } from "./entries.ts";
import { restoredInstance, storedInstance } from "./run-files.ts";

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

/** One log line as its entry, as stored (only its stamp and type are read). */
const parseLine = (line: string) => JSON.parse(line) as HistoryEntry;

/**
 * An entry of `instance`'s log as its line stores it (layout 2, statewalker-fsm#243): without its
 * `instance` (the log's folder names it), a `start`'s parent without its (the path's prefix), and
 * a `migrate`'s snapshot without either. Ids that do not follow from the folder are kept.
 */
export function encodeEntry(entry: HistoryEntry, instance: string): string {
  if (entry.instance !== instance) return `${JSON.stringify(entry)}\n`;
  const { instance: _instance, ...rest } = entry;
  const out: Record<string, unknown> = rest;
  if (
    entry.type === "start" &&
    entry.parent &&
    entry.parent.instance === parentInstance(instance)
  ) {
    const { instance: _parent, ...parent } = entry.parent;
    out.parent = parent;
  }
  if (entry.type === "migrate" && entry.snapshot.instance === instance) {
    out.snapshot = storedInstance(entry.snapshot);
  }
  return `${JSON.stringify(out)}\n`;
}

/** A line of `instance`'s log as its entry, its ids rebuilt (layout 1 lines hold them). */
export function decodeEntry(line: string, instance: string): HistoryEntry {
  const stored = JSON.parse(line) as Record<string, unknown>;
  if (stored.instance !== undefined) return stored as HistoryEntry;
  const { stamp, type, ...rest } = stored;
  const entry = { stamp, type, instance, ...rest } as HistoryEntry;
  if (entry.type === "start" && entry.parent) {
    const parent = entry.parent as Partial<typeof entry.parent>;
    const of = parentInstance(instance);
    if (parent.instance === undefined && of !== undefined) {
      entry.parent = { instance: of, ...parent } as typeof entry.parent;
    }
  }
  if (entry.type === "migrate") {
    entry.snapshot = restoredInstance<InstanceSnapshot>(entry.snapshot, instance);
  }
  return entry;
}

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

/** How many instances' chunk lists a log keeps (the least recently read are dropped first). */
const CHUNK_LISTS = 10_000;

/**
 * The chunk names of instances' logs, kept between reads (statewalker-fsm#248): listing a log
 * folder costs its whole length (a stat per chunk on Node), so a page would cost the history's
 * length. A run folder's chunks are only added while it exists: the log's writers add the chunks
 * they start, and a reader lists again where a list kept may be behind, at the end of a log that
 * has not ended (another history may write it) and when a kept chunk reads empty (the run folder
 * was removed).
 */
class ChunkLists {
  private readonly lists = new Map<string, { names: string[]; ended: boolean }>();
  /**
   * The chunks this log's writers started, by instance: a listing may run before a chunk's first
   * write lands, and must not drop it.
   */
  private readonly started = new Map<string, Set<string>>();

  constructor(private readonly store: RunStore) {}

  private keep(key: string, list: { names: string[]; ended: boolean }) {
    this.lists.delete(key);
    this.lists.set(key, list);
    if (this.lists.size > CHUNK_LISTS) {
      this.lists.delete(this.lists.keys().next().value as string);
    }
    return list;
  }

  /** The instance's chunk names, kept or listed (`fresh`: listed now). */
  async get(
    run: string,
    instance: string,
    fresh = false,
  ): Promise<{ names: string[]; ended: boolean }> {
    const key = `${run}/${instance}`;
    const kept = this.lists.get(key);
    if (kept && !fresh) return this.keep(key, kept);
    const listed = await chunkNames(this.store, logFolder(run, instance));
    const ours = this.started.get(key);
    const names = ours ? [...new Set([...listed, ...ours])].sort() : listed;
    return this.keep(key, { names, ended: false });
  }

  /** A writer started the chunk `name`. */
  added(run: string, instance: string, name: string) {
    const key = `${run}/${instance}`;
    const ours = this.started.get(key) ?? new Set();
    ours.add(name);
    this.started.set(key, ours);
    const kept = this.lists.get(key);
    if (!kept || kept.names.includes(name)) return;
    kept.names.push(name);
    kept.names.sort();
  }

  /** The instance's log holds its `end` entry: it writes no more chunks. */
  ended(run: string, instance: string, written = false) {
    const key = `${run}/${instance}`;
    // Every chunk the writer started is stored now: a listing finds them.
    if (written) this.started.delete(key);
    const kept = this.lists.get(key);
    if (kept) kept.ended = true;
  }

  /** Forgets every list of a run (its folder was removed). */
  forget(run: string) {
    for (const map of [this.lists, this.started]) {
      for (const key of map.keys()) if (key.startsWith(`${run}/`)) map.delete(key);
    }
  }
}

export class HistoryLog {
  private readonly notifier = new Notifier();
  private readonly chunkBytes: number;
  private readonly chunkEntries: number;
  private readonly chunks: ChunkLists;

  constructor(
    readonly store: RunStore,
    options: LogOptions = {},
  ) {
    this.chunkBytes = options.chunkBytes ?? LOG_CHUNK_LIMITS.bytes;
    this.chunkEntries = options.chunkEntries ?? LOG_CHUNK_LIMITS.entries;
    this.chunks = new ChunkLists(store);
  }

  /** Forgets what the log keeps of a run whose folder was removed. */
  forget(run: string) {
    this.chunks.forget(run);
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
      const line = encodeEntry(entry, instance);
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
      if (!chunk) {
        const name = chunkName(entry.stamp);
        chunk = { path: chunkFile(run, instance, name), text: "", bytes: 0, entries: 0 };
        this.chunks.added(run, instance, name);
      }
      if (!this.store.append) chunk.text += line;
      chunk.bytes += size;
      chunk.entries++;
      if (this.store.append) {
        await this.store.append(chunk.path, encoder.encode(line));
      } else {
        // A FilesApi has no append: the chunk is rewritten whole, so readers see each entry at once.
        await this.store.files.write(chunk.path, [encoder.encode(chunk.text)]);
      }
      if (entry.type === "end") this.chunks.ended(run, instance, true);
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
    const key = `${run}/${instance}`;
    let last = since;
    for (;;) {
      if (options.signal?.aborted) return;
      const version = this.notifier.version(key);
      let ended = false;
      let list = await this.chunks.get(run, instance);
      let fresh = false;
      /**
       * The last chunk read. Read again after a listing: it may have grown before a newer chunk
       * started (the entries given already are skipped by their stamps).
       */
      let done: string | undefined;
      let more = true;
      while (more) {
        more = false;
        const after = done;
        const names = after === undefined ? list.names : list.names.filter((n) => n >= after);
        // Skip chunks that end at or before `last`: those whose successor starts at or before it.
        let first = 0;
        if (last !== undefined) {
          const until = last;
          while (first + 1 < names.length && (chunkStamp(names[first + 1]) as string) <= until)
            first++;
        }
        for (const name of names.slice(first)) {
          const text = await readText(this.store, chunkFile(run, instance, name));
          if (!text && !fresh) {
            // A chunk is never empty: the list kept is behind a removed run folder.
            list = await this.chunks.get(run, instance, true);
            fresh = true;
            more = true;
            break;
          }
          // An appended line becomes readable only with its newline: a torn last line is skipped.
          const complete = text.slice(0, text.lastIndexOf("\n") + 1);
          for (const line of complete.split("\n")) {
            if (!line) continue;
            const entry = decodeEntry(line, instance);
            // An instance that has ended writes nothing more, even when its end entry is skipped.
            if (entry.type === "end") ended = true;
            if (last !== undefined && entry.stamp <= last) continue;
            last = entry.stamp;
            yield entry;
          }
          done = name;
        }
        if (more) continue;
        if (ended) this.chunks.ended(run, instance);
        // At the end of a log that may go on: another history may have started chunks since.
        if (!ended && !list.ended && !fresh) {
          list = await this.chunks.get(run, instance, true);
          fresh = true;
          more = true;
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
    // The newest chunks of a log that may go on are known only by listing it.
    let list = await this.chunks.get(run, instance);
    let fresh = false;
    if (!list.ended) {
      list = await this.chunks.get(run, instance, true);
      fresh = true;
    }
    let names = list.names;
    for (let i = names.length - 1; i >= 0; i--) {
      // A chunk starting at or after `before` holds nothing before it.
      if (before !== undefined && (chunkStamp(names[i]) as string) >= before) continue;
      const text = await readText(this.store, chunkFile(run, instance, names[i]));
      if (!text && !fresh) {
        // A chunk is never empty: the list kept is behind a removed run folder. List it again,
        // and go on below the entries given already.
        list = await this.chunks.get(run, instance, true);
        fresh = true;
        names = list.names;
        i = names.length;
        continue;
      }
      const complete = text.slice(0, text.lastIndexOf("\n") + 1);
      const lines = complete.split("\n");
      for (let l = lines.length - 1; l >= 0; l--) {
        if (!lines[l]) continue;
        const entry = decodeEntry(lines[l], instance);
        if (before !== undefined && entry.stamp >= before) continue;
        before = entry.stamp;
        yield entry;
      }
    }
  }
}
