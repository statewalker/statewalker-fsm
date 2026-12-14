// The run index kept in memory (statewalker-fsm#231). Listing the runs read every index entry on
// every ask (the explorer asks on every engine move): now they are read whole on the first ask,
// then only an entry that changed is read again. An entry changed when this history rewrote or
// removed it: every write of the history goes through `files` below (commits, reindexing when a
// run starts or stops waiting, archive and reload, migration), which the bus would not tell
// (reindexing, archive and migration emit no event); an alternative, written on the engine's
// store, is told with `changed`. With `revalidate`, one list of the
// index also finds the entries another writer of the same store added, changed (its file's size
// or time) or removed. The index's files are read and listed through run-files.ts only.
import type { RunFiles } from "../core/index.ts";
import type { RunIndexEntry } from "./records.ts";
import { indexPathOf, listIndexFiles, readIndexEntry } from "./run-files.ts";

/** Index entries read at once. */
const READ_AT_ONCE = 32;

export type RunIndexCacheOptions = {
  /**
   * Lists the index on each ask to find the entries another writer changed (one list; unchanged
   * entries are not read). Turn it off only for a store this history writes alone. On by default.
   * A rewrite by another writer that keeps the file's size within the same millisecond is missed.
   */
  revalidate?: boolean;
  /**
   * Reads the index as soon as the cache is made, so the first ask (a host's first explorer
   * connection) finds it read. For a host that owns its store; off by default.
   */
  warm?: boolean;
};

export type RunIndexCache = {
  /** The run store's files: writes and removals under the run index mark their entries stale. */
  readonly files: RunFiles;
  /** Copies of the run index's entries, by run id. */
  entries(): Promise<RunIndexEntry[]>;
  /** A run's entry changed through other files than `files` (read again at the next ask). */
  changed(run: string): void;
};

export function runIndexCache(files: RunFiles, options: RunIndexCacheOptions = {}): RunIndexCache {
  const revalidate = options.revalidate ?? true;
  /** The entries read, by run; undefined until the first ask (or after a reset). */
  let cache: Map<string, RunIndexEntry> | undefined;
  /** Each cached entry's file version as the last list showed it. */
  const versions = new Map<string, string | undefined>();
  /** Runs whose entries this history rewrote or removed since they were read. */
  const stale = new Set<string>();
  /** Everything is read again: the index folder itself was removed. */
  let reset = false;
  /** Asks run one at a time: each finds the cache as the last one left it. */
  let queue: Promise<unknown> = Promise.resolve();

  const touched = (path: string) => {
    const of = indexPathOf(path);
    if (of === "index") reset = true;
    else if (of) stale.add(of.run);
  };
  // Marked before and again after: an ask that read the entry mid-write reads it once more.
  const write: RunFiles["write"] = async (path, content) => {
    touched(path);
    try {
      await files.write(path, content);
    } finally {
      touched(path);
    }
  };
  const remove: RunFiles["remove"] = async (path) => {
    touched(path);
    try {
      return await files.remove(path);
    } finally {
      touched(path);
    }
  };
  // The store's files as they are (a FilesApi has more than RunFiles: the run repositories use
  // mkdir, stats…), with `write` and `remove` seen first.
  const tracked = new Proxy(files, {
    get(target, key) {
      if (key === "write") return write;
      if (key === "remove") return remove;
      const value = Reflect.get(target, key, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });

  async function ask(): Promise<RunIndexEntry[]> {
    let entries = cache;
    const first = !entries || reset;
    if (!entries || reset) {
      reset = false;
      stale.clear();
      versions.clear();
      entries = new Map();
      cache = entries;
    }
    if (first || revalidate) {
      const listed = new Map<string, string | undefined>();
      for (const { run, version } of await listIndexFiles(files)) listed.set(run, version);
      for (const run of [...entries.keys()]) {
        if (!listed.has(run)) {
          entries.delete(run);
          versions.delete(run);
        }
      }
      for (const [run, version] of listed) {
        // Read when new, when its file changed, or always on a store whose list gives no version
        // (a mounted index: other writers' changes could not be seen otherwise).
        if (!versions.has(run) || version === undefined || version !== versions.get(run)) {
          stale.add(run);
        }
        versions.set(run, version);
      }
    }
    const runs = [...stale];
    stale.clear();
    // `READ_AT_ONCE` entries read at once: one by one, the first read of 1,000 entries in OPFS
    // took 1.8 s, 0.3 s so (statewalker-fsm#256).
    for (let first = 0; first < runs.length; first += READ_AT_ONCE) {
      const batch = runs.slice(first, first + READ_AT_ONCE);
      let read: Array<RunIndexEntry | undefined>;
      try {
        read = await Promise.all(batch.map((run) => readIndexEntry(files, run)));
      } catch (error) {
        // Not read: the next ask reads them again.
        for (const run of runs.slice(first)) stale.add(run);
        throw error;
      }
      batch.forEach((run, i) => {
        const entry = read[i];
        if (entry) entries.set(run, entry);
        else entries.delete(run);
      });
    }
    return [...entries.values()]
      .sort((a, b) => (a.run < b.run ? -1 : a.run > b.run ? 1 : 0))
      .map((e) => structuredClone(e));
  }

  const entries = () => {
    const next = queue.then(ask);
    queue = next.catch(() => {});
    return next;
  };
  if (options.warm) void entries().catch(() => {});
  return {
    files: tracked,
    entries,
    changed(run) {
      stale.add(run);
    },
  };
}
