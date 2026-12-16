import {
  basename,
  dirname,
  type FileInfo,
  type FileStats,
  type FilesApi,
  joinPath,
  listInPathOrder,
  normalizePath,
  removeMovedSource,
} from "@statewalker/webrun-files";
import type { RunFiles, RunStore } from "../../core/index.ts";
import { errorName, type FileHandle, handleCache } from "./opfs-handles.ts";

export type OpfsRunStoreOptions = {
  /** The directory holding the runs; the origin's OPFS root when absent. */
  root?: FileSystemDirectoryHandle;
  /** How long an append handle stays open after its last append, in ms; default 2,000. */
  idleClose?: number;
};

/** An OPFS run store; `close()` closes the files it keeps open for appends. */
export type OpfsRunStore = RunStore & { files: RunFiles & FilesApi; close(): Promise<void> };

type SyncHandle = Awaited<ReturnType<NonNullable<FileHandle["createSyncAccessHandle"]>>>;
type Content = Iterable<Uint8Array> | AsyncIterable<Uint8Array>;

const NEWLINE = 10;
/**
 * The name prefix of the hidden sibling a new file is written to before it is moved into place.
 * Never listed; one left by a crash stays (hidden) until its folder is removed.
 */
const TEMP_PREFIX = ".~opfs-new-";
/**
 * The name suffix of the swap file Chromium keeps beside a file while a writable stream rewrites
 * it (`<name>.crswap`, committed over the file on close). Never listed (statewalker-fsm#320).
 */
const SWAP_SUFFIX = ".crswap";
const READ_ATTEMPTS = 5;
/** Files of a folder whose sizes and times a list asks for at once. */
const LIST_AT_ONCE = 64;

/**
 * The Web Lock `createExclusive` takes, as `@statewalker/webrun-files-browser`'s BrowserFilesApi
 * (0.12) names and asks for it: `webrun-files:opfs:<the root's path in the OPFS><the file's
 * path>`, exclusive, `ifAvailable` (a call finding it held returns false at once). Keeping both
 * the same makes this store and a plain BrowserFilesApi on the same files exclude each other, in
 * any tab or Worker of the origin. A root outside the OPFS gets a lock of this store's own.
 */
const lockName = (rootPath: string, path: string) => `webrun-files:opfs:${rootPath}${path}`;
const LOCK_REQUEST: LockOptions = { mode: "exclusive", ifAvailable: true };

/**
 * The browser's run store on the Origin Private File System: the whole FilesApi the run
 * repositories' git layer uses, over cached directory and file handles (opfs-handles.ts), with
 * BrowserFilesApi's semantics (`@statewalker/webrun-files-browser`).
 *
 * `append` is for line-oriented logs. In a dedicated Worker (where the engine runs) it writes
 * in place through a sync access handle kept open while appends continue (under 1 ms an append),
 * flushed after each; elsewhere through `createWritable` (a few ms). A crash can leave a torn last
 * line: the first append after opening a file cuts it back to its last newline.
 *
 * `read` reads one whole version of a file: a rewrite committed during the read (writes replace
 * the file) makes it start again on the new version, never return a cut one. `write` commits
 * through a writable stream's swap file: a failing source leaves the old file.
 */
