// Archive stores of the Durable Object hosts (statewalker/statewalker-fsm#451): where `archive`
// puts a finished run's bundle and its LFS objects, and `reload` reads them back (history's
// `ArchiveStore`). Two of them:
//
// - a folder of the object's own SQLite store (`objectArchive`): needs nothing but the object, so
//   a local workerd archives with no cloud account. The bundle stays in the object's storage: it
//   frees the run's repository, not the object's storage.
// - an R2 bucket (`r2ArchiveStore`), the host's binding: cold storage beside the objects. A write
//   streams through a multipart upload, one part in memory at a time.
//
// Both are the RunFiles part of a FilesApi that archive.ts uses: read (ranges), write (streamed),
// list, exists, remove.
import type { RunFiles } from "../core/index.ts";
import type { ArchiveStore } from "../history/index.ts";
import type { SqlRunStore } from "./sql-store.ts";

/** The folder of an object's SQLite store `objectArchive` keeps the archive in by default. */
export const OBJECT_ARCHIVE = "/archive";

/**
 * An archive store made over the object's own SQLite store (a `RunObjectOptions.archive` or
 * `EngineObjectOptions.archive` taking the object's store).
 */
export type ObjectArchive = (store: SqlRunStore) => ArchiveStore;

/** The files under `folder` of `files`, as a store of their own (paths start at the folder). */
export function folderArchiveStore(files: RunFiles, folder: string): ArchiveStore {
  const root = `/${folder.split("/").filter(Boolean).join("/")}`;
  if (root === "/") throw new Error("an archive folder is not the store's root");
  const inner = (path: string) => `${root}/${path.split("/").filter(Boolean).join("/")}`;
  const outer = (path: string) => path.slice(root.length) || "/";
  return {
    files: {
      read: (path, options) => files.read(inner(path), options),
      write: (path, content) => files.write(inner(path), content),
      async *list(path, options) {
        if (!(await files.exists(inner(path)))) return;
        for await (const entry of files.list(inner(path), options)) {
          yield { ...entry, path: outer(entry.path) };
        }
      },
      exists: (path) => files.exists(inner(path)),
      remove: (path) => files.remove(inner(path)),
    },
  };
}

/**
 * The archive in `folder` (default `/archive`) of the object's own SQLite store: outside the run
 * store's layout (`/runs`, `/index`), so the object's runs and the archive never meet.
 */
export function objectArchive(folder: string = OBJECT_ARCHIVE): ObjectArchive {
  return (store) => folderArchiveStore(store.files, folder);
}

/** An archive store, or one made over the object's own store. */
export type ArchiveOption = ArchiveStore | ObjectArchive;

/** The archive store an object's `archive` option names, over the object's store `store`. */
export function archiveOf(option: ArchiveOption | undefined, store: SqlRunStore) {
  return typeof option === "function" ? option(store) : option;
}

/** An R2 object's body as the runtime gives it. */
export type R2ObjectBodyLike = { body: ReadableStream<Uint8Array>; size: number };
/** An R2 object's metadata. */
export type R2ObjectLike = { key: string; size: number };
/** A multipart upload of R2. */
export type R2MultipartUploadLike = {
  uploadPart(partNumber: number, value: Uint8Array): Promise<{ partNumber: number; etag: string }>;
  complete(parts: Array<{ partNumber: number; etag: string }>): Promise<unknown>;
  abort(): Promise<void>;
};
/** The part of an R2 bucket binding (`env.<BUCKET>`) the archive store uses. */
export type R2BucketLike = {
  head(key: string): Promise<R2ObjectLike | null>;
  get(
    key: string,
    options?: { range?: { offset: number; length?: number } },
  ): Promise<R2ObjectBodyLike | null>;
  put(key: string, value: Uint8Array): Promise<unknown>;
  delete(keys: string | string[]): Promise<void>;
  list(options: { prefix?: string; delimiter?: string; cursor?: string; limit?: number }): Promise<{
    objects: R2ObjectLike[];
    delimitedPrefixes: string[];
    truncated: boolean;
    cursor?: string;
  }>;
  createMultipartUpload(key: string): Promise<R2MultipartUploadLike>;
};

export type R2ArchiveStoreOptions = {
  /** The keys' prefix in the bucket (default none): `<prefix>runs/<run>.bundle`. */
  prefix?: string;
  /**
   * The size of a multipart upload's part, the most of a write held in memory; default 8 MiB. R2
   * takes parts of at least 5 MiB, all of one size but the last.
   */
  partSize?: number;
};

const MIB = 1024 * 1024;

/**
 * An archive store in the R2 bucket `bucket` (the host's binding): a path is a key (its leading
 * slash dropped, `prefix` before it); a folder is the keys under it. A write of more than one part
 * is a multipart upload, so a bundle larger than the object's memory streams through.
 */
