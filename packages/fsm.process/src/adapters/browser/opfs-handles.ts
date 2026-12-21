// The OPFS store's handle cache: directory and file handles by path, so a store call costs one
// lookup in its parent's cached handle instead of one per path segment (each lookup is a round
// trip to the browser process, ~0.2 ms; statewalker-root#775).
//
// Why it is safe with other writers on the same root (other stores, tabs, plain BrowserFilesApi
// instances): Chromium's OPFS handles name a path, not an inode. A handle of a removed entry
// throws `NotFoundError`; once the path is created again the old handle works on the new entry.
// So the cache never answers from memory alone where that could be wrong:
// - `entry` (exists/stats) proves a cached file with one `getFile`, and looks everything else up
//   in the parent: a removed path reads as absent;
// - a call that creates entries under a removed cached folder fails with `NotFoundError`;
//   `retryRemoved` drops the path's cached handles, its ancestors' included, and runs it again,
//   which walks (and creates) the path from the root.
// The store drops what it removes or moves itself with `forget`.
import { basename, dirname, normalizePath } from "@statewalker/webrun-files";

/** A file handle, with the sync access handle of dedicated Workers. */
export type FileHandle = FileSystemFileHandle & {
  createSyncAccessHandle?(): Promise<{
    getSize(): number;
    read(buffer: Uint8Array, options: { at: number }): number;
    write(buffer: Uint8Array, options: { at: number }): number;
    truncate(size: number): void;
    flush(): void;
    close(): void;
  }>;
};

/** What stands at a path: a file (with its `File` when the lookup read it) or a directory. */
export type OpfsEntry =
  | { kind: "file"; handle: FileHandle; file?: File }
  | { kind: "directory"; handle: FileSystemDirectoryHandle };

export type HandleCache = {
  /** The directory at `path`, created with its parents when `create`; undefined when absent. */
  dir(path: string, create: boolean): Promise<FileSystemDirectoryHandle | undefined>;
  /** The file at `path`, created when `create`; undefined when absent or a directory. */
  file(path: string, create: boolean): Promise<FileHandle | undefined>;
  /**
   * The cached handle of the file at `path`, unproved (undefined when none is cached): for a call
   * whose native operation fails on a removed file, as `move()` does.
   */
  cachedFile(path: string): FileHandle | undefined;
  /** Caches `handle` as the file at `path`: a handle a native `move()` just moved there. */
  remember(path: string, handle: FileHandle): void;
  /** What stands at `path` now (proved, never answered from the cache alone). */
  entry(path: string): Promise<OpfsEntry | undefined>;
  /** Drops the cached handles of `path` and of everything under it. */
  forget(path: string): void;
  /**
   * Drops the cached handles of `path` itself only, as a file or a folder (a lookup, not a scan of
   * the cache): for a path that holds no folder with cached handles under it.
   */
  forgetFile(path: string): void;
  /**
   * Runs `task`, which creates entries at `path`, once more after a `NotFoundError` (a cached
   * folder on the way was removed by someone else), with `path`'s cached handles and its
   * ancestors' dropped. `task` must fail before it consumes any content.
   */
  retryRemoved<T>(path: string, task: () => Promise<T>): Promise<T>;
};

export const errorName = (error: unknown) => (error as { name?: string } | null)?.name;
const isAbsent = (error: unknown) =>
  errorName(error) === "NotFoundError" || errorName(error) === "TypeMismatchError";

/** A handle cache over `root`. Paths are FilesApi paths, normalized here. */
export function handleCache(root: FileSystemDirectoryHandle): HandleCache {
  const dirs = new Map<string, Promise<FileSystemDirectoryHandle>>();
  const files = new Map<string, FileHandle>();

  async function dir(
    path: string,
    create: boolean,
  ): Promise<FileSystemDirectoryHandle | undefined> {
    const key = normalizePath(path);
    if (key === "/") return root;
    const cached = dirs.get(key);
    if (cached) {
      try {
        return await cached;
      } catch {
        // a lookup that failed (another call's): look it up again below
        if (dirs.get(key) === cached) dirs.delete(key);
      }
    }
    const parent = await dir(dirname(key), create);
    if (!parent) return undefined;
    const lookup = parent.getDirectoryHandle(basename(key), { create });
    dirs.set(key, lookup);
    try {
      return await lookup;
    } catch (error) {
      if (dirs.get(key) === lookup) dirs.delete(key);
      if (!create && isAbsent(error)) return undefined;
      throw error;
    }
  }

  async function file(path: string, create: boolean) {
    const key = normalizePath(path);
    const cached = files.get(key);
    if (cached) return cached;
    if (key === "/") return undefined;
    const parent = await dir(dirname(key), create);
    if (!parent) return undefined;
    try {
      const handle = (await parent.getFileHandle(basename(key), { create })) as FileHandle;
      files.set(key, handle);
      return handle;
    } catch (error) {
      if (!create && isAbsent(error)) return undefined;
      throw error;
    }
  }

  async function entry(path: string): Promise<OpfsEntry | undefined> {
    const key = normalizePath(path);
    if (key === "/") return { kind: "directory", handle: root };
    const cached = files.get(key);
    if (cached) {
      try {
        return { kind: "file", handle: cached, file: await cached.getFile() };
      } catch {
        files.delete(key);
      }
    }
    const parent = await dir(dirname(key), false);
    if (!parent) return undefined;
    try {
      const handle = (await parent.getFileHandle(basename(key))) as FileHandle;
      files.set(key, handle);
      return { kind: "file", handle };
    } catch (error) {
      if (errorName(error) !== "TypeMismatchError") {
        // Absent: a cached folder there was removed. Every cached handle under a path has that
        // path's folder cached (`file` and `dir` cache the way down), so without one there is
        // nothing to scan the cache for: a miss per new file did so, growing with the cache.
        if (dirs.has(key)) forget(key);
        else files.delete(key);
        return undefined;
      }
    }
    const handle = await dir(key, false);
    return handle && { kind: "directory", handle };
  }

  const cachedFile = (path: string) => files.get(normalizePath(path));
  function remember(path: string, handle: FileHandle) {
    const key = normalizePath(path);
    dirs.delete(key);
    files.set(key, handle);
  }

  function forgetFile(path: string) {
    const key = normalizePath(path);
    files.delete(key);
    dirs.delete(key);
  }

  function forget(path: string) {
    const key = normalizePath(path);
    const under = key === "/" ? "/" : `${key}/`;
    for (const cache of [dirs, files] as Map<string, unknown>[]) {
      for (const k of [...cache.keys()]) if (k === key || k.startsWith(under)) cache.delete(k);
    }
  }

  async function retryRemoved<T>(path: string, task: () => Promise<T>): Promise<T> {
    try {
      return await task();
    } catch (error) {
      if (errorName(error) !== "NotFoundError") throw error;
      const key = normalizePath(path);
      forget(key);
      for (let up = dirname(key); up !== "/"; up = dirname(up)) dirs.delete(up);
      return task();
    }
  }

  return { dir, file, cachedFile, remember, entry, forget, forgetFile, retryRemoved };
}
