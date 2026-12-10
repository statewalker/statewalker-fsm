// The test worker run in workerd by harness.ts. `PortHarness` is a Durable Object that runs one
// port suite test inside the object (each test in its own object, named by the test), with the
// object's storage as the adapters' storage.

import {
  clockSuite,
  type PortSuite,
  processLoaderSuite,
  runLockSuite,
  runStoreSuite,
  scenarios,
} from "../../src/conformance/index.ts";
import type { RunStore } from "../../src/core/index.ts";
import type { Bundler } from "../../src/definitions/index.ts";
import {
  type AlarmClock,
  alarmClock,
  type DurableObjectStateLike,
  durableObjectRunLock,
  SQL_LAYOUT_VERSION,
  sqlRunStore,
  type WorkerLoaderLike,
  workerLoaderProcessLoader,
} from "../../src/durable-object/index.ts";
import { type FullFiles, filesContract } from "../durable-object/files-contract.ts";

type Env = {
  HARNESS: DurableObjectNamespaceLike;
  LOADER: WorkerLoaderLike;
  BUNDLER: { fetch(url: string, init: RequestInit): Promise<Response> };
};
type DurableObjectNamespaceLike = {
  idFromName(name: string): unknown;
  get(id: unknown): { fetch(request: Request): Promise<Response> };
};

