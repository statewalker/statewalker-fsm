// The run store of a Node host.
import { randomBytes } from "node:crypto";
import {
  closeSync,
  mkdirSync,
  openSync,
  renameSync,
  rmSync,
  writeFileSync,
  writeSync,
} from "node:fs";
import { mkdir, open, readdir, rename, rm } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import { NodeFilesApi } from "@statewalker/webrun-files-node";
import type { RunStore } from "../core/index.ts";

/**
 * The run store of a Node host: run repositories in the folder `rootDir`, through the Node
 * FilesApi, with `append` on files kept open for appending (log chunks grow without being
 * rewritten, one call per entry).
 */
export function nodeRunStore(rootDir: string): RunStore & { readonly rootDir: string } {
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
  async function* listNames(path: string) {
    const folder = path.replace(/\/$/, "");
    let entries: import("node:fs").Dirent[];
    try {
      entries = await readdir(onDisk(path), { withFileTypes: true });
    } catch {
      return;
    }
    const names = entries
      .filter((e) => !e.name.startsWith(".webrun-tmp-") && (e.isFile() || e.isDirectory()))
      .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const e of names) {
      yield {
        name: e.name,
        path: `${folder}/${e.name}`,
        kind: e.isFile() ? ("file" as const) : ("directory" as const),
      };
    }
  }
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
      if (property === "list") {
        // Names only when asked (statewalker-fsm#231): no stat per file, a tenth of the time.
        return (path: string, options?: { recursive?: boolean; stats?: boolean }) =>
          options?.stats === false && !options.recursive
            ? listNames(path)
            : target.list(path, options);
      }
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
