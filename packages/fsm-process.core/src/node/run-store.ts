// The run store of a Node host.
import { randomBytes } from "node:crypto";
import { type FileHandle, mkdir, open, rename, rm } from "node:fs/promises";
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
  /**
   * An atomic write in fewer calls than the FilesApi's: a temporary file beside the target (named
   * as NodeFilesApi names its own, so its `list` hides it), then a rename over the target; the
   * folder is made only when missing. Run store files are plain files: no symbolic links or
   * modes to keep.
   */
  const write = async (
    path: string,
    content: Iterable<Uint8Array> | AsyncIterable<Uint8Array>,
  ): Promise<void> => {
    const full = onDisk(path);
    if (full === root) throw Object.assign(new Error(`EISDIR: ${path}`), { code: "EISDIR" });
    const tmp = join(dirname(full), `.webrun-tmp-${randomBytes(8).toString("hex")}`);
    let handle: Awaited<ReturnType<typeof open>>;
    try {
      handle = await open(tmp, "wx");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      await mkdir(dirname(full), { recursive: true });
      handle = await open(tmp, "wx");
    }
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
  const appending = new Map<string, Promise<FileHandle>>();
  const MAX_OPEN = 32;
  const close = async (full: string) => {
    const handle = appending.get(full);
    appending.delete(full);
    await (await handle?.catch(() => undefined))?.close().catch(() => {});
  };
  const closeBelow = async (path: string) => {
    const full = onDisk(path);
    for (const open of [...appending.keys()]) {
      if (open === full || open.startsWith(full + sep)) await close(open);
    }
  };
  const openForAppend = (full: string): Promise<FileHandle> => {
    let handle = appending.get(full);
    if (handle) {
      appending.delete(full);
      appending.set(full, handle);
      return handle;
    }
    handle = open(full, "a").catch(async (error: NodeJS.ErrnoException) => {
      // A chunk's first entry: its folder may not exist yet (one mkdir per chunk).
      if (error.code !== "ENOENT") throw error;
      await mkdir(dirname(full), { recursive: true });
      return open(full, "a");
    });
    handle.catch(() => appending.delete(full));
    appending.set(full, handle);
    if (appending.size > MAX_OPEN) void close(appending.keys().next().value as string);
    return handle;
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
      const handle = await openForAppend(onDisk(path));
      let written = 0;
      while (written < bytes.length) {
        written += (await handle.write(bytes, written, bytes.length - written)).bytesWritten;
      }
    },
  };
}
