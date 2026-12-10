// Where a process library keeps its files, and their encoding, read and written only here (the
// host's `core/library.ts` and the Durable Object run directory both go through it):
//
//   /bundles/<hash>/…                    a published bundle's files (bundleFiles)
//   /index/processes/<name>.json         {"name", "hashes": [oldest … newest]}
import {
  BUNDLE_FILES,
  bundleFiles,
  decodeBundleManifest,
  type ProcessBundle,
} from "../definitions/index.ts";
import type { RunFiles } from "./ports.ts";

/** A process name and its published definition hashes, the oldest first. */
export type LibraryEntry = { name: string; hashes: string[] };

const BUNDLES = "/bundles";
const INDEX = "/index/processes";
const HASH = /^[0-9a-f]{64}$/;
const NAME = /^[A-Za-z0-9_.-]+$/;

/** A definition hash: 64 lowercase hex digits. */
export const isDefinitionHash = (hash: string) => HASH.test(hash);

/** A published process name: letters, digits, `_`, `.`, `-`. */
export const isProcessName = (name: string) => NAME.test(name);

const bundleFolder = (hash: string) => `${BUNDLES}/${hash}`;
const indexPath = (name: string) => `${INDEX}/${name}.json`;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

async function readText(files: RunFiles, path: string): Promise<string | undefined> {
  if (!(await files.exists(path))) return undefined;
  let text = "";
  for await (const bytes of files.read(path)) text += decoder.decode(bytes, { stream: true });
  return text + decoder.decode();
}

const writeText = (files: RunFiles, path: string, text: string) =>
  files.write(path, [encoder.encode(text)]);

/** Whether a bundle with this hash is published. */
export const isPublished = async (files: RunFiles, hash: string) =>
  isDefinitionHash(hash) && (await files.exists(bundleFolder(hash)));

/** Stores a bundle's files under its hash, unless they are there; true when it was new. */
export async function writeBundle(files: RunFiles, bundle: ProcessBundle): Promise<boolean> {
  const folder = bundleFolder(bundle.manifest.hash);
  if (await files.exists(folder)) return false;
  for (const [path, text] of Object.entries(bundleFiles(bundle))) {
    await writeText(files, `${folder}/${path}`, text);
  }
  return true;
}

/** A published bundle's files, by path in the bundle; undefined when it is not published. */
export async function readBundleFiles(
  files: RunFiles,
  hash: string,
): Promise<Record<string, string> | undefined> {
  if (!(await isPublished(files, hash))) return undefined;
  const folder = bundleFolder(hash);
  const out: Record<string, string> = {};
  for await (const entry of files.list(folder, { recursive: true })) {
    if (entry.kind !== "file") continue;
    out[entry.path.slice(folder.length + 1)] = (await readText(files, entry.path)) ?? "";
  }
  return out;
}

/** The name in a published bundle's manifest. */
export async function readBundleName(files: RunFiles, hash: string): Promise<string | undefined> {
  if (!(await isPublished(files, hash))) return undefined;
  const text = await readText(files, `${bundleFolder(hash)}/${BUNDLE_FILES.manifest}`);
  if (text === undefined) return undefined;
  const { name } = decodeBundleManifest(text);
  return typeof name === "string" ? name : undefined;
}

/** A name's index entry; undefined when the name was never published. */
export async function readLibraryEntry(
  files: RunFiles,
  name: string,
): Promise<LibraryEntry | undefined> {
  return JSON.parse((await readText(files, indexPath(name))) ?? "null") ?? undefined;
}

/** Puts `hash` last in its name's index entry, unless it is last already. */
export async function indexBundle(files: RunFiles, name: string, hash: string): Promise<void> {
  const entry = (await readLibraryEntry(files, name)) ?? { name, hashes: [] };
  if (entry.hashes[entry.hashes.length - 1] === hash) return;
  entry.hashes = [...entry.hashes.filter((h) => h !== hash), hash];
  await writeText(files, indexPath(name), `${JSON.stringify(entry, null, 2)}\n`);
}

/** Every name's index entry, by name. */
export async function listLibraryEntries(files: RunFiles): Promise<LibraryEntry[]> {
  if (!(await files.exists(INDEX))) return [];
  const out: LibraryEntry[] = [];
  for await (const file of files.list(INDEX)) {
    if (file.kind !== "file" || !file.name.endsWith(".json")) continue;
    const entry = await readLibraryEntry(files, file.name.slice(0, -".json".length));
    if (entry) out.push(entry);
  }
  return out.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}
