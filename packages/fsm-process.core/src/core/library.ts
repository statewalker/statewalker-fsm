// The process library of a host: published bundles by definition hash, and an index by name. It
// only ever adds. Portable: it keeps everything in a FilesApi (the run store's, or another), laid
// out by library-layout.ts.
import type { ProcessBundle } from "../definitions/index.ts";
import { importLoader } from "./adapters.ts";
import {
  indexBundle,
  isDefinitionHash,
  isProcessName,
  isPublished,
  type LibraryEntry,
  listLibraryEntries,
  readBundleFiles,
  readBundleName,
  readLibraryEntry,
  writeBundle,
} from "./library-layout.ts";
import type { ProcessLoader, RunFiles } from "./ports.ts";

export type { LibraryEntry } from "./library-layout.ts";

export type ProcessLibrary = {
  /**
   * Adds bundles: each under its hash (once: a hash names one content), and its hash at the end
   * of its name's index. Nothing is ever removed. Resolves the hashes that were new.
   */
  publish(bundles: ProcessBundle[]): Promise<string[]>;
  /** A process's definition hash: a published name's newest, or a published hash itself. */
  resolve(process: string): Promise<string>;
  /** The published names, sorted. */
  list(): Promise<LibraryEntry[]>;
  /** The name of a published hash, if it is one. */
  nameOf(hash: string): Promise<string | undefined>;
  /** Loads published bundles by hash (cached). */
  loader: ProcessLoader;
};

export function filesProcessLibrary(files: RunFiles): ProcessLibrary {
  // Publishes one at a time: two publishes of one name never lose a hash.
  let queue: Promise<unknown> = Promise.resolve();

  const loader = importLoader((hash) => readBundleFiles(files, hash));

  const library: ProcessLibrary = {
    publish(bundles) {
      const next = queue.then(async () => {
        const added: string[] = [];
        for (const bundle of bundles) {
          const { hash, name } = bundle.manifest;
          if (!isDefinitionHash(hash) || !isProcessName(name)) {
            throw new Error(`bundle ${name} (${hash}) has no valid name or hash`);
          }
          if (await writeBundle(files, bundle)) added.push(hash);
          await indexBundle(files, name, hash);
        }
        return added;
      });
      queue = next.catch(() => {});
      return next;
    },
    async resolve(process) {
      if (await isPublished(files, process)) return process;
      const hash = isProcessName(process)
        ? (await readLibraryEntry(files, process))?.hashes.at(-1)
        : undefined;
      if (!hash) throw new Error(`no published process "${process}"`);
      return hash;
    },
    list: () => listLibraryEntries(files),
    nameOf: (hash) => readBundleName(files, hash),
    loader,
  };
  return library;
}
