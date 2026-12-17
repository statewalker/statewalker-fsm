// The run store of a Durable Object: a FilesApi on the object's SQLite storage.
//
// Layout `extents`, version 1 (a stored format: change it only with a new version and an upgrade
// on open):
//
//   fs_meta(key, value)                       layout, version, next_fid
//   fs_entries(path, parent, fid, size, mtime) one row per file or directory (fid NULL); paths are
//                                              normalized ("/a/b"), "/" itself has no row
//   fs_extents(fid, off, data)                a file's content: extents keyed by byte offset
//
// Files are reached through their fid, so a move rewrites entries only. A write streams its
// content into extents of a fresh fid nobody points at, then one transaction points the path at
// it and drops the old content: a write that fails leaves the old file, and content left by a
// write that never finished (the object died) is swept when a store opens. Extent sizes are the
// writer's choice (a reader seeks by offset): writes use `extentSize`, an append grows the last
// extent while it is under `mergeBelow`, else adds one.
//
// Reads of up to `wholeReadLimit` bytes read their range in one query (one version of the file);
// a longer read pages, at most `wholeReadLimit` bytes of extents per query (16 extents at most),
// and fails if the file is replaced while it reads.
import type { RunStore } from "../core/index.ts";
import type { DurableObjectStorageLike, SqlStorageLike } from "./types.ts";

export const SQL_LAYOUT = "extents";
export const SQL_LAYOUT_VERSION = 1;

export type SqlRunStoreOptions = {
  /** The size of a written extent; default 256 KiB (a SQLite value holds at most ~2.2 MB). */
  extentSize?: number;
  /** An append joins the last extent while it is smaller than this; default 16 KiB. */
  mergeBelow?: number;
  /**
   * Reads of up to this many bytes are one query, and a longer read takes at most this many
   * bytes of extents per query (16 extents at most); default 8 MiB. Durable Objects use 1 MiB
   * (`DURABLE_OBJECT_MEMORY_PROFILE`).
   */
  wholeReadLimit?: number;
};

export type SqlFileInfo =
  | { kind: "file"; name: string; path: string; size: number; lastModified: number }
  | { kind: "directory"; name: string; path: string };
export type SqlFileStats =
  | { kind: "file"; size: number; lastModified: number }
  | { kind: "directory" };

/** The FilesApi (`@statewalker/webrun-files`) of a SQLite run store. */
export type SqlFiles = RunStore["files"] & {
  read(path: string, options?: { start?: number; length?: number }): AsyncIterable<Uint8Array>;
  mkdir(path: string): Promise<void>;
  list(path: string, options?: { recursive?: boolean; after?: string }): AsyncIterable<SqlFileInfo>;
  stats(path: string): Promise<SqlFileStats | undefined>;
  move(source: string, target: string): Promise<boolean>;
  copy(source: string, target: string): Promise<boolean>;
};

export type SqlRunStore = RunStore & {
  files: SqlFiles;
  append(path: string, bytes: Uint8Array): Promise<void>;
};

type Entry = { path: string; fid: number | null; size: number | null; mtime: number };

const PAGE = 256;

