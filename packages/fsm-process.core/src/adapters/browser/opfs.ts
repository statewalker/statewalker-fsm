import { BrowserFilesApi } from "@statewalker/webrun-files-browser";
import type { RunFiles, RunStore } from "../../core/index.ts";

export type OpfsRunStoreOptions = {
  /** The directory holding the runs; the origin's OPFS root when absent. */
  root?: FileSystemDirectoryHandle;
  /** How long an append handle stays open after its last append, in ms; default 2,000. */
  idleClose?: number;
};

/** An OPFS run store; `close()` closes the files it keeps open for appends. */
export type OpfsRunStore = RunStore & { close(): Promise<void> };

/** The part of a sync access handle the store uses (dedicated Workers only). */
type SyncHandle = {
  getSize(): number;
  read(buffer: Uint8Array, options: { at: number }): number;
  write(buffer: Uint8Array, options: { at: number }): number;
  truncate(size: number): void;
  flush(): void;
  close(): void;
};
type FileHandle = FileSystemFileHandle & { createSyncAccessHandle?(): Promise<SyncHandle> };

const NEWLINE = 10;
const READ_ATTEMPTS = 5;

/**
 * The browser's run store on the Origin Private File System (`@statewalker/webrun-files-browser`).
 *
 * `append` is for line-oriented logs. In a dedicated Worker (where the engine runs) it writes
 * in place through a sync access handle kept open while appends continue (under 1 ms an append),
 * flushed after each; elsewhere through `createWritable` (a few ms). A crash can leave a torn last
 * line: the first append after opening a file cuts it back to its last newline.
 *
 * `read` reads one whole version of a file: a rewrite committed during the read (writes replace
 * the file) makes it start again on the new version, never return a cut one.
 */
export async function opfsRunStore(options: OpfsRunStoreOptions = {}): Promise<OpfsRunStore> {
  const root = options.root ?? (await navigator.storage.getDirectory());
  const idleClose = options.idleClose ?? 2_000;
  const api = new BrowserFilesApi({ rootHandle: root });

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

  const open = new Map<string, { handle: SyncHandle; timer?: ReturnType<typeof setTimeout> }>();
  const closeHandle = (path: string) => {
    const entry = open.get(path);
    if (!entry) return;
    clearTimeout(entry.timer);
    open.delete(path);
    entry.handle.close();
  };

  const names = (path: string) => path.split("/").filter((p) => p && p !== ".");
  async function fileHandle(path: string, create: boolean): Promise<FileHandle | undefined> {
    const parts = names(path);
    const name = parts.pop();
    if (!name) throw new Error(`"${path}" names no file`);
    let dir = root;
    try {
      for (const part of parts) dir = await dir.getDirectoryHandle(part, { create });
      return (await dir.getFileHandle(name, { create })) as FileHandle;
    } catch (error) {
      if (!create && (error as DOMException)?.name === "NotFoundError") return undefined;
      throw error;
    }
  }

  /** Where a file holding `size` bytes ends its last whole line (0 when it holds none). */
  const lineEnd = (bytes: Uint8Array) => bytes.lastIndexOf(NEWLINE) + 1;

  async function appendSync(path: string, file: FileHandle, bytes: Uint8Array) {
    let entry = open.get(path);
    if (!entry) {
      const handle = (await file.createSyncAccessHandle?.()) as SyncHandle;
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
      entry = { handle };
      open.set(path, entry);
    }
    clearTimeout(entry.timer);
    const at = entry.handle.getSize();
    let written = 0;
    while (written < bytes.length) {
      written += entry.handle.write(bytes.subarray(written), { at: at + written });
    }
    entry.handle.flush();
    entry.timer = setTimeout(() => void queued(path, async () => closeHandle(path)), idleClose);
  }

  async function appendWritable(file: FileHandle, bytes: Uint8Array) {
    const current = new Uint8Array(await (await file.getFile()).arrayBuffer());
    const keep = current.length && current[current.length - 1] !== NEWLINE ? lineEnd(current) : -1;
    const writable = await file.createWritable({ keepExistingData: true });
    try {
      if (keep >= 0) await writable.truncate(keep);
      await writable.seek(keep >= 0 ? keep : current.length);
      await writable.write(bytes as Uint8Array<ArrayBuffer>);
    } finally {
      await writable.close();
    }
  }

  const syncAvailable =
    typeof (globalThis as { WorkerGlobalScope?: unknown }).WorkerGlobalScope !== "undefined";

  async function readWhole(path: string): Promise<Uint8Array | undefined> {
    for (let attempt = 1; ; attempt++) {
      const file = await fileHandle(path, false);
      if (!file) return undefined;
      try {
        return new Uint8Array(await (await file.getFile()).arrayBuffer());
      } catch (error) {
        // The file was replaced by a write committed during the read: read the new version.
        const name = (error as DOMException)?.name;
        if (attempt >= READ_ATTEMPTS || (name !== "NotFoundError" && name !== "NotReadableError")) {
          throw error;
        }
      }
    }
  }

  /** Closes the append handles of `path` and of the files under it. */
  const closeUnder = (path: string) => {
    const dir = `${path.replace(/\/$/, "")}/`;
    for (const opened of [...open.keys()]) {
      if (opened === path || opened.startsWith(dir)) closeHandle(opened);
    }
  };

  // The whole FilesApi (the run repositories' git layer uses more than RunFiles names), with
  // reads of whole versions, and writes, removals and moves ordered after the path's appends.
  const files: RunFiles & Omit<BrowserFilesApi, keyof RunFiles> = {
    async *read(path, range) {
      const bytes = await readWhole(path);
      if (!bytes) return;
      const start = Math.max(0, range?.start ?? 0);
      const end = range?.length === undefined ? bytes.length : start + range.length;
      if (start < Math.min(end, bytes.length)) yield bytes.subarray(start, end);
    },
    write: (path, content) =>
      queued(path, async () => {
        closeHandle(path);
        await api.write(path, content);
      }),
    list: (path, listOptions) => api.list(path, listOptions),
    exists: (path) => api.exists(path),
    stats: (path) => api.stats(path),
    mkdir: (path) => api.mkdir(path),
    createExclusive: (path, content) =>
      queued(path, async () => {
        closeHandle(path);
        return api.createExclusive(path, content);
      }),
    remove: (path) =>
      queued(path, async () => {
        closeUnder(path);
        return api.remove(path);
      }),
    move: (source, target) =>
      queued(source, async () => {
        closeUnder(source);
        closeUnder(target);
        return api.move(source, target);
      }),
    copy: (source, target) =>
      queued(target, async () => {
        closeUnder(target);
        return api.copy(source, target);
      }),
  };

  return {
    files,
    append: (path, bytes) =>
      queued(path, async () => {
        const file = (await fileHandle(path, true)) as FileHandle;
        if (syncAvailable && file.createSyncAccessHandle) await appendSync(path, file, bytes);
        else await appendWritable(file, bytes);
      }),
    async close() {
      await Promise.all([...queues.values()]);
      for (const path of [...open.keys()]) closeHandle(path);
    },
  };
}
