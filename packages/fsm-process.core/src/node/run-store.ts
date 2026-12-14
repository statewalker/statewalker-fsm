// The run store of a Node host.
import { randomBytes } from "node:crypto";
import {
  accessSync,
  closeSync,
  type Dirent,
  fstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
  writeSync,
} from "node:fs";
import { mkdir, open, rename, rm } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import {
  type FileInfo,
  joinPath,
  type ListOptions,
  listInPathOrder,
  normalizePath,
  type ReadOptions,
} from "@statewalker/webrun-files";
import { NodeFilesApi } from "@statewalker/webrun-files-node";
import type { RunStore } from "../core/index.ts";
import { type DiskWork, gitOnlyRunStore } from "./git-only-store.ts";

/** PROTOTYPE (statewalker-root#780): what reached the disk, across this process's run stores. */
export const diskWork: DiskWork & { appends: number; bytesAppended: number } = {
  writes: 0,
  bytesWritten: 0,
  reads: 0,
  lists: 0,
  appends: 0,
  bytesAppended: 0,
};

/**
 * The Node run store; with FSM_GIT_ONLY=close|append in the environment, the git-only prototype
 * over it (node/git-only-store.ts): `close` closes a log chunk at every commit, `append` keeps it
 * open (its blob rewritten at each commit).
 */
export function nodeRunStore(rootDir: string): RunStore & { readonly rootDir: string } {
  const disk = diskRunStore(rootDir);
  const mode = process.env.FSM_GIT_ONLY;
  if (mode === "close" || mode === "append") {
    return {
      ...gitOnlyRunStore(disk, { closeChunks: mode === "close", diskWork }),
      rootDir: disk.rootDir,
    };
  }
  // Counted as the git-only store counts its disk work.
  const files = new Proxy(disk.files, {
    get(target, prop) {
      const value = Reflect.get(target, prop, target);
      if (prop === "write") {
        return async (path: string, content: Iterable<Uint8Array> | AsyncIterable<Uint8Array>) => {
          const parts: Uint8Array[] = [];
          for await (const part of content) parts.push(part);
          diskWork.writes++;
          for (const part of parts) diskWork.bytesWritten += part.length;
          return (value as (p: string, c: Uint8Array[]) => Promise<void>)(path, parts);
        };
      }
      if (prop === "createExclusive" || prop === "move" || prop === "copy") {
        return (...args: unknown[]) => {
          diskWork.writes++;
          if (args[1] instanceof Uint8Array) diskWork.bytesWritten += args[1].length;
          return (value as (...a: unknown[]) => unknown)(...args);
        };
      }
      return value;
    },
  });
  return {
    ...disk,
    files,
    async append(path, bytes) {
      diskWork.appends++;
      diskWork.bytesAppended += bytes.length;
      return disk.append?.(path, bytes);
    },
  };
}

/**
 * The run store of a Node host: run repositories in the folder `rootDir`, through the Node
 * FilesApi, with `append` on files kept open for appending (log chunks grow without being
 * rewritten, one call per entry).
 */
