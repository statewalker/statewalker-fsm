// PROTOTYPE (#687, triggers). The storage port each runtime provides to the trigger prototype: raw
// strings by key, listings with a cheap version per entry, and an atomic batch where the runtime
// can (the DO's SQLite: one transaction). Only run-data.ts and trigger-records.ts use it.
export type KvEntry = { key: string; version: string };
export type KvOp = { key: string; value?: string };

export interface KvPort {
  get(key: string): Promise<string | undefined>;
  /** Direct entries whose key starts with `prefix` (a folder: `file:/inbox/`), with a version. */
  list(prefix: string): Promise<KvEntry[]>;
  /** Writes (value) and deletes (no value), atomically where the runtime can. */
  batch(ops: KvOp[]): Promise<void>;
}

/** In memory: the version is a write counter. */
export function memoryKv(): KvPort & { data: Map<string, { value: string; version: string }> } {
  const data = new Map<string, { value: string; version: string }>();
  let n = 0;
  return {
    data,
    async get(key) {
      return data.get(key)?.value;
    },
    async list(prefix) {
      return [...data.entries()]
        .filter(([k]) => k.startsWith(prefix) && !k.slice(prefix.length).includes("/"))
        .map(([key, e]) => ({ key, version: e.version }))
        .sort((a, b) => (a.key < b.key ? -1 : 1));
    },
    async batch(ops) {
      for (const op of ops) {
        if (op.value === undefined) data.delete(op.key);
        else data.set(op.key, { value: op.value, version: String(++n) });
      }
    },
  };
}