/** "/a/b": one leading slash, no trailing one, no empty or "." segments, ".." resolved. */
export function normalizePath(path: string): string {
  const out: string[] = [];
  for (const part of path.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  return `/${out.join("/")}`;
}

const parentOf = (path: string) => path.slice(0, path.lastIndexOf("/")) || "/";
const nameOf = (path: string) => path.slice(path.lastIndexOf("/") + 1);
/** The bounds of a path's subtree: every path p with low < p < high ("0" follows "/"). */
const subtree = (path: string) =>
  path === "/" ? { low: "/", high: "0" } : { low: `${path}/`, high: `${path}0` };

const toBytes = (value: unknown): Uint8Array =>
  value instanceof Uint8Array
    ? value
    : value instanceof ArrayBuffer
      ? new Uint8Array(value)
      : new TextEncoder().encode(String(value ?? ""));

/** The next file id of each storage, shared by the stores opened on it. */
const FID_COUNTERS = new WeakMap<object, { next: number }>();

/**
 * The run store of a Durable Object, on its SQLite storage (`ctx.storage`): a FilesApi with
 * `append`. One store per object: opening one sweeps content no file points at, which would cut a
 * write another store in the same object has under way.
 */
export function sqlRunStore(
  storage: Pick<DurableObjectStorageLike, "sql" | "transactionSync">,
  options: SqlRunStoreOptions = {},
): SqlRunStore {
  const sql: SqlStorageLike = storage.sql;
  const extentSize = options.extentSize ?? 256 * 1024;
  const mergeBelow = options.mergeBelow ?? 16 * 1024;
  const wholeReadLimit = options.wholeReadLimit ?? 8 * 1024 * 1024;
  /** Extents of one query of a paged read: within `wholeReadLimit`, at least one. */
  const pageExtents = Math.max(1, Math.min(16, Math.floor(wholeReadLimit / extentSize)));
  const tx = <T>(fn: () => T): T => storage.transactionSync(fn);
  const rows = <T>(query: string, ...bindings: unknown[]) =>
    sql.exec<T>(query, ...bindings).toArray();

  open(sql, tx);

  const entry = (path: string): Entry | undefined =>
    rows<Entry>("SELECT path, fid, size, mtime FROM fs_entries WHERE path = ?", path)[0];

  // File ids come from memory, read once per storage: every store opened on it shares one
  // counter, which starts past the stored `next_fid` (a host may load a new object over the same
  // storage while the old one still writes). `next_fid` is written in the transaction that points
  // a path at a new id (`claimFids`), so a store opened later starts past every id a file holds.
  // An id taken by a write that never finished is not reused: its content is swept when a store
  // opens (statewalker-fsm#226: a transaction per id was a third of a write's work).
  const stored = rows<{ value: number }>("SELECT value FROM fs_meta WHERE key = 'next_fid'")[0]
    .value;
  let fids = FID_COUNTERS.get(storage);
  if (!fids) {
    fids = { next: stored };
    FID_COUNTERS.set(storage, fids);
  } else fids.next = Math.max(fids.next, stored);
  const counter = fids;
  const takeFid = (): number => counter.next++;
  const claimFids = () =>
    sql.exec("UPDATE fs_meta SET value = max(value, ?) WHERE key = 'next_fid'", counter.next);

  /** Creates `path`'s missing ancestors as directories; fails on a file in the way. */
  const ensureDirs = (path: string, now: number, self = false) => {
    // Every folder's ancestors exist: when the closest one does, there is nothing to create.
    const closest = self ? path : parentOf(path);
    if (closest === "/") return;
    const found = entry(closest);
    if (found) {
      if (found.fid !== null) throw new Error(`"${closest}" is a file, not a directory`);
      return;
    }
    const parts = path.split("/").filter(Boolean);
    const upto = self ? parts.length : parts.length - 1;
    let dir = "";
    for (let i = 0; i < upto; i++) {
      dir += `/${parts[i]}`;
      const found = entry(dir);
      if (found && found.fid !== null) throw new Error(`"${dir}" is a file, not a directory`);
      if (!found) {
        sql.exec(
          "INSERT INTO fs_entries (path, parent, fid, size, mtime) VALUES (?, ?, NULL, NULL, ?)",
          dir,
          parentOf(dir),
          now,
        );
      }
    }
  };

  /** The entries of `path` and its subtree. */
  const subtreeOf = (path: string): Entry[] => {
    const { low, high } = subtree(path);
    const self =
      path === "/"
        ? []
        : rows<Entry>("SELECT path, fid, size, mtime FROM fs_entries WHERE path = ?", path);
    return [
      ...self,
      ...rows<Entry>(
        "SELECT path, fid, size, mtime FROM fs_entries WHERE path > ? AND path < ? ORDER BY path",
        low,
        high,
      ),
    ];
  };

  /** Drops `path`, its subtree and their content; true when something was there. */
  const drop = (path: string): boolean => {
    const found = subtreeOf(path);
    for (const e of found) {
      if (e.fid !== null) sql.exec("DELETE FROM fs_extents WHERE fid = ?", e.fid);
      sql.exec("DELETE FROM fs_entries WHERE path = ?", e.path);
    }
    return found.length > 0;
  };

  /** Whether `path` lies below `dir`. */
  const within = (path: string, dir: string) => path.startsWith(`${dir}/`);

  /** Whether a file stands where one of `path`'s ancestors would be. */
  const fileAbove = (path: string): boolean => {
    for (let dir = parentOf(path); dir !== "/"; dir = parentOf(dir)) {
      const found = entry(dir);
      if (found) return found.fid !== null;
    }
    return false;
  };

  const hasChildren = (dir: string) =>
    rows("SELECT 1 FROM fs_entries WHERE parent = ? LIMIT 1", dir).length > 0;

  const info = (e: Entry): SqlFileInfo =>
    e.fid === null
      ? { kind: "directory", name: nameOf(e.path), path: e.path }
      : {
          kind: "file",
          name: nameOf(e.path),
          path: e.path,
          size: e.size ?? 0,
          lastModified: e.mtime,
        };

  const files: SqlFiles = {
    async *read(rawPath, { start = 0, length } = {}) {
      const path = normalizePath(rawPath);
      const e = entry(path);
      if (!e || e.fid === null) return;
      const size = e.size ?? 0;
      const end = Math.min(size, length === undefined ? size : start + length);
      if (start >= end) return;
      const fid = e.fid;
      const first =
        rows<{ off: number | null }>(
          "SELECT max(off) AS off FROM fs_extents WHERE fid = ? AND off <= ?",
          fid,
          start,
        )[0]?.off ?? 0;
      // A whole extent goes out as it came; a part of one is copied out (statewalker-fsm#452): a
      // view would keep the whole extent alive for as long as its reader keeps the part (a pack's
      // window cache keeps its 64 KiB reads: views of 256 KiB extents held four times its bytes).
      const slice = (r: { off: number; data: unknown }) => {
        const data = toBytes(r.data);
        const part = data.subarray(Math.max(0, start - r.off), Math.min(data.length, end - r.off));
        return part.length < data.buffer.byteLength ? part.slice() : part;
      };
      if (end - start <= wholeReadLimit) {
        const all = rows<{ off: number; data: unknown }>(
          "SELECT off, data FROM fs_extents WHERE fid = ? AND off >= ? AND off < ? ORDER BY off",
          fid,
          first,
          end,
        );
        for (const r of all) yield slice(r);
        return;
      }
      let from = first;
      for (;;) {
        if (entry(path)?.fid !== fid) throw new Error(`"${path}" changed while it was read`);
        const page = rows<{ off: number; data: unknown }>(
          "SELECT off, data FROM fs_extents WHERE fid = ? AND off >= ? AND off < ? ORDER BY off LIMIT ?",
          fid,
          from,
          end,
          pageExtents,
        );
        for (const r of page) yield slice(r);
        if (page.length < pageExtents) return;
        from = page[page.length - 1].off + 1;
      }
    },

    async write(rawPath, content) {
      const path = normalizePath(rawPath);
      if (path === "/") throw new Error("cannot write the root");
      const fid = takeFid();
      let offset = 0;
      const insert = (piece: Uint8Array) => {
        sql.exec("INSERT INTO fs_extents (fid, off, data) VALUES (?, ?, ?)", fid, offset, piece);
        offset += piece.length;
      };
      // Whole extents are bound as views of the chunks given; only an extent that spans chunks is
      // gathered, into a buffer of one extent (statewalker-fsm#227): a chunk is never copied whole.
      let carry: Uint8Array | undefined;
      let carried = 0;
      try {
        for await (const chunk of content) {
          let at = 0;
          if (carried) {
            const take = Math.min(extentSize - carried, chunk.length);
            (carry as Uint8Array).set(chunk.subarray(0, take), carried);
            carried += take;
            at = take;
            if (carried < extentSize) continue;
            insert(carry as Uint8Array);
            carried = 0;
          }
          for (; chunk.length - at >= extentSize; at += extentSize) {
            insert(chunk.subarray(at, at + extentSize));
          }
          if (at < chunk.length) {
            carry ??= new Uint8Array(extentSize);
            carry.set(chunk.subarray(at), 0);
            carried = chunk.length - at;
          }
        }
        if (carried) insert((carry as Uint8Array).subarray(0, carried));
        tx(() => {
          const now = Date.now();
          const old = entry(path);
          if (old && old.fid === null) throw new Error(`"${path}" is a directory`);
          // A file's folders exist.
          if (!old) ensureDirs(path, now);
          claimFids();
          if (old) {
            if (old.fid !== null) sql.exec("DELETE FROM fs_extents WHERE fid = ?", old.fid);
            sql.exec(
              "UPDATE fs_entries SET fid = ?, size = ?, mtime = ? WHERE path = ?",
              fid,
              offset,
              now,
              path,
            );
          } else {
            sql.exec(
              "INSERT INTO fs_entries (path, parent, fid, size, mtime) VALUES (?, ?, ?, ?, ?)",
              path,
              parentOf(path),
              fid,
              offset,
              now,
            );
          }
        });
      } catch (error) {
        sql.exec("DELETE FROM fs_extents WHERE fid = ?", fid);
        throw error;
      }
    },

    async mkdir(rawPath) {
      const path = normalizePath(rawPath);
      if (path === "/") return;
      tx(() => ensureDirs(path, Date.now(), true));
    },

    async *list(rawPath: string, options: { recursive?: boolean; after?: string } = {}) {
      const path = normalizePath(rawPath);
      if (path !== "/") {
        const self = entry(path);
        if (!self || self.fid !== null) return;
      }
      const { low, high } = subtree(path);
      let after = options.after !== undefined ? normalizePath(options.after) : "";
      for (;;) {
        // One lower bound, so SQLite seeks to it on every page.
        const page = options.recursive
          ? rows<Entry>(
              "SELECT path, fid, size, mtime FROM fs_entries WHERE path > ? AND path < ? ORDER BY path LIMIT ?",
              after > low ? after : low,
              high,
              PAGE,
            )
          : rows<Entry>(
              "SELECT path, fid, size, mtime FROM fs_entries WHERE parent = ? AND path > ? ORDER BY path LIMIT ?",
              path,
              after,
              PAGE,
            );
        for (const e of page) yield info(e);
        if (page.length < PAGE) return;
        after = page[page.length - 1].path;
      }
    },

    async stats(rawPath) {
      const path = normalizePath(rawPath);
      if (path === "/") return { kind: "directory" };
      const e = entry(path);
      if (!e) return undefined;
      return e.fid === null
        ? { kind: "directory" }
        : { kind: "file", size: e.size ?? 0, lastModified: e.mtime };
    },

    async exists(rawPath) {
      const path = normalizePath(rawPath);
      return path === "/" || entry(path) !== undefined;
    },

    async remove(rawPath) {
      const path = normalizePath(rawPath);
      return tx(() => drop(path));
    },

    async move(rawSource, rawTarget) {
      const source = normalizePath(rawSource);
      const target = normalizePath(rawTarget);
      if (source === target) return entry(source) !== undefined;
      // As POSIX rename (webrun-files-mem): false, changing nothing, for the root, a move into
      // its own subtree or onto an ancestor, a file onto a directory, a directory onto a file or
      // onto a non-empty directory, and a target below a file.
      if (source === "/" || target === "/" || within(target, source) || within(source, target)) {
        return false;
      }
      return tx(() => {
        const moving = subtreeOf(source);
        if (!moving.length || fileAbove(target)) return false;
        const isDir = moving[0].fid === null;
        const existing = entry(target);
        if (existing) {
          const targetIsDir = existing.fid === null;
          // A file replaces a file; a directory replaces only an empty directory.
          if (targetIsDir !== isDir || (targetIsDir && hasChildren(target))) return false;
          drop(target);
        }
        ensureDirs(target, Date.now());
        for (const e of moving) {
          const path = target + e.path.slice(source.length);
          sql.exec(
            "UPDATE fs_entries SET path = ?, parent = ? WHERE path = ?",
            path,
            parentOf(path),
            e.path,
          );
        }
        return true;
      });
    },

    async copy(rawSource, rawTarget) {
      const source = normalizePath(rawSource);
      const target = normalizePath(rawTarget);
      // False, changing nothing, for the root, a copy into its own subtree or onto an ancestor,
      // a file onto a directory, a directory onto a file, and a target below a file. A directory
      // copied onto a directory merges into it (files of the same name are replaced).
      if (source === "/" || target === "/" || source === target) return false;
      if (within(target, source) || within(source, target)) return false;
      return tx(() => {
        const copying = subtreeOf(source);
        if (!copying.length || fileAbove(target)) return false;
        const isDir = copying[0].fid === null;
        const existing = entry(target);
        if (existing && (existing.fid === null) !== isDir) return false;
        const now = Date.now();
        ensureDirs(target, now);
        for (const e of copying) {
          const path = target + e.path.slice(source.length);
          const there = entry(path);
          if (e.fid === null) {
            if (there?.fid === null) continue;
            if (there) drop(path);
            sql.exec(
              "INSERT INTO fs_entries (path, parent, fid, size, mtime) VALUES (?, ?, NULL, NULL, ?)",
              path,
              parentOf(path),
              now,
            );
            continue;
          }
          if (there) drop(path);
          const fid = takeFid();
          claimFids();
          sql.exec(
            "INSERT INTO fs_extents (fid, off, data) SELECT ?, off, data FROM fs_extents WHERE fid = ?",
            fid,
            e.fid,
          );
          sql.exec(
            "INSERT INTO fs_entries (path, parent, fid, size, mtime) VALUES (?, ?, ?, ?, ?)",
            path,
            parentOf(path),
            fid,
            e.size,
            e.mtime,
          );
        }
        return true;
      });
    },
  };

  return {
    files,
    async append(rawPath, bytes) {
      const path = normalizePath(rawPath);
      tx(() => {
        const now = Date.now();
        let e = entry(path);
        if (e && e.fid === null) throw new Error(`"${path}" is a directory`);
        if (!e) {
          ensureDirs(path, now);
          const fid = takeFid();
          claimFids();
          sql.exec(
            "INSERT INTO fs_entries (path, parent, fid, size, mtime) VALUES (?, ?, ?, 0, ?)",
            path,
            parentOf(path),
            fid,
            now,
          );
          e = { path, fid, size: 0, mtime: now };
        }
        const fid = e.fid as number;
        const size = e.size ?? 0;
        const merged =
          bytes.length <= extentSize &&
          rows(
            `UPDATE fs_extents SET data = CAST(data || ? AS BLOB)
             WHERE fid = ? AND off = (SELECT max(off) FROM fs_extents WHERE fid = ?)
               AND length(data) < ? RETURNING 1`,
            bytes,
            fid,
            fid,
            mergeBelow,
          ).length > 0;
        if (!merged) {
          for (let at = 0; at < bytes.length; at += extentSize) {
            sql.exec(
              "INSERT INTO fs_extents (fid, off, data) VALUES (?, ?, ?)",
              fid,
              size + at,
              bytes.subarray(at, at + extentSize),
            );
          }
        }
        sql.exec(
          "UPDATE fs_entries SET size = ?, mtime = ? WHERE path = ?",
          size + bytes.length,
          now,
          path,
        );
      });
    },
  };
}

/** Creates the tables (or checks their layout) and sweeps content no file points at. */
function open(sql: SqlStorageLike, tx: <T>(fn: () => T) => T) {
  tx(() => {
    sql.exec("CREATE TABLE IF NOT EXISTS fs_meta (key TEXT PRIMARY KEY, value ANY) WITHOUT ROWID");
    const meta = new Map(
      sql
        .exec<{ key: string; value: unknown }>("SELECT key, value FROM fs_meta")
        .toArray()
        .map((r) => [r.key, r.value]),
    );
    if (meta.size) {
      if (meta.get("layout") !== SQL_LAYOUT || typeof meta.get("version") !== "number") {
        throw new Error(`unknown run store layout ${String(meta.get("layout"))}`);
      }
      if ((meta.get("version") as number) > SQL_LAYOUT_VERSION) {
        throw new Error(
          `run store layout version ${meta.get("version")} is newer than this engine's (${SQL_LAYOUT_VERSION})`,
        );
      }
    } else {
      sql.exec(
        "INSERT INTO fs_meta (key, value) VALUES ('layout', ?), ('version', ?), ('next_fid', 1)",
        SQL_LAYOUT,
        SQL_LAYOUT_VERSION,
      );
    }
    sql.exec(`CREATE TABLE IF NOT EXISTS fs_entries (
      path TEXT PRIMARY KEY,
      parent TEXT NOT NULL,
      fid INTEGER,
      size INTEGER,
      mtime INTEGER NOT NULL
    ) WITHOUT ROWID`);
    sql.exec("CREATE INDEX IF NOT EXISTS fs_entries_parent ON fs_entries(parent, path)");
    sql.exec("CREATE INDEX IF NOT EXISTS fs_entries_fid ON fs_entries(fid) WHERE fid IS NOT NULL");
    sql.exec(`CREATE TABLE IF NOT EXISTS fs_extents (
      fid INTEGER NOT NULL,
      off INTEGER NOT NULL,
      data BLOB NOT NULL,
      PRIMARY KEY (fid, off)
    ) WITHOUT ROWID`);
    sql.exec(
      "DELETE FROM fs_extents WHERE fid NOT IN (SELECT fid FROM fs_entries WHERE fid IS NOT NULL)",
    );
  });
}