function diskRunStore(rootDir: string): RunStore & { readonly rootDir: string } {
  const root = resolve(rootDir);
  const base = new NodeFilesApi({ rootDir: root });
  const onDisk = (path: string) => {
    const full = resolve(root, `.${sep}${path}`);
    if (full !== root && !full.startsWith(root + sep)) {
      throw new Error(`"${path}" is outside the run store`);
    }
    return full;
  };
  /** Up to this size, a file given whole and an appended entry use synchronous calls. */
  const SMALL = 64 * 1024;
  const joined = (chunks: Uint8Array[]) =>
    chunks.length === 1 ? chunks[0] : Buffer.concat(chunks.map((c) => Buffer.from(c)));
  /**
   * Temporary names as NodeFilesApi names its own (hidden from its `list`): 16 hex digits, 32
   * random bits per store and a counter. A name already taken (another store over the folder, a
   * crash's leftover) is skipped: the exclusive open fails and the next name is tried. Only a
   * temporary this writer created is ever removed.
   */
  let tmpCount = 0;
  const tmpPrefix = randomBytes(4).toString("hex");
  const tmpName = () =>
    `.webrun-tmp-${tmpPrefix}${(++tmpCount % 0x100000000).toString(16).padStart(8, "0")}`;
  const TRIES = 8;
  const taken = (error: unknown) => (error as NodeJS.ErrnoException).code === "EEXIST";
  const missing = (error: unknown) => (error as NodeJS.ErrnoException).code === "ENOENT";

  /** Creates a small temporary file with `bytes` beside `full`, synchronously; its path. */
  const createSmall = (full: string, bytes: Uint8Array): string => {
    for (let attempt = 0; ; attempt++) {
      const tmp = join(dirname(full), tmpName());
      try {
        writeFileSync(tmp, bytes, { flag: "wx" });
        return tmp;
      } catch (error) {
        if (missing(error) && attempt === 0) mkdirSync(dirname(full), { recursive: true });
        else if (!taken(error) || attempt >= TRIES) throw error;
      }
    }
  };

  /** Opens a new temporary file beside `full` for writing; its path and handle. */
  const openTmp = async (full: string) => {
    for (let attempt = 0; ; attempt++) {
      const tmp = join(dirname(full), tmpName());
      try {
        return { tmp, handle: await open(tmp, "wx") };
      } catch (error) {
        if (missing(error) && attempt === 0) await mkdir(dirname(full), { recursive: true });
        else if (!taken(error) || attempt >= TRIES) throw error;
      }
    }
  };

  /**
   * An atomic write in fewer calls than the FilesApi's: a temporary file beside the target, then
   * a rename over the target; the folder is made only when missing. Run store files are plain
   * files: no symbolic links or modes to keep. A small file given whole (a record, a snapshot, a
   * data file) is written with synchronous calls: microseconds each, against a thread-pool round
   * trip per call for the asynchronous ones. Anything larger, or streamed, stays asynchronous.
   */
  const write = async (
    path: string,
    content: Iterable<Uint8Array> | AsyncIterable<Uint8Array>,
  ): Promise<void> => {
    const full = onDisk(path);
    if (full === root) throw Object.assign(new Error(`EISDIR: ${path}`), { code: "EISDIR" });
    const whole = Array.isArray(content) ? (content as Uint8Array[]) : undefined;
    if (whole && whole.reduce((n, c) => n + c.length, 0) <= SMALL) {
      const tmp = createSmall(full, joined(whole));
      try {
        renameSync(tmp, full);
      } catch (error) {
        rmSync(tmp, { force: true });
        throw error;
      }
      return;
    }
    const { tmp, handle } = await openTmp(full);
    try {
      try {
        for await (const chunk of content) await handle.write(chunk);
      } finally {
        await handle.close();
      }
      await rename(tmp, full);
    } catch (error) {
      await rm(tmp, { force: true }).catch(() => {});
      throw error;
    }
  };
  /**
   * The files open for appending (log chunks), the most recent last; a few at a time. Any other
   * change to a path closes the handles at or below it first, so an append never lands in a file
   * replaced or removed meanwhile.
   */
  const appending = new Map<string, number>();
  const MAX_OPEN = 32;
  const close = async (full: string) => {
    const fd = appending.get(full);
    appending.delete(full);
    if (fd !== undefined) closeSync(fd);
  };
  const closeBelow = async (path: string) => {
    const full = onDisk(path);
    for (const open of [...appending.keys()]) {
      if (open === full || open.startsWith(full + sep)) await close(open);
    }
  };
  const openForAppend = (full: string): number => {
    let fd = appending.get(full);
    if (fd !== undefined) {
      appending.delete(full);
      appending.set(full, fd);
      return fd;
    }
    try {
      fd = openSync(full, "a");
    } catch (error) {
      // A chunk's first entry: its folder may not exist yet (one mkdir per chunk).
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      mkdirSync(dirname(full), { recursive: true });
      fd = openSync(full, "a");
    }
    appending.set(full, fd);
    if (appending.size > MAX_OPEN) void close(appending.keys().next().value as string);
    return fd;
  };
  /** Temporaries of writes in flight, as NodeFilesApi names and hides them. */
  const TMP_NAME = /^\.webrun-tmp-[0-9a-f]{16}$/;
  /** Entries stated between two turns of the event loop while a folder is listed. */
  const STAT_BATCH = 1_000;
  /**
   * A folder's direct entries as NodeFilesApi lists them, with synchronous stats: microseconds
   * each, against a thread-pool round trip per entry (the run index's 10,000 entries: 300-450 ms,
   * statewalker-fsm#256), and a file's only when its size or time is read. A turn of the event
   * loop between batches keeps the host responsive.
   */
  /**
   * A listed file whose size and time are stated when first read: a caller that needs names only
   * (a log's chunks, statewalker-fsm#247) states nothing. A file removed before then has neither.
   */
  const lazyFile = (name: string, path: string): FileInfo => {
    let stat: ReturnType<typeof statSync> | null | undefined = null;
    const stated = () => {
      if (stat === null) stat = statSync(onDisk(path), { throwIfNoEntry: false });
      return stat;
    };
    const info = { name, path, kind: "file" } as FileInfo;
    Object.defineProperties(info, {
      size: { enumerable: true, get: () => stated()?.size },
      lastModified: { enumerable: true, get: () => stated()?.mtimeMs },
    });
    return info;
  };
  const readChildren = async (dir: string): Promise<FileInfo[]> => {
    let entries: Dirent[];
    try {
      entries = readdirSync(onDisk(dir), { withFileTypes: true });
    } catch {
      return [];
    }
    const infos: FileInfo[] = [];
    for (let i = 0; i < entries.length; i++) {
      if (i && i % STAT_BATCH === 0) await new Promise((r) => setImmediate(r));
      const entry = entries[i];
      const path = joinPath(dir, entry.name);
      if (entry.isDirectory()) {
        infos.push({ name: entry.name, path, kind: "directory" });
      } else if (entry.isFile()) {
        if (TMP_NAME.test(entry.name)) continue;
        infos.push(lazyFile(entry.name, path));
      } else {
        // A link (or anything else): followed now, as NodeFilesApi does.
        const stat = statSync(onDisk(path), { throwIfNoEntry: false });
        if (!stat) continue;
        infos.push(
          stat.isDirectory()
            ? { name: entry.name, path, kind: "directory" }
            : { name: entry.name, path, kind: "file", size: stat.size, lastModified: stat.mtimeMs },
        );
      }
    }
    return infos;
  };
  const list = (path: string, options?: ListOptions) =>
    listInPathOrder(normalizePath(path), readChildren, options);
  /**
   * A file's bytes as NodeFilesApi reads them; a small one (a record, an index entry) with
   * synchronous calls on one descriptor: the run index's first read of 10,000 entries took 3.7 s
   * read by read, 0.1 s so (statewalker-fsm#256). A larger one is NodeFilesApi's, chunk by chunk.
   */
  async function* read(path: string, options?: ReadOptions): AsyncGenerator<Uint8Array> {
    // A path outside the store throws, as NodeFilesApi's does; a missing file reads nothing.
    const full = onDisk(normalizePath(path));
    let fd: number;
    try {
      fd = openSync(full, "r");
    } catch {
      return;
    }
    let bytes: Uint8Array | undefined;
    try {
      const stat = fstatSync(fd);
      if (!stat.isFile()) return;
      if (stat.size <= SMALL) {
        const start = options?.start ?? 0;
        const end = Math.min(
          options?.length !== undefined ? start + options.length : stat.size,
          stat.size,
        );
        if (start >= end) return;
        bytes = new Uint8Array(end - start);
        let done = 0;
        while (done < bytes.length) {
          const n = readSync(fd, bytes, done, bytes.length - done, start + done);
          if (n === 0) break;
          done += n;
        }
        bytes = bytes.subarray(0, done);
      }
    } finally {
      closeSync(fd);
    }
    if (bytes) {
      if (bytes.length) yield bytes;
      return;
    }
    yield* base.read(path, options);
  }
  const exists = async (path: string) => {
    const full = onDisk(normalizePath(path));
    try {
      accessSync(full);
      return true;
    } catch {
      return false;
    }
  };
  // The Node FilesApi with that write; what changes a path closes its appending handles first.
  const touching = new Set(["remove", "move", "copy"]);
  const files = new Proxy(base, {
    get(target, property) {
      if (property === "write") {
        return async (path: string, content: Iterable<Uint8Array> | AsyncIterable<Uint8Array>) => {
          // A file written whole replaces the one an appending handle holds.
          if (appending.size) {
            const full = onDisk(path);
            if (appending.has(full)) await close(full);
          }
          return write(path, content);
        };
      }
      if (property === "list") return list;
      if (property === "read") return read;
      if (property === "exists") return exists;
      const value = Reflect.get(target, property, target);
      if (typeof value !== "function") return value;
      if (!touching.has(property as string)) return value.bind(target);
      return async (...args: string[]) => {
        for (const path of args.slice(0, 2)) if (typeof path === "string") await closeBelow(path);
        return value.apply(target, args);
      };
    },
  });
  return {
    rootDir: root,
    files,
    async append(path, bytes) {
      // Entries are small: synchronous calls on a file kept open (see `write`).
      const fd = openForAppend(onDisk(path));
      let written = 0;
      while (written < bytes.length) {
        written += writeSync(fd, bytes, written, bytes.length - written);
      }
    },
  };
}
