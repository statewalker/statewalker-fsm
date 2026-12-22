// A Durable Object's runtime on Node, for the engine object's tests (statewalker-fsm#522): its
// state over Node's SQLite (node-sql-storage.ts) with a recorded alarm, and a Worker Loader whose
// workers run in this process, each bundle's modules imported from a folder of their own.
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";
import type {
  DurableObjectStateLike,
  HibernatableWebSocketLike,
  WorkerCodeLike,
  WorkerLoaderLike,
} from "../../src/durable-object/index.ts";
import { nodeSqlStorage } from "./node-sql-storage.ts";

export type NodeObjectState = DurableObjectStateLike & {
  /** When the object's alarm is set for; undefined when none is. */
  readonly alarm: number | undefined;
  /** SQL statements executed so far. */
  readonly statements: number;
};

/** An object's state over `db`: a new state over the same `db` is the object loaded again. */
export function nodeObjectState(db: DatabaseSync): NodeObjectState {
  const sql = nodeSqlStorage({ db });
  let alarm: number | undefined;
  return {
    get alarm() {
      return alarm;
    },
    get statements() {
      return sql.counts.statements;
    },
    storage: {
      sql: sql.sql,
      transactionSync: sql.transactionSync,
      getAlarm: async () => alarm ?? null,
      setAlarm: async (at) => {
        alarm = typeof at === "number" ? at : at.getTime();
      },
      deleteAlarm: async () => {
        alarm = undefined;
      },
    },
    acceptWebSocket: () => {},
    getWebSockets: (): HibernatableWebSocketLike[] => [],
    blockConcurrencyWhile: (fn) => fn(),
  };
}

const ENTRYPOINT = 'import { WorkerEntrypoint } from "cloudflare:workers";';

/**
 * A Worker Loader whose workers run in this process: each worker's modules are written to a
 * folder of their own (removed by `dispose`), the runtime's `WorkerEntrypoint` a plain class.
 */
export function nodeWorkerLoader(): WorkerLoaderLike & { dispose(): Promise<void> } {
  const folders: string[] = [];
  const workers = new Map<string, Promise<Record<string, (...a: unknown[]) => unknown>>>();
  const load = async (code: WorkerCodeLike) => {
    const folder = await mkdtemp(join(tmpdir(), "fsm-worker-"));
    folders.push(folder);
    for (const [name, source] of Object.entries(code.modules)) {
      const text = source.replace(ENTRYPOINT, "class WorkerEntrypoint {}");
      await mkdir(join(folder, name, ".."), { recursive: true });
      await writeFile(
        join(folder, name.replace(/\.js$/, ".mjs")),
        text.replaceAll('.js"', '.mjs"'),
      );
    }
    const main = join(folder, code.mainModule.replace(/\.js$/, ".mjs"));
    const { default: Entry } = await import(pathToFileURL(main).href);
    return new Entry();
  };
  return {
    get(id, getCode) {
      return {
        getEntrypoint: () =>
          new Proxy(
            {},
            {
              get: (_, method: string) => {
                if (method === "then") return undefined;
                return async (...args: unknown[]) => {
                  let worker = workers.get(id);
                  if (!worker) {
                    worker = Promise.resolve(getCode()).then(load);
                    workers.set(id, worker);
                  }
                  return (await worker)[method](...args);
                };
              },
            },
          ),
      };
    },
    async dispose() {
      await Promise.all(folders.map((f) => rm(f, { recursive: true, force: true })));
    },
  };
}
