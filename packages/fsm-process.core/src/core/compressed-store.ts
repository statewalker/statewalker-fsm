// Compressed run files (prototype of statewalker-fsm#243 option c): a run store whose engine
// formats (run record, snapshots, snapshot blobs, job records, log chunks) are stored deflated,
// read back as they were written. The one owner of the compressed bytes: every other module reads
// and writes the formats as before, through the store this returns.
//
// Stored forms, told apart by their first bytes (JSON and JSON lines never start with 0xF5, which
// is no UTF-8 lead byte), so a store may hold files written before and after compression:
// - plain: the bytes as given (files written before, and every file that is not an engine format);
// - whole (`F5 5A 01`): one deflate-raw stream of the content, for a file written whole;
// - framed (`F5 5A 02`): appended records, each a frame `<varint length><deflate-raw>`; the first
//   frame is deflated on its own, every later one with the first record as its preset dictionary,
//   so a record repeating the chunk's instance id and keys costs a few bytes. A torn last frame (a
//   crash mid-append) is skipped, as a torn last line is.
//
// Only paths under a run folder that `parseRunPath` names as an engine format are compressed:
// `.git/` (git deflates its own objects, and must see the plain content it commits), data, inputs,
// shared files, `instance.id` and everything outside run folders stay plain.
import { deflateRaw, inflateRaw } from "pako";
import { parseRunPath, RUNS_ROOT } from "./layout.ts";
import type { RunFiles, RunStore } from "./ports.ts";

const MAGIC = [0xf5, 0x5a] as const;
const WHOLE = 0x01;
const FRAMED = 0x02;
const LEVEL = 6;
/** First records kept as dictionaries of open chunks, by path. */
const DICTIONARIES = 4_096;

const COMPRESSED_KINDS = new Set(["record", "snapshot", "blob", "log", "job"]);

/** Whether the file at `path` (in the run store) is stored compressed. */
export function isCompressedPath(path: string): boolean {
  const prefix = `${RUNS_ROOT}/`;
  if (!path.startsWith(prefix)) return false;
  const rest = path.slice(prefix.length);
  const slash = rest.indexOf("/");
  if (slash < 0) return false;
  const kind = parseRunPath(rest.slice(slash + 1))?.kind;
  return kind !== undefined && COMPRESSED_KINDS.has(kind);
}

const concat = (parts: Uint8Array[]): Uint8Array => {
  if (parts.length === 1) return parts[0];
  let size = 0;
  for (const p of parts) size += p.byteLength;
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.byteLength;
  }
  return out;
};

const formOf = (bytes: Uint8Array) =>
  bytes.length >= 3 && bytes[0] === MAGIC[0] && bytes[1] === MAGIC[1] ? bytes[2] : undefined;

const header = (form: number) => Uint8Array.of(MAGIC[0], MAGIC[1], form);

function varint(n: number): Uint8Array {
  const out: number[] = [];
  while (n >= 0x80) {
    out.push((n & 0x7f) | 0x80);
    n >>>= 7;
  }
  out.push(n);
  return Uint8Array.from(out);
}

/** A record as a frame: deflated alone (the first) or with the first record as dictionary. */
function frame(record: Uint8Array, dictionary?: Uint8Array): Uint8Array {
  const body = deflateRaw(record, { level: LEVEL, ...(dictionary ? { dictionary } : {}) });
  return concat([varint(body.length), body]);
}

/** The records of a framed file; a torn last frame is skipped. */
function* frames(bytes: Uint8Array): Generator<Uint8Array> {
  let at = 3;
  let dictionary: Uint8Array | undefined;
  while (at < bytes.length) {
    let length = 0;
    let shift = 0;
    let b: number;
    do {
      if (at >= bytes.length) return;
      b = bytes[at++];
      length |= (b & 0x7f) << shift;
      shift += 7;
    } while (b & 0x80);
    if (at + length > bytes.length) return;
    const body = bytes.subarray(at, at + length);
    at += length;
    const record = inflateRaw(body, dictionary ? { dictionary } : {});
    dictionary ??= record;
    yield record;
  }
}

/** The content stored as `bytes`, in any of the forms. */
export function decodeStored(bytes: Uint8Array): Uint8Array {
  const form = formOf(bytes);
  if (form === WHOLE) return inflateRaw(bytes.subarray(3));
  if (form === FRAMED) return concat([...frames(bytes)]);
  return bytes;
}

/** `content` in the whole form. */
export const encodeWhole = (content: Uint8Array): Uint8Array =>
  concat([header(WHOLE), deflateRaw(content, { level: LEVEL })]);

async function readAll(parts: AsyncIterable<Uint8Array>): Promise<Uint8Array> {
  const all: Uint8Array[] = [];
  for await (const p of parts) all.push(p);
  return all.length ? concat(all) : new Uint8Array(0);
}

/** `store`, with the engine formats of its run folders stored compressed. */
export function compressedRunStore(store: RunStore): RunStore {
  const inner = store.files;
  /** The first record of each framed file this store appended to: its frames' dictionary. */
  const dictionaries = new Map<string, Uint8Array>();
  const remember = (path: string, record: Uint8Array) => {
    if (dictionaries.size >= DICTIONARIES) {
      const oldest = dictionaries.keys().next().value;
      if (oldest !== undefined) dictionaries.delete(oldest);
    }
    dictionaries.set(path, record);
  };

  const own: RunFiles = {
    read(path, options) {
      if (!isCompressedPath(path)) return inner.read(path, options);
      return (async function* () {
        const content = decodeStored(await readAll(inner.read(path)));
        const start = options?.start ?? 0;
        const end = options?.length !== undefined ? start + options.length : content.length;
        if (start >= content.length) return;
        yield content.subarray(start, Math.min(end, content.length));
      })();
    },
    async write(path, content) {
      dictionaries.delete(path);
      if (!isCompressedPath(path)) return inner.write(path, content);
      const parts: Uint8Array[] = [];
      for await (const p of content) parts.push(p);
      await inner.write(path, [encodeWhole(concat(parts))]);
    },
    list: (path, options) => inner.list(path, options),
    exists: (path) => inner.exists(path),
    remove(path) {
      dictionaries.delete(path);
      return inner.remove(path);
    },
  };
  const files = new Proxy(inner, {
    get(target, prop, receiver) {
      if (typeof prop === "string" && Object.hasOwn(own, prop)) return own[prop as keyof RunFiles];
      const value = Reflect.get(target, prop, receiver);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });

  const append = store.append?.bind(store);
  if (!append) return { ...store, files, append: undefined };
  return {
    ...store,
    files,
    async append(path, bytes) {
      if (!isCompressedPath(path)) return append(path, bytes);
      let dictionary = dictionaries.get(path);
      if (!dictionary) {
        const stored = (await inner.exists(path)) ? await readAll(inner.read(path)) : undefined;
        if (stored?.length && formOf(stored) === undefined) {
          // A plain file (written before compression): it stays plain.
          return append(path, bytes);
        }
        if (!stored?.length || formOf(stored) === WHOLE) {
          // A new chunk, or one written whole: framed from here on, its content the first record.
          const first = stored?.length ? concat([decodeStored(stored), bytes]) : bytes;
          const framed = concat([header(FRAMED), frame(first)]);
          if (stored?.length) await inner.write(path, [framed]);
          else await append(path, framed);
          remember(path, first);
          return;
        }
        dictionary = frames(stored).next().value as Uint8Array;
        remember(path, dictionary);
      }
      await append(path, frame(bytes, dictionary));
    },
  };
}