export async function opfsRunStore(options: OpfsRunStoreOptions = {}): Promise<OpfsRunStore> {
  const root = options.root ?? (await navigator.storage.getDirectory());
  const idleClose = options.idleClose ?? 2_000;
  const handles = handleCache(root);

  /** Serializes the operations on one path: appends, and writes or removals of that file. */
  const queues = new Map<string, Promise<unknown>>();
  const queued = <T>(path: string, task: () => Promise<T>): Promise<T> => {
    const next = (queues.get(path) ?? Promise.resolve()).then(task, task);
    const settled = next.catch(() => {});
    queues.set(path, settled);
    void settled.then(() => {
      if (queues.get(path) === settled) queues.delete(path);
    });
    return next;
  };

  /** Open append handles; a sync access handle is exclusive, so `size` is ours to keep. */
  const open = new Map<
    string,
    { handle: SyncHandle; size: number; timer?: ReturnType<typeof setTimeout> }
  >();
  const closeHandle = (path: string) => {
    const entry = open.get(path);
    if (!entry) return;
    clearTimeout(entry.timer);
    open.delete(path);
    entry.handle.close();
  };
  /** Closes the append handles of `path` and of the files under it. */
  const closeUnder = (path: string) => {
    const dir = path === "/" ? "/" : `${path}/`;
    for (const opened of [...open.keys()]) {
      if (opened === path || opened.startsWith(dir)) closeHandle(opened);
    }
  };

  /** Where a file holding `size` bytes ends its last whole line (0 when it holds none). */
  const lineEnd = (bytes: Uint8Array) => bytes.lastIndexOf(NEWLINE) + 1;

  async function appendSync(path: string, bytes: Uint8Array) {
    let entry = open.get(path);
    if (!entry) {
      // Opened again from a fresh lookup when another context removed the file or its folder.
      const handle = await handles.retryRemoved(
        path,
        async () =>
          (await (
            (await handles.file(path, true)) as FileHandle
          ).createSyncAccessHandle?.()) as SyncHandle,
      );
      const size = handle.getSize();
      if (size > 0) {
        const tail = new Uint8Array(Math.min(size, 64 * 1024));
        handle.read(tail, { at: size - tail.length });
        if (tail[tail.length - 1] !== NEWLINE) {
          const end = lineEnd(tail);
          // A last line longer than the tail read: read the whole file to find its start.
          const whole = end > 0 || size === tail.length ? tail : new Uint8Array(size);
          if (whole !== tail) handle.read(whole, { at: 0 });
          handle.truncate(size - whole.length + lineEnd(whole));
        }
      }
      entry = { handle, size: handle.getSize() };
      open.set(path, entry);
    }
    clearTimeout(entry.timer);
    const at = entry.size;
    let written = 0;
    while (written < bytes.length) {
      written += entry.handle.write(bytes.subarray(written), { at: at + written });
    }
    entry.size = at + written;
    entry.handle.flush();
    entry.timer = setTimeout(() => void queued(path, async () => closeHandle(path)), idleClose);
  }

  async function appendWritable(path: string, bytes: Uint8Array) {
    // Opened again from a fresh lookup when another context removed the file or its folder.
    const { current, writable } = await handles.retryRemoved(path, async () => {
      const file = (await handles.file(path, true)) as FileHandle;
      const current = new Uint8Array(await (await file.getFile()).arrayBuffer());
      return { current, writable: await file.createWritable({ keepExistingData: true }) };
    });
    const keep = current.length && current[current.length - 1] !== NEWLINE ? lineEnd(current) : -1;
    try {
      if (keep >= 0) await writable.truncate(keep);
      await writable.seek(keep >= 0 ? keep : current.length);
      await writable.write(bytes as Uint8Array<ArrayBuffer>);
    } finally {
      await writable.close();
    }
  }

  // Sync access handles: in a Worker, where the file handles have them.
  const syncAvailable =
    typeof (globalThis as { WorkerGlobalScope?: unknown }).WorkerGlobalScope !== "undefined" &&
    typeof FileSystemFileHandle !== "undefined" &&
    "createSyncAccessHandle" in FileSystemFileHandle.prototype;

  async function readWhole(path: string): Promise<Uint8Array | undefined> {
    for (let attempt = 1; ; attempt++) {
      const file = await handles.file(path, false);
      if (!file) return undefined;
      try {
        return new Uint8Array(await (await file.getFile()).arrayBuffer());
      } catch (error) {
        // The file was replaced by a write committed during the read, or removed: look again.
        handles.forget(path);
        const name = errorName(error);
        if (attempt >= READ_ATTEMPTS || (name !== "NotFoundError" && name !== "NotReadableError")) {
          throw error;
        }
      }
    }
  }

  /**
   * Writes `content` to the file at `path`. An existing file is rewritten through a writable
   * stream: close() commits its swap file, abort() drops it, so a source failing part way keeps
   * the old file. A new file is first written whole to a hidden sibling ({@link TEMP_PREFIX}),
   * then moved into place with the native `move()` (atomic in the OPFS): the path does not exist
   * until its content is complete (statewalker-fsm#267). `exclusive`: the target must still be
   * absent when the new file is moved in; returns false (and drops the new file) when it is not.
   */
  async function writeFile(path: string, content: Content, exclusive = false): Promise<boolean> {
    // Looked up again after another context removed the path (a stale cached handle).
    const found = exclusive
      ? undefined
      : await handles.retryRemoved(path, () => handles.file(path, false));
    if (found) {
      const rewritten = await rewrite(path, content, found);
      if (rewritten) return true;
      // Removed by another context since the lookup: written as a new file below.
    }
    return createNew(path, content, exclusive);
  }

  /** Rewrites an existing file; false when it was removed before anything was consumed. */
  async function rewrite(path: string, content: Content, file: FileHandle): Promise<boolean> {
    let writable: FileSystemWritableFileStream;
    try {
      writable = await file.createWritable();
    } catch (error) {
      if (errorName(error) !== "NotFoundError") throw error;
      handles.forget(path);
      return false;
    }
    let closing = false;
    try {
      for await (const chunk of content) await writable.write(chunk as Uint8Array<ArrayBuffer>);
      closing = true;
      await writable.close();
      return true;
    } catch (error) {
      if (!closing) await writable.abort().catch(() => {});
      throw error;
    }
  }

  async function createNew(path: string, content: Content, exclusive: boolean): Promise<boolean> {
    const name = basename(path);
    const tempName = `${TEMP_PREFIX}${crypto.randomUUID()}`;
    // Only the opening is tried again after another context removed the folder (a stale cached
    // handle): nothing of `content` is consumed before it succeeds.
    const { parent, temp, writable } = await handles.retryRemoved(path, async () => {
      const parent = (await handles.dir(dirname(path), true)) as FileSystemDirectoryHandle;
      const temp = (await parent.getFileHandle(tempName, { create: true })) as FileHandle;
      return { parent, temp, writable: await temp.createWritable() };
    });
    const dropTemp = () => parent.removeEntry(tempName).catch(() => {});
    let closing = false;
    try {
      for await (const chunk of content) await writable.write(chunk as Uint8Array<ArrayBuffer>);
      closing = true;
      await writable.close();
    } catch (error) {
      if (!closing) await writable.abort().catch(() => {});
      await dropTemp();
      throw error;
    }
    try {
      if (exclusive && (await handles.entry(path))) {
        await dropTemp();
        return false;
      }
      const movable = temp as FileSystemHandle & {
        move?(destination: FileSystemDirectoryHandle, name: string): Promise<void>;
      };
      if (typeof movable.move !== "function") {
        // No native move (not in any browser with OPFS writables today): the old way, the path
        // exists (empty) while it is written.
        const bytes = new Uint8Array(await (await temp.getFile()).arrayBuffer());
        await dropTemp();
        return placeByRewrite(path, bytes);
      }
      try {
        await movable.move(parent, name);
        return true;
      } catch (error) {
        // A file another writer created meanwhile, which this Chromium refuses to overwrite: the
        // last write wins as it does for an existing file, through its swap file. Exclusive: lost.
        if (errorName(error) !== "InvalidModificationError" || exclusive) throw error;
        const bytes = new Uint8Array(await (await temp.getFile()).arrayBuffer());
        await dropTemp();
        return placeByRewrite(path, bytes);
      }
    } finally {
      // The path's own file handle only: a scan of the whole cache per new file grew with it.
      handles.forgetFile(path);
    }
  }

  async function placeByRewrite(path: string, bytes: Uint8Array): Promise<boolean> {
    const file = (await handles.retryRemoved(path, () => handles.file(path, true))) as FileHandle;
    await rewrite(path, [bytes], file);
    return true;
  }

  /** A directory's direct entries, in handle order; none if it does not exist. */
  async function readChildren(dir: string): Promise<FileInfo[]> {
    try {
      return await handles.retryRemoved(dir, () => readChildrenOnce(dir));
    } catch (error) {
      // Gone after the cache was dropped and the path looked up again: nothing to list.
      if ((error as DOMException)?.name === "NotFoundError") return [];
      throw error;
    }
  }

  async function readChildrenOnce(dir: string): Promise<FileInfo[]> {
    const handle = await handles.dir(dir, false);
    if (!handle) return [];
    const children: Array<[string, FileSystemHandle]> = [];
    for await (const child of handle.entries()) {
      // A new file being written (or left by a crash while written) is not listed, nor the swap
      // file of one being rewritten.
      const [name, entry] = child;
      if (name.startsWith(TEMP_PREFIX)) continue;
      if (entry.kind === "file" && name.endsWith(SWAP_SUFFIX)) continue;
      children.push(child);
    }
    // Each file's size and time, `LIST_AT_ONCE` asked at once: one by one, a folder of 1,000 took
    // 0.4 s (the run index, listed on every explorer ask: statewalker-fsm#256).
    const infos: Array<FileInfo | undefined> = new Array(children.length);
    for (let first = 0; first < children.length; first += LIST_AT_ONCE) {
      await Promise.all(
        children.slice(first, first + LIST_AT_ONCE).map(async ([name, child], i) => {
          const path = joinPath(dir, name);
          if (child.kind === "directory") {
            infos[first + i] = { kind: "directory", name, path };
            return;
          }
          // A file listed must have a size and a time; one removed since the directory read is
          // skipped.
          try {
            const file = await (child as FileSystemFileHandle).getFile();
            infos[first + i] = {
              kind: "file",
              name,
              path,
              size: file.size,
              lastModified: file.lastModified,
            };
          } catch {}
        }),
      );
    }
    return infos.filter((info): info is FileInfo => info !== undefined);
  }

  async function stats(path: string): Promise<FileStats | undefined> {
    const found = await handles.entry(path);
    if (found?.kind !== "file") return found && { kind: "directory" };
    try {
      const file = found.file ?? (await found.handle.getFile());
      return { kind: "file", size: file.size, lastModified: file.lastModified };
    } catch {
      return undefined;
    }
  }
  const exists = async (path: string) => (await handles.entry(path)) !== undefined;

  async function remove(path: string): Promise<boolean> {
    if (path === "/") return false;
    try {
      const parent = await handles.dir(dirname(path), false);
      if (!parent) return false;
      await parent.removeEntry(basename(path), { recursive: true });
      return true;
    } catch {
      return false;
    } finally {
      handles.forget(path);
    }
  }

  async function copy(source: string, target: string): Promise<boolean> {
    const from = await handles.entry(source);
    if (!from) return false;
    if (from.kind === "file") {
      const bytes = await readWhole(source);
      if (!bytes) return false;
      await handles.retryRemoved(target, () => writeFile(target, [bytes]));
      return true;
    }
    await handles.retryRemoved(target, () => handles.dir(target, true));
    for await (const entry of listInPathOrder(source, readChildren, { recursive: true })) {
      if (entry.kind !== "file") continue;
      const bytes = await readWhole(entry.path);
      if (!bytes) continue;
      const to = joinPath(target, entry.path.slice(source.length));
      await handles.retryRemoved(to, () => writeFile(to, [bytes]));
    }
    return true;
  }

  /**
   * BrowserFilesApi's move: the native `move()` (atomic in the OPFS), else copy-then-delete. An
   * existing target is checked first, as POSIX `rename(2)` does: a file replaces a file and a
   * directory an empty directory; anything else returns false and changes nothing.
   */
  async function move(source: string, target: string): Promise<boolean> {
    const from = await handles.entry(source);
    if (!from) return false;
    if (source === target) return true;
    if (source === "/" || target.startsWith(`${source}/`)) return false;
    const to = await handles.entry(target);
    if (to) {
      if (to.kind !== from.kind) return false;
      if (to.kind === "directory" && (await readChildren(target)).length > 0) return false;
    }
    const parent = await handles
      .retryRemoved(target, () => handles.dir(dirname(target), true))
      .catch(() => undefined);
    if (!parent) return false;
    const movable = from.handle as FileSystemHandle & {
      move?(destination: FileSystemDirectoryHandle, name: string): Promise<void>;
    };
    if (typeof movable.move === "function") {
      let failure: { error: unknown } | undefined;
      try {
        await movable.move(parent, basename(target));
      } catch (error) {
        failure = { error };
      }
      // The moved handle object now names the target: drop both paths' cached handles.
      handles.forget(source);
      handles.forget(target);
      if (!failure) return true;
      // The move may have happened before the error was raised.
      if (!(await exists(source)) && (await exists(target))) return true;
      if (!canFallBack(failure.error, to !== undefined)) throw failure.error;
    }
    if (!(await copy(source, target))) return false;
    await removeMovedSource({ remove, exists }, source, target);
    return true;
  }

  let rootPath: Promise<string | undefined> | undefined;
  /** The Web Lock of `createExclusive` on `path` (see {@link lockName}). */
  async function exclusiveLock(path: string) {
    rootPath ??= navigator.storage
      .getDirectory()
      .then((opfs) => opfs.resolve(root))
      .then((names) => names?.map((name) => `/${name}`).join(""))
      .catch(() => undefined);
    const inOpfs = await rootPath;
    return inOpfs === undefined ? `opfs-run-store:${ownScope}:${path}` : lockName(inOpfs, path);
  }
  const ownScope = crypto.randomUUID();

  async function createExclusive(path: string, content: Content): Promise<boolean> {
    if (path === "/") return false;
    const create = async () => {
      if (await handles.entry(path)) return false;
      return writeFile(path, content, true);
    };
    const locks = globalThis.navigator?.locks;
    if (!locks) return withLocalLock(path, create);
    return locks.request(await exclusiveLock(path), LOCK_REQUEST, (lock) =>
      lock ? create() : false,
    ) as Promise<boolean>;
  }

  /** Without Web Locks (some test environments): a lock of this store only. */
  const localLocks = new Set<string>();
  async function withLocalLock(path: string, task: () => Promise<boolean>) {
    if (localLocks.has(path)) return false;
    localLocks.add(path);
    try {
      return await task();
    } finally {
      localLocks.delete(path);
    }
  }

  // The whole FilesApi (the run repositories' git layer uses more than RunFiles names), with
  // reads of whole versions, and writes, removals and moves ordered after the path's appends.
  const files: RunFiles & FilesApi = {
    async *read(path, range) {
      const bytes = await readWhole(normalizePath(path));
      if (!bytes) return;
      const start = Math.max(0, range?.start ?? 0);
      const end = range?.length === undefined ? bytes.length : start + range.length;
      if (start < Math.min(end, bytes.length)) yield bytes.subarray(start, end);
    },
    write(path, content) {
      const p = normalizePath(path);
      if (p === "/") return Promise.reject(new Error(`"${path}" names no file`));
      return queued(p, async () => {
        closeHandle(p);
        await writeFile(p, content);
      });
    },
    list: (path, listOptions) => listInPathOrder(normalizePath(path), readChildren, listOptions),
    exists: (path) => exists(normalizePath(path)),
    stats: (path) => stats(normalizePath(path)),
    async mkdir(path) {
      const p = normalizePath(path);
      await handles.retryRemoved(p, () => handles.dir(p, true)).catch(() => {});
    },
    createExclusive(path, content) {
      const p = normalizePath(path);
      return queued(p, async () => {
        closeHandle(p);
        return createExclusive(p, content);
      });
    },
    remove(path) {
      const p = normalizePath(path);
      return queued(p, async () => {
        closeUnder(p);
        return remove(p);
      });
    },
    move(source, target) {
      const [s, t] = [normalizePath(source), normalizePath(target)];
      return queued(s, async () => {
        closeUnder(s);
        closeUnder(t);
        return move(s, t);
      });
    },
    copy(source, target) {
      const [s, t] = [normalizePath(source), normalizePath(target)];
      return queued(t, async () => {
        closeUnder(t);
        return copy(s, t);
      });
    },
  };

  return {
    files,
    append(path, bytes) {
      const p = normalizePath(path);
      return queued(p, async () => {
        // An open handle needs no lookup: the file is ours while it is open.
        if (open.has(p) || syncAvailable) return appendSync(p, bytes);
        await appendWritable(p, bytes);
      });
    },
    async close() {
      await Promise.all([...queues.values()]);
      for (const path of [...open.keys()]) closeHandle(path);
    },
  };
}

/**
 * Whether a native `move()` error means "not done this way", so copy-then-delete may try
 * instead (as BrowserFilesApi decides): an unsupported move (`TypeError`, `NotSupportedError`),
 * or an existing target this Chromium refuses to overwrite (`InvalidModificationError`).
 */
function canFallBack(error: unknown, targetExisted: boolean): boolean {
  if (error instanceof TypeError) return true;
  const name = errorName(error);
  if (name === "NotSupportedError") return true;
  return name === "InvalidModificationError" && targetExisted;
}