/** The build's bundler: the Node test runner's esbuild, through the BUNDLER service binding. */
export function serviceBundler(env: Env): Bundler {
  return async (input) => {
    const response = await env.BUNDLER.fetch("http://bundler/", {
      method: "POST",
      body: JSON.stringify(input),
    });
    if (response.ok) return response.text();
    const { message, problems } = (await response.json()) as {
      message: string;
      problems?: unknown;
    };
    throw Object.assign(new Error(message), { problems });
  };
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const errorText = (error: unknown) =>
  error instanceof Error ? `${error.name}: ${error.message}\n${error.stack ?? ""}` : String(error);

export class PortHarness {
  readonly state: DurableObjectStateLike;
  readonly env: Env;
  clock?: AlarmClock;

  constructor(state: DurableObjectStateLike, env: Env) {
    this.state = state;
    this.env = env;
  }

  async fetch(request: Request): Promise<Response> {
    const { suite, test } = (await request.json()) as { suite: string; test: string };
    try {
      if (suite === "scenario") await this.scenario(test);
      else await this.run(suite, test);
      return Response.json({ ok: true });
    } catch (error) {
      return Response.json({ ok: false, error: errorText(error) });
    }
  }

  /** Runs one engine scenario in this object, at a tenth of its size. */
  async scenario(name: string): Promise<void> {
    const scenario = scenarios.find((s) => s.name === name);
    if (!scenario) throw new Error(`no scenario "${name}"`);
    const store = sqlRunStore(this.state.storage);
    let stores = 0;
    await scenario.run({
      bundler: serviceBundler(this.env),
      runStore: () => inFolder(store, `/store-${++stores}`),
      loader: (bundles) =>
        workerLoaderProcessLoader({
          loader: this.env.LOADER,
          source: async (hash) => bundles.get(hash),
        }),
      scale: 0.1,
    });
  }

  async alarm(): Promise<void> {
    this.clock?.fire();
  }

  private async run(suite: string, name: string): Promise<void> {
    const find = <S>(s: PortSuite<S>) => {
      const found = s.tests.find((t) => t.name === name);
      if (!found) throw new Error(`no test "${name}" in the ${s.port} suite`);
      return found;
    };
    switch (suite) {
      case "clock": {
        this.clock = alarmClock(this.state.storage);
        return find(clockSuite).run({ clock: this.clock, advance: (ms) => wait(ms + 20) });
      }
      case "run lock":
        return find(runLockSuite).run({ lock: () => durableObjectRunLock(this.state), wait });
      case "files": {
        const store = sqlRunStore(this.state.storage);
        const test = filesContract.find((t) => t.name === name);
        if (!test) throw new Error(`no files case "${name}"`);
        return test.run({ files: store.files as FullFiles, append: store.append?.bind(store) });
      }
      case "sql store":
        return sqlStoreTest(this.state, name);
      case "run store":
        return find(runStoreSuite).run({ runStore: sqlRunStore(this.state.storage) });
      case "process loader":
        return find(processLoaderSuite).run({
          bundler: serviceBundler(this.env),
          loader: (bundles) =>
            workerLoaderProcessLoader({
              loader: this.env.LOADER,
              source: async (hash) => bundles.get(hash),
            }),
        });
      default:
        throw new Error(`unknown suite ${suite}`);
    }
  }
}

/**
 * A run store in `folder` of another: a scenario may ask for several new stores, and an object has
 * one SQLite store.
 */
function inFolder(store: ReturnType<typeof sqlRunStore>, folder: string): RunStore {
  const f = store.files;
  const inner = (path: string) => `${folder}${path.startsWith("/") ? path : `/${path}`}`;
  const outer = (path: string) => path.slice(folder.length) || "/";
  const files = {
    read: (path: string, options?: { start?: number; length?: number }) =>
      f.read(inner(path), options),
    write: (path: string, content: Parameters<typeof f.write>[1]) => f.write(inner(path), content),
    async *list(path: string, options?: { recursive?: boolean; after?: string }) {
      const after = options?.after === undefined ? undefined : inner(options.after);
      for await (const e of f.list(inner(path), { ...options, after })) {
        yield { ...e, path: outer(e.path) };
      }
    },
    exists: (path: string) => f.exists(inner(path)),
    remove: (path: string) => f.remove(inner(path)),
    mkdir: (path: string) => f.mkdir(inner(path)),
    stats: (path: string) => f.stats(inner(path)),
    move: (a: string, b: string) => f.move(inner(a), inner(b)),
    copy: (a: string, b: string) => f.copy(inner(a), inner(b)),
  };
  return { files, append: (path, bytes) => store.append(inner(path), bytes) };
}

const text = new TextEncoder();
async function readText(store: ReturnType<typeof sqlRunStore>, path: string) {
  let out = "";
  for await (const chunk of store.files.read(path)) out += new TextDecoder().decode(chunk);
  return out;
}

/** The SQLite store's own behaviour: what outlives the store object, and its layout version. */
async function sqlStoreTest(state: DurableObjectStateLike, name: string): Promise<void> {
  const sql = state.storage.sql;
  switch (name) {
    case "a new store over the same object reads what an earlier one wrote": {
      await sqlRunStore(state.storage).files.write("/p/a.txt", [text.encode("kept")]);
      const again = await readText(sqlRunStore(state.storage), "/p/a.txt");
      if (again !== "kept") throw new Error(`read ${again}`);
      return;
    }
    case "content no file points at is swept when a store opens": {
      sqlRunStore(state.storage);
      sql.exec(
        "INSERT INTO fs_extents (fid, off, data) VALUES (999999, 0, ?)",
        text.encode("orphan"),
      );
      sqlRunStore(state.storage);
      const left = sql.exec("SELECT count(*) AS n FROM fs_extents WHERE fid = 999999").one() as {
        n: number;
      };
      if (left.n !== 0) throw new Error(`${left.n} orphan extents left`);
      return;
    }
    case "a store refuses a newer layout version": {
      sqlRunStore(state.storage);
      sql.exec("UPDATE fs_meta SET value = ? WHERE key = 'version'", SQL_LAYOUT_VERSION + 1);
      let refused = false;
      try {
        sqlRunStore(state.storage);
      } catch {
        refused = true;
      }
      if (!refused) throw new Error("a newer layout must be refused");
      return;
    }
    case "copies into an ancestor or of the root are refused, changing nothing": {
      const store = sqlRunStore(state.storage);
      await store.files.write("/a/b/x.txt", [text.encode("x")]);
      await store.files.write("/a/y.txt", [text.encode("y")]);
      if (await store.files.copy("/a/b", "/a")) throw new Error("copied into an ancestor");
      if (await store.files.copy("/", "/z")) throw new Error("copied the root");
      if (await store.files.copy("/a/y.txt", "/a/b")) throw new Error("copied a file onto a dir");
      if ((await readText(store, "/a/b/x.txt")) !== "x") throw new Error("x changed");
      if ((await readText(store, "/a/y.txt")) !== "y") throw new Error("y changed");
      if (await store.files.exists("/z")) throw new Error("/z exists");
      return;
    }
    default:
      throw new Error(`no sql store test "${name}"`);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const body = await request.text();
    if (url.pathname === "/port" || url.pathname === "/scenario") {
      const { test } = JSON.parse(body) as { test: string };
      const stub = env.HARNESS.get(env.HARNESS.idFromName(test));
      return stub.fetch(new Request("http://harness/", { method: "POST", body }));
    }
    return new Response("not found", { status: 404 });
  },
};
