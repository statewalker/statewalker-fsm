// The transfer of a run store's files into another store, in batches (statewalker-root#774): how
// the scale tests load runs the harness built on Node into the browser's OPFS and the workerd
// engine object's storage. The batch's shape is written and read only here; it knows nothing of
// the store's layout, only its files. Runs in Node, in a page and in workerd (no Node APIs).
import type { RunFiles } from "@statewalker/fsm-process.core";

const FORMAT = 1;
/** The files of a batch written at once. */
const WRITES_AT_ONCE = 16;

type Batch = { format: typeof FORMAT; files: Array<{ path: string; data: string }> };

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

function fromBase64(text: string): Uint8Array {
  const binary = atob(text);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

async function readAll(files: RunFiles, path: string): Promise<Uint8Array> {
  const parts: Uint8Array[] = [];
  let size = 0;
  for await (const part of files.read(path)) {
    parts.push(part);
    size += part.length;
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

/** Every file of `files`, as encoded batches of about `bytes` of content each. */
export async function* readBatches(
  files: RunFiles,
  options: { bytes: number },
): AsyncGenerator<string> {
  let batch: Batch["files"] = [];
  let size = 0;
  const flush = () => {
    const encoded = JSON.stringify({ format: FORMAT, files: batch } satisfies Batch);
    batch = [];
    size = 0;
    return encoded;
  };
  for await (const entry of files.list("/", { recursive: true })) {
    if (entry.kind !== "file") continue;
    const data = await readAll(files, entry.path);
    batch.push({ path: entry.path, data: toBase64(data) });
    size += data.length;
    if (size >= options.bytes) yield flush();
  }
  if (batch.length) yield flush();
}

/** Writes an encoded batch's files into `files`; resolves how many. */
export async function writeBatch(files: RunFiles, encoded: string): Promise<number> {
  const batch = JSON.parse(encoded) as Partial<Batch>;
  if (batch?.format !== FORMAT || !Array.isArray(batch.files)) {
    throw new Error("not a batch of run store files of format 1");
  }
  // Several at once: a store's call can take milliseconds each (OPFS), and the files differ.
  const queue = [...batch.files];
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      await files.write(next.path, [fromBase64(next.data)]);
    }
  };
  await Promise.all(Array.from({ length: WRITES_AT_ONCE }, worker));
  return batch.files.length;
}

/**
 * An encoded batch split by where its files go (`routeOf(path)`): one encoded batch per route,
 * each file in its own route's, as it was (statewalker-root#770: a run's files to its object).
 */
export function splitBatch(
  encoded: string,
  routeOf: (path: string) => string,
): Map<string, string> {
  const batch = JSON.parse(encoded) as Partial<Batch>;
  if (batch?.format !== FORMAT || !Array.isArray(batch.files)) {
    throw new Error("not a batch of run store files of format 1");
  }
  const routes = new Map<string, Batch["files"]>();
  for (const file of batch.files) {
    const route = routeOf(file.path);
    const files = routes.get(route) ?? [];
    files.push(file);
    routes.set(route, files);
  }
  return new Map(
    [...routes].map(([route, files]) => [
      route,
      JSON.stringify({ format: FORMAT, files } satisfies Batch),
    ]),
  );
}
