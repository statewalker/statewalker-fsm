// A Durable Object storage on Node's SQLite, for the SQL run store's tests: its SqlStorageLike
// port and `transactionSync`, nested transactions joining the outermost one as workerd's do.
import { DatabaseSync } from "node:sqlite";
import type { DurableObjectStorageLike } from "../../src/durable-object/index.ts";

export type NodeSqlStorage = Pick<DurableObjectStorageLike, "sql" | "transactionSync"> & {
  /** Statements executed and outermost transactions run so far. */
  counts: { statements: number; transactions: number };
};

/** `db` (a fresh in-memory one by default); `seen` sees each statement and its bindings. */
export function nodeSqlStorage(
  options: { db?: DatabaseSync; seen?: (query: string, bindings: unknown[]) => void } = {},
): NodeSqlStorage {
  const db = options.db ?? new DatabaseSync(":memory:");
  const counts = { statements: 0, transactions: 0 };
  let depth = 0;
  return {
    counts,
    sql: {
      exec(query: string, ...bindings: unknown[]): never {
        counts.statements++;
        options.seen?.(query, bindings);
        const out = db
          .prepare(query)
          .all(...(bindings as Array<string | number | null | Uint8Array>)) as Array<
          Record<string, unknown>
        >;
        return Object.assign(out, { toArray: () => out, one: () => out[0] }) as never;
      },
    },
    transactionSync<T>(fn: () => T): T {
      if (depth++ === 0) {
        counts.transactions++;
        db.exec("BEGIN");
      }
      try {
        const result = fn();
        if (depth === 1) db.exec("COMMIT");
        return result;
      } catch (error) {
        if (depth === 1) db.exec("ROLLBACK");
        throw error;
      } finally {
        depth--;
      }
    },
  };
}
