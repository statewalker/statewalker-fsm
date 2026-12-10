// PROTOTYPE (#687, triggers). The one owner of how run data sits in the KV port: a file's content is
// stored as is, every other kind as JSON. Reading a deeper variable path reads its top-level key.
import { type DataKey, parseKey } from "./keys.ts";
import type { KvEntry, KvOp, KvPort } from "./kv.ts";

export type Entry = { name: string; version: string };
export type DataChange = { key: DataKey; value?: unknown };

const isRaw = (key: DataKey) => {
  const { kind } = parseKey(key);
  return kind === "file" || kind === "shared";
};

/** The stored key of a data key: a variable's top-level key. */
function storedKey(key: DataKey): { stored: string; rest: string[] } {
  const { kind, path } = parseKey(key);
  if (kind !== "var") return { stored: key, rest: [] };
  const [top, ...rest] = path.split(".");
  return { stored: `var:${top}`, rest };
}

export async function readData(kv: KvPort, key: DataKey): Promise<unknown> {
  const { stored, rest } = storedKey(key);
  const raw = await kv.get(stored);
  if (raw === undefined) return undefined;
  let value: unknown = isRaw(stored) ? raw : JSON.parse(raw);
  for (const part of rest) {
    if (typeof value !== "object" || value === null) return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}

/** The direct entries of a folder key (`file:/inbox`) or of a kind (`child:`). */
export async function listData(kv: KvPort, folder: DataKey): Promise<Entry[]> {
  const prefix = folder.endsWith(":") ? folder : `${folder.replace(/\/+$/, "")}/`;
  const entries: KvEntry[] = await kv.list(prefix);
  return entries.map((e) => ({ name: e.key.slice(prefix.length), version: e.version }));
}

export function dataOps(changes: DataChange[]): KvOp[] {
  return changes.map(({ key, value }) => {
    if (parseKey(key).kind === "var" && key.includes(".")) {
      throw new Error(`the engine writes top-level variables only: ${key}`);
    }
    if (value === undefined) return { key };
    return { key, value: isRaw(key) ? String(value) : JSON.stringify(value) };
  });
}
