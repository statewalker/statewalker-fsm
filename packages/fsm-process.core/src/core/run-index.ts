// The run index's names (statewalker-fsm#231): an entry is named `<startedAt>-<run>.json`
// (layout.ts), so one list gives the runs in start order. Finding a run's entry by its id needs
// its name: each store keeps a map run → name, built by the first list of the index, kept by the
// writes and removals history/run-files.ts makes, and listed again on a miss (a run another host
// added), at most once per `RELIST_MS` unless the lookup says otherwise. A run's start time never
// changes and entries are not removed in the normal course, so a name once known stays right; a
// read that finds its file gone drops it (`forgetIndexName`). The entries' contents (JSON) are
// history/run-files.ts's, which renames legacy names (`<run>.json`) through `migrate`.
import { parseIndexName, RUN_INDEX } from "./layout.ts";
import type { RunFiles } from "./ports.ts";

/**
 * The files a wrapper (run-index-cache.ts's) stands for: the names map is kept per underlying
 * store, so every wrapper over one store shares it.
 */
export const RUN_FILES_ROOT = Symbol.for("statewalker.fsm.runFilesRoot");

/** A miss lists the index again at most this often (ms), unless the lookup says otherwise. */
export const RELIST_MS = 1000;

type IndexNames = {
  /** Each run's entry name, as listed or written here. */
  names: Map<string, string>;
  /** A write counter: a list drops only the names it did not see that were known before it began. */
  seq: number;
  /** The counter value when each name was last set here. */
  setAt: Map<string, number>;
  /** The list under way: misses and first lookups wait for it. */
  listing?: Promise<void>;
  /** When the last list began (ms), undefined before the first. */
  listedAt?: number;
};

const stores = new WeakMap<object, IndexNames>();

const rootOf = (files: RunFiles): object =>
  ((files as unknown as Record<symbol, object | undefined>)[RUN_FILES_ROOT] ?? files) as object;

function namesOf(files: RunFiles): IndexNames {
  const root = rootOf(files);
  let names = stores.get(root);
  if (!names) {
    names = { names: new Map(), seq: 0, setAt: new Map() };
    stores.set(root, names);
  }
  return names;
}

const setName = (state: IndexNames, run: string, name: string) => {
  state.names.set(run, name);
  state.setAt.set(run, ++state.seq);
};

const dropName = (state: IndexNames, run: string) => {
  state.names.delete(run);
  state.setAt.delete(run);
};

/** A listed index file: its run, its name, its start time, and its version when the store has one. */
export type IndexFile = { run: string; name: string; startedAt: number; version?: string };

/** Renames a legacy entry name; the new name, or undefined when it stays (run-files.ts). */
export type MigrateIndexName = (legacyName: string) => Promise<string | undefined>;

/** Lists the index once, renaming legacy names, and refreshes the store's names map. */
async function listIndex(
  files: RunFiles,
  state: IndexNames,
  migrate?: MigrateIndexName,
  stats = false,
  retry = true,
): Promise<{ listed: IndexFile[]; legacy: Map<string, string> }> {
  const startSeq = state.seq;
  state.listedAt = Date.now();
  const listed: IndexFile[] = [];
  const legacy = new Map<string, string>();
  if (await files.exists(RUN_INDEX)) {
    for await (const file of files.list(RUN_INDEX, { stats }) as AsyncIterable<{
      kind: string;
      name: string;
      size?: number;
      lastModified?: number;
    }>) {
      if (file.kind !== "file") continue;
      const parsed = parseIndexName(file.name);
      if (!parsed) continue;
      if ("legacy" in parsed) {
        legacy.set(parsed.run, file.name);
        continue;
      }
      const known = file.size !== undefined || file.lastModified !== undefined;
      listed.push({
        run: parsed.run,
        name: file.name,
        startedAt: parsed.startedAt,
        ...(known ? { version: `${file.size}:${file.lastModified}` } : {}),
      });
    }
  }
  const seen = new Set(listed.map((f) => f.run));
  /** Legacy names gone before they were renamed here: another host renamed them. */
  let lost = 0;
  for (const [run, legacyName] of legacy) {
    if (!migrate) continue;
    if (seen.has(run)) {
      // Renamed already (a crash between the write and the removal, or another host): drop it.
      await files.remove(`${RUN_INDEX}/${legacyName}`);
      continue;
    }
    const name = await migrate(legacyName);
    if (!name && !(await files.exists(`${RUN_INDEX}/${legacyName}`))) lost++;
    if (name) {
      const parsed = parseIndexName(name) as { run: string; startedAt: number };
      listed.push({ run, name, startedAt: parsed.startedAt });
      seen.add(run);
    }
  }
  // Renamed by another host meanwhile: one more list finds their new names.
  if (lost > 0 && retry) return listIndex(files, state, migrate, stats, false);
  for (const f of listed) {
    if (state.names.get(f.run) !== f.name) setName(state, f.run, f.name);
  }
  for (const [run, legacyName] of legacy) if (!seen.has(run)) setName(state, run, legacyName);
  for (const run of [...state.names.keys()]) {
    if (!seen.has(run) && !legacy.has(run) && (state.setAt.get(run) ?? 0) <= startSeq) {
      dropName(state, run);
    }
  }
  return { listed, legacy };
}

