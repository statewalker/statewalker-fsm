// Log streams: a writer appends each entry, at once, to the instance's current log chunk; a reader
// reads an instance's entries across its chunks, after a stamp, and follows a live instance.
// Chunks are `<instance folder>/log/<stamp of the first entry>.jsonl` (see core/layout.ts).
import {
  chunkFile,
  chunkName,
  chunkStamp,
  encodeInstanceId,
  FILE_EXTENT,
  type InstanceSnapshot,
  instanceIdPath,
  LOG_CHUNK_LIMITS,
  logFolder,
  parentInstance,
  type RunStore,
  runFilePath,
  textPieces,
  utf8Extents,
  utf8Length,
  utf8Lines,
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

/** Stands for a long `content` while the rest of its entry is encoded (unique per process). */
const HOLE = `\u0000content:${Math.random().toString(36).slice(2)}\u0000`;

/** The UTF-8 bytes of text pieces, in extents. */
function* extentsOf(pieces: Iterable<string>): Generator<Uint8Array> {
  for (const piece of pieces) yield* utf8Extents(piece);
}

/**
 * An entry's line (its JSON and a newline) as text pieces, and its UTF-8 size (statewalker-fsm#227):
 * the bytes `JSON.stringify(entry)` gives, but a long `content` (a written file's text) is
 * encoded piece by piece, never as one more whole copy of it.
 */
function linePieces(entry: Record<string, unknown>): {
  pieces: () => Iterable<string>;
  bytes: number;
} {
  const content = (entry as { content?: unknown }).content;
  if (typeof content !== "string" || content.length <= FILE_EXTENT) {
    const line = `${JSON.stringify(entry)}\n`;
    return { pieces: () => [line], bytes: utf8Length(line) };
  }
  const json = JSON.stringify({ ...entry, content: HOLE });
  const hole = json.indexOf(`"content":${JSON.stringify(HOLE)}`) + '"content":'.length;
  const head = `${json.slice(0, hole)}"`;
  const tail = `"${json.slice(hole + JSON.stringify(HOLE).length)}\n`;
  // A piece's escapes are those of the whole string: no piece cuts a surrogate pair.
  const escaped = function* () {
    for (const piece of textPieces(content, FILE_EXTENT >> 2))
      yield JSON.stringify(piece).slice(1, -1);
  };
  let bytes = utf8Length(head) + utf8Length(tail);
  for (const piece of escaped()) bytes += utf8Length(piece);
  return {
    pieces: function* () {
      yield head;
      yield* escaped();
      yield tail;
    },
    bytes,
  };
}

/**
 * An entry of `instance`'s log as its line stores it (layout 2, statewalker-fsm#243): without its
 * `instance` (the log's folder names it), a `start`'s parent without its (the path's prefix), and
 * a `migrate`'s snapshot without either. Ids that do not follow from the folder are kept.
 */
export function encodeEntry(entry: HistoryEntry, instance: string): string {
  return `${JSON.stringify(storedEntry(entry, instance))}\n`;
}

/** An entry as `instance`'s log stores it: its ids relative to the instance (layout 2). */
function storedEntry(entry: HistoryEntry, instance: string): Record<string, unknown> {
  if (entry.instance !== instance) return entry;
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
  return out;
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

/**
 * The complete lines of a chunk, read in extents (a torn last line is left out); `any` resolves
 * once the chunk is known to hold bytes or not.
 */
function chunkLines(
  store: RunStore,
  path: string,
): AsyncIterable<string> & { any: Promise<boolean> } {
  const content = store.files.read(path)[Symbol.asyncIterator]();
  const first = content.next();
  const any = first.then((r) => !r.done && r.value.length > 0);
  const replay: AsyncIterable<Uint8Array> = {
    async *[Symbol.asyncIterator]() {
      try {
        for (let next = await first; !next.done; next = await content.next()) yield next.value;
      } finally {
        // A reader that stops early closes the store's read (a Node file handle, say).
        await content.return?.();
      }
    },
  };
  return Object.assign(utf8Lines(replay), { any });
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
    let chunk:
      | { path: string; text: string; bytes: number; entries: number; full?: true }
      | undefined;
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
      const line = linePieces(storedEntry(entry, instance));
      const size = line.bytes;
      if (
        chunk &&
        (chunk.full ||
          chunk.entries >= this.chunkEntries ||
          chunk.bytes + size > this.chunkBytes ||
          size > FILE_EXTENT)
      ) {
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
      chunk.bytes += size;
      chunk.entries++;
      if (size > FILE_EXTENT) {
        // A long line (a large file written) is a chunk of its own, written in extents, never
        // held whole as bytes (statewalker-fsm#227): an append takes whole lines.
        await this.store.files.write(chunk.path, extentsOf(line.pieces()));
        chunk.full = true;
      } else if (this.store.append) {
        await this.store.append(chunk.path, encoder.encode([...line.pieces()].join("")));
      } else {
        // A FilesApi has no append: the chunk is rewritten whole, so readers see each entry at once.
        chunk.text += [...line.pieces()].join("");
        await this.store.files.write(chunk.path, utf8Extents(chunk.text));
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
          const lines = chunkLines(this.store, chunkFile(run, instance, name));
          if (!(await lines.any) && !fresh) {
            // A chunk is never empty: the list kept is behind a removed run folder.
            list = await this.chunks.get(run, instance, true);
            fresh = true;
            more = true;
            break;
          }
          // An appended line becomes readable only with its newline: a torn last line is skipped.
          for await (const line of lines) {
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
      const lines: string[] = [];
      for await (const line of chunkLines(this.store, chunkFile(run, instance, names[i]))) {
        lines.push(line);
      }
      if (!lines.length && !fresh) {
        // A chunk is never empty: the list kept is behind a removed run folder. List it again,
        // and go on below the entries given already.
        list = await this.chunks.get(run, instance, true);
        fresh = true;
        names = list.names;
        i = names.length;
        continue;
      }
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