export function r2ArchiveStore(
  bucket: R2BucketLike,
  options: R2ArchiveStoreOptions = {},
): ArchiveStore {
  const prefix = options.prefix ?? "";
  const partSize = options.partSize ?? 8 * MIB;
  if (partSize < 5 * MIB) throw new Error("an R2 part is at least 5 MiB");
  const keyOf = (path: string) => `${prefix}${path.split("/").filter(Boolean).join("/")}`;
  const folderOf = (path: string) => {
    const key = keyOf(path);
    return key === prefix ? prefix : `${key}/`;
  };
  const pathOf = (key: string) => `/${key.slice(prefix.length).replace(/\/$/, "")}`;
  const nameOf = (key: string) =>
    key.replace(/\/$/, "").slice(key.replace(/\/$/, "").lastIndexOf("/") + 1);

  async function* keys(folder: string, delimiter?: string) {
    let cursor: string | undefined;
    do {
      const page = await bucket.list({
        prefix: folder,
        ...(delimiter ? { delimiter } : {}),
        ...(cursor ? { cursor } : {}),
      });
      yield page;
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
  }

  const files: RunFiles = {
    async *read(path, range) {
      const key = keyOf(path);
      let get: Parameters<R2BucketLike["get"]>[1];
      if (range?.start !== undefined || range?.length !== undefined) {
        const head = await bucket.head(key);
        if (!head) throw new Error(`no file ${path}`);
        const offset = Math.min(range.start ?? 0, head.size);
        const length = Math.min(range.length ?? head.size - offset, head.size - offset);
        if (length <= 0) return;
        get = { range: { offset, length } };
      }
      const object = await bucket.get(key, get);
      if (!object) throw new Error(`no file ${path}`);
      const reader = object.body.getReader();
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) return;
          if (value.length) yield value;
        }
      } finally {
        reader.releaseLock();
      }
    },
    async write(path, content) {
      const key = keyOf(path);
      // One part in memory at a time (sent as a view of the buffer, reused only once its upload
      // resolved); a content of one part or less is a plain put.
      const part = new Uint8Array(partSize);
      let filled = 0;
      let upload: R2MultipartUploadLike | undefined;
      const parts: Array<{ partNumber: number; etag: string }> = [];
      const flush = async () => {
        upload ??= await bucket.createMultipartUpload(key);
        parts.push(await upload.uploadPart(parts.length + 1, part.subarray(0, filled)));
        filled = 0;
      };
      try {
        for await (const chunk of content) {
          let at = 0;
          while (at < chunk.length) {
            const n = Math.min(chunk.length - at, partSize - filled);
            part.set(chunk.subarray(at, at + n), filled);
            filled += n;
            at += n;
            if (filled === partSize) await flush();
          }
        }
        if (!upload) {
          await bucket.put(key, part.subarray(0, filled));
          return;
        }
        if (filled > 0) await flush();
        await upload.complete(parts);
      } catch (error) {
        await upload?.abort().catch(() => {});
        throw error;
      }
    },
    async *list(path, options) {
      const folder = folderOf(path);
      if (options?.recursive) {
        // The folders are implicit in the keys: each once, before the first key under it.
        const seen = new Set<string>();
        for await (const page of keys(folder)) {
          for (const object of page.objects) {
            const parts = object.key.slice(folder.length).split("/");
            for (let i = 1; i < parts.length; i++) {
              const dir = `${folder}${parts.slice(0, i).join("/")}/`;
              if (seen.has(dir)) continue;
              seen.add(dir);
              yield { name: nameOf(dir), path: pathOf(dir), kind: "directory" as const };
            }
            yield { name: nameOf(object.key), path: pathOf(object.key), kind: "file" as const };
          }
        }
        return;
      }
      for await (const page of keys(folder, "/")) {
        for (const dir of page.delimitedPrefixes) {
          yield { name: nameOf(dir), path: pathOf(dir), kind: "directory" as const };
        }
        for (const object of page.objects) {
          yield { name: nameOf(object.key), path: pathOf(object.key), kind: "file" as const };
        }
      }
    },
    async exists(path) {
      if (await bucket.head(keyOf(path))) return true;
      const page = await bucket.list({ prefix: folderOf(path), limit: 1 });
      return page.objects.length > 0;
    },
    async remove(path) {
      if (keyOf(path) === prefix) throw new Error("the archive's root is not removed");
      let removed = false;
      if (await bucket.head(keyOf(path))) {
        await bucket.delete(keyOf(path));
        removed = true;
      }
      // A folder: every key under it, a page (at most 1,000 keys) at a time, listed again after
      // each delete (a cursor over keys being deleted may skip some).
      for (;;) {
        const page = await bucket.list({ prefix: folderOf(path), limit: 1000 });
        if (!page.objects.length) return removed;
        await bucket.delete(page.objects.map((object) => object.key));
        removed = true;
      }
    },
  };
  return { files };
}
