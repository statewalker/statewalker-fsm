// PROTOTYPE (#687, triggers). The KV port on a Durable Object's SQLite: one table, a batch is one
// transaction. A row's version counts its writes.
type Sql = { exec<T>(query: string, ...b: unknown[]): { toArray(): T[] } };
export type StorageLike = { sql: Sql; transactionSync<T>(fn: () => T): T };
import type { KvPort } from "../kv.ts";

export function sqlKv(storage: StorageLike): KvPort {
  const { sql } = storage;
  sql.exec("CREATE TABLE IF NOT EXISTS p687_kv (key TEXT PRIMARY KEY, value TEXT NOT NULL, version INTEGER NOT NULL)");
  return {
    async get(key) {
      return sql.exec<{ value: string }>("SELECT value FROM p687_kv WHERE key = ?", key).toArray()[0]?.value;
    },
    async list(prefix) {
      const rows = sql
        .exec<{ key: string; version: number }>(
          "SELECT key, version FROM p687_kv WHERE key >= ? AND key < ? ORDER BY key",
          prefix,
          `${prefix}￿`,
        )
        .toArray();
      return rows
        .filter((r) => !r.key.slice(prefix.length).includes("/"))
        .map((r) => ({ key: r.key, version: String(r.version) }));
    },
    async batch(ops) {
      storage.transactionSync(() => {
        for (const op of ops) {
          if (op.value === undefined) sql.exec("DELETE FROM p687_kv WHERE key = ?", op.key);
          else
            sql.exec(
              "INSERT INTO p687_kv (key, value, version) VALUES (?, ?, 1) ON CONFLICT(key) DO UPDATE SET value = excluded.value, version = version + 1",
              op.key,
              op.value,
            );
        }
      });
    },
  };
}