/** One list at a time per store: a caller arriving while one runs waits for it. */
async function relist(
  files: RunFiles,
  state: IndexNames,
  migrate?: MigrateIndexName,
): Promise<IndexFile[] | undefined> {
  if (state.listing) {
    await state.listing;
    return undefined;
  }
  let result: IndexFile[] = [];
  const listing = listIndex(files, state, migrate).then((r) => {
    result = r.listed;
  });
  state.listing = listing;
  try {
    await listing;
  } finally {
    if (state.listing === listing) state.listing = undefined;
  }
  return result;
}

/** How a lookup by run id treats a miss. */
export type IndexLookup = {
  /**
   * `throttled` (the default): list the index again unless a list began within `RELIST_MS`;
   * `always`: list again (a run id about to be taken); `never`: the map is the answer (a run this
   * host runs, whose entry only this host writes).
   */
  relist?: "throttled" | "always" | "never";
};

/** The name of a run's entry; undefined when the index has none (see `IndexLookup`). */
export async function indexEntryName(
  files: RunFiles,
  run: string,
  lookup: IndexLookup = {},
  migrate?: MigrateIndexName,
): Promise<string | undefined> {
  const state = namesOf(files);
  if (state.listedAt === undefined) await relist(files, state, migrate);
  else if (state.listing) await state.listing;
  const known = state.names.get(run);
  if (known !== undefined) return known;
  const mode = lookup.relist ?? "throttled";
  if (mode === "never") return undefined;
  if (mode === "throttled" && Date.now() - (state.listedAt ?? 0) < RELIST_MS) return undefined;
  await relist(files, state, migrate);
  return state.names.get(run);
}

/** Records a name this store's writer gave a run's entry; the name it had before, if any. */
export function noteIndexName(files: RunFiles, run: string, name: string): string | undefined {
  const state = namesOf(files);
  const before = state.names.get(run);
  setName(state, run, name);
  return before;
}

/** Forgets a run's entry name (removed, or found gone), when it is still `name` (or any). */
export function forgetIndexName(files: RunFiles, run: string, name?: string) {
  const state = namesOf(files);
  if (name === undefined || state.names.get(run) === name) dropName(state, run);
}

/**
 * The run index's files, oldest start first (one list; the store's names map refreshed; legacy
 * names renamed through `migrate`, or left out of the list without it).
 */
export async function listRunIndex(
  files: RunFiles,
  migrate?: MigrateIndexName,
  options: { versions?: boolean } = {},
): Promise<IndexFile[]> {
  const state = namesOf(files);
  if (state.listing) await state.listing;
  const { listed } = await listIndex(files, state, migrate, options.versions ?? true);
  return listed.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

/** Whether the run index has an entry for the run: listed again on a miss (an id about to be taken). */
export const isIndexed = async (files: RunFiles, run: string, lookup: IndexLookup = {}) => {
  const name = await indexEntryName(files, run, { relist: lookup.relist ?? "always" });
  if (name === undefined) return false;
  if (await files.exists(`${RUN_INDEX}/${name}`)) return true;
  forgetIndexName(files, run, name);
  return (await indexEntryName(files, run, { relist: "always" })) !== undefined;
};
