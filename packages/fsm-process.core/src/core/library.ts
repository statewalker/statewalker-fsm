// The process library of a host: published bundles by definition hash, and an index by name. It
// only ever adds. Portable: it keeps everything in a FilesApi (the run store's, or another).
//
//   /bundles/<hash>/…                    a published bundle's files (bundleFiles)
//   /index/processes/<name>.json         {"name", "hashes": [oldest … newest]}
import { bundleFiles, type ProcessBundle } from "../definitions/index.ts";
import { importLoader } from "./adapters.ts";
import type { ProcessLoader, RunFiles } from "./ports.ts";

/** A process name and its published definition hashes, the oldest first. */
export type LibraryEntry = { name: string; hashes: string[] };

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

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const HASH = /^[0-9a-f]{64}$/;
const NAME = /^[A-Za-z0-9_.-]+$/;
const toJson = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const INDEX = "/index/processes";
const indexOf = (name: string) => `${INDEX}/${name}.json`;
const bundleFolder = (hash: string) => `/bundles/${hash}`;

export function filesProcessLibrary(files: RunFiles): ProcessLibrary {
  const readText = async (path: string) => {
    if (!(await files.exists(path))) return undefined;
    let text = "";
    for await (const bytes of files.read(path)) text += decoder.decode(bytes, { stream: true });
    return text + decoder.decode();
  };
  const writeText = (path: string, text: string) => files.write(path, [encoder.encode(text)]);
  const readIndex = async (name: string): Promise<LibraryEntry | undefined> =>
    JSON.parse((await readText(indexOf(name))) ?? "null") ?? undefined;
  const isPublished = (hash: string) => HASH.test(hash) && files.exists(bundleFolder(hash));
  // Publishes one at a time: two publishes of one name never lose a hash.
  let queue: Promise<unknown> = Promise.resolve();

  const loader = importLoader(async (hash) => {
    if (!(await isPublished(hash))) return undefined;
    const folder = bundleFolder(hash);
    const out: Record<string, string> = {};
    for await (const entry of files.list(folder, { recursive: true })) {
      if (entry.kind !== "file") continue;
      out[entry.path.slice(folder.length + 1)] = (await readText(entry.path)) ?? "";
    }
    return out;
  });

  const library: ProcessLibrary = {
    publish(bundles) {
      const next = queue.then(async () => {
        const added: string[] = [];
        for (const bundle of bundles) {
          const { hash, name } = bundle.manifest;
          if (!HASH.test(hash) || !NAME.test(name)) {
            throw new Error(`bundle ${name} (${hash}) has no valid name or hash`);
          }
          if (!(await files.exists(bundleFolder(hash)))) {
            for (const [path, text] of Object.entries(bundleFiles(bundle))) {
              await writeText(`${bundleFolder(hash)}/${path}`, text);
            }
            added.push(hash);
          }
          const index = (await readIndex(name)) ?? { name, hashes: [] };
          if (index.hashes[index.hashes.length - 1] !== hash) {
            index.hashes = [...index.hashes.filter((h) => h !== hash), hash];
            await writeText(indexOf(name), toJson(index));
          }
        }
        return added;
      });
      queue = next.catch(() => {});
      return next;
    },
    async resolve(process) {
      if (await isPublished(process)) return process;
      const hash = NAME.test(process) ? (await readIndex(process))?.hashes.at(-1) : undefined;
      if (!hash) throw new Error(`no published process "${process}"`);
      return hash;
    },
    async list() {
      if (!(await files.exists(INDEX))) return [];
      const out: LibraryEntry[] = [];
      for await (const entry of files.list(INDEX)) {
        if (entry.kind !== "file" || !entry.name.endsWith(".json")) continue;
        const index = await readIndex(entry.name.slice(0, -".json".length));
        if (index) out.push(index);
      }
      return out.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    },
    async nameOf(hash) {
      if (!(await isPublished(hash))) return undefined;
      const manifest = JSON.parse((await readText(`${bundleFolder(hash)}/process.json`)) ?? "{}");
      return typeof manifest.name === "string" ? manifest.name : undefined;
    },
    loader,
  };
  return library;
}
