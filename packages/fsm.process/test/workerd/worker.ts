// The test worker run in workerd by harness.ts. `PortHarness` is a Durable Object that runs one
// port suite test inside the object (each test in its own object, named by the test), with the
// object's storage as the adapters' storage.

import { exampleOf } from "../../examples/catalog.ts";
import { readCopyRemote } from "../../src/adapters/vcs/partial-copy.ts";
import {
  clockSuite,
  type PortSuite,
  processLoaderSuite,
  runLockSuite,
  runScenario,
  runStoreSuite,
  scenarios,
} from "../../src/conformance/index.ts";
import {
  type AccessPolicy,
  type Actor,
  CI_SCALE,
  dataFolder,
  type RunStore,
  runFolder,
  singleUserPolicy,
} from "../../src/core/index.ts";
import { debugStore } from "../../src/debug/index.ts";
import type { Bundler, ProcessBundle } from "../../src/definitions/index.ts";
import {
  type AlarmClock,
  alarmClock,
  type DurableObjectStateLike,
  dependentsClient,
  durableObjectRunLock,
  EngineObject,
  encodeMessage,
  type FetcherLike,
  type HibernatableWebSocketLike,
  JobRunner,
  objectArchive,
  type R2BucketLike,
  RunDirectory,
  RunObject,
  r2ArchiveStore,
  runnerExecutor,
  SQL_LAYOUT_VERSION,
  sqlRunStore,
  type WorkerLoaderLike,
  withDependent,
  workerLoaderProcessLoader,
} from "../../src/durable-object/index.ts";
import { bench } from "../checkpoint/bench.ts";
import { archiveStoreContract } from "../durable-object/archive-store-contract.ts";
import { type FullFiles, filesContract } from "../durable-object/files-contract.ts";
import { runExample } from "../examples/run-example.ts";
import { observeIn, workflowFiles, workflowHost, workSource } from "../workflows/fsm-run.ts";
import { scenarios as workflowScenarios } from "../workflows/scenarios.ts";

type Env = {
  HARNESS: DurableObjectNamespaceLike;
  RUN: DurableObjectNamespaceLike;
  DIRECTORY: DurableObjectNamespaceLike;
  RUNNER: DurableObjectNamespaceLike;
  /** A long effect, held by the test (harness.ts). */
  SLOW: { fetch(url: string): Promise<Response> };
  LOADER: WorkerLoaderLike;
  BUNDLER: { fetch(url: string, init: RequestInit): Promise<Response> };
  /** A file the run objects write into run `run`'s data before they load it (harness.ts). */
  INJECT_FILE?: { run: string; path: string; content: string };
  /** A run whose Run control the run objects store as a debugger's pause before they load it. */
  PAUSE_RUN?: string;
  ENGINE: DurableObjectNamespaceLike;
  /** The archive's R2 bucket (local, in Miniflare). */
  ARCHIVE: R2BucketLike;
  /** The bundles each engine object publishes at start. */
  LIBRARY?: ProcessBundle[];
  /** How much of a run one event of the run and engine objects carries (their `slice`). */
  SLICE?: { commits: number; ms: number };
  /** How much of a shallow copy one alarm of a run object completes (statewalker-fsm#492). */
  COPY_SLICE?: { bytes: number; commits: number; retryMs: number };
  /** The run objects' `logTimeout`: 0 commits at each step. */
  LOG_TIMEOUT?: number;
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
    const { suite, test, files } = (await request.json()) as {
      suite: string;
      test: string;
      files?: Record<string, string>;
    };
    try {
      if (suite === "bench") return Response.json({ ok: true, result: await this.bench(test) });
      if (suite === "workflow") {
        return Response.json({ ok: true, result: await this.workflow(test) });
      }
      if (suite === "example") {
        return Response.json({ ok: true, result: await this.example(test, files ?? {}) });
      }
      if (suite === "scenario") await this.scenario(test);
      else if (suite === "replay") await this.scenario(test, { replay: true });
      else await this.run(suite, test);
      return Response.json({ ok: true });
    } catch (error) {
      return Response.json({ ok: false, error: errorText(error) });
    }
  }

  /**
   * Runs an example process of the library `files` (read by the Node test) to its end with its
   * scripted answers, on this object's storage, its processes loaded through the Worker Loader.
   */
  async example(name: string, files: Record<string, string>) {
    const store = sqlRunStore(this.state.storage);
    const outcome = await runExample(
      {
        bundler: serviceBundler(this.env),
        runStore: () => inFolder(store, "/example"),
        loader: (bundles) =>
          workerLoaderProcessLoader({
            loader: this.env.LOADER,
            source: async (hash) => bundles.get(hash),
          }),
      },
      files,
      exampleOf(name),
    );
    return { end: outcome.end, unused: outcome.unused, variables: outcome.variables };
  }

  /**
   * Runs a conformance scenario of the step API (test/workflows/scenarios.ts) in an FSM state
   * whose handler runs in a Worker Loader's worker (statewalker/statewalker-fsm#474), on this
   * object's storage and a manual clock from the scenarios' start; returns what it observed.
   */
  async workflow(name: string) {
    const scenario = workflowScenarios.find((s) => s.name === name);
    if (!scenario) throw new Error(`no workflow scenario "${name}"`);
    const host = await workflowHost(workflowFiles(workSource(scenario.code)), {
      start: Date.UTC(2026, 0, 1),
      bundler: serviceBundler(this.env),
      loader: (bundles) =>
        workerLoaderProcessLoader({
          loader: this.env.LOADER,
          source: async (hash) => bundles.get(hash),
        }),
      runStore: inFolder(sqlRunStore(this.state.storage), "/workflow"),
    });
    return observeIn(host, scenario);
  }

  /** Runs one engine scenario in this object, the scale ones at `CI_SCALE`; with `replay`, in that mode. */
  async scenario(name: string, options: { replay?: boolean } = {}): Promise<void> {
    const scenario = scenarios.find((s) => s.name === name);
    if (!scenario) throw new Error(`no scenario "${name}"`);
    const store = sqlRunStore(this.state.storage);
    let stores = 0;
    await runScenario(
      scenario,
      {
        bundler: serviceBundler(this.env),
        runStore: () => inFolder(store, `/store-${++stores}`),
        loader: (bundles) =>
          workerLoaderProcessLoader({
            loader: this.env.LOADER,
            source: async (hash) => bundles.get(hash),
          }),
        // Local workerd enforces no Worker Loader limits: it refuses every budget, explicitly
        // (statewalker-fsm#115).
        budgetLoader: (bundles, budget) =>
          workerLoaderProcessLoader({
            loader: this.env.LOADER,
            source: async (hash) => bundles.get(hash),
            budget,
          }),
        scale: CI_SCALE,
      },
      options,
    );
  }

  /**
   * Measures a checkpointed run in this object, on its SQLite storage: `test` is
   * `<workload>:<steps>:<label>` (test/checkpoint/bench.ts).
   */
  async bench(test: string) {
    const [workload, steps] = test.split(":");
    const store = sqlRunStore(this.state.storage);
    return bench(
      {
        bundler: serviceBundler(this.env),
        runStore: () => inFolder(store, "/bench"),
        loader: (bundles) =>
          workerLoaderProcessLoader({
            loader: this.env.LOADER,
            source: async (hash) => bundles.get(hash),
          }),
        now: () => performance.now(),
      },
      workload as "loop" | "expense",
      Number(steps),
    );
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
        const storage = this.state.storage;
        // Time passes; then an alarm already due is given up to 5 s to be delivered (the runtime
        // delivers storage alarms late under load), and to its handlers.
        const advance = async (ms: number) => {
          await wait(ms + 5);
          for (let i = 0; i < 250; i++) {
            const at = await storage.getAlarm();
            if (at === null || at > Date.now()) break;
            await wait(20);
          }
          await wait(5);
        };
        return find(clockSuite).run({ clock: this.clock, advance });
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
      case "archive store: object":
      case "archive store: r2": {
        const test = archiveStoreContract.find((t) => t.name === name);
        if (!test) throw new Error(`no archive store case "${name}"`);
        // R2's bucket is the Worker's: each test under a prefix of its own. Parts of R2's least.
        const store =
          suite === "archive store: r2"
            ? r2ArchiveStore(this.env.ARCHIVE, {
                prefix: `${crypto.randomUUID()}/`,
                partSize: 5 * 1024 * 1024,
              })
            : objectArchive()(sqlRunStore(this.state.storage));
        return test.run(store);
      }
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

const me = { kind: "person" as const, id: "me" };

/**
 * The host's run directory: one object. It serves the explorer and the engine API spanning the run
 * objects (statewalker/statewalker-root#770), the actor of each call to a run object in `x-actor`.
 */
export class FsmDirectory {
  readonly directory: RunDirectory;
  constructor(ctx: DurableObjectStateLike, env: Env) {
    this.directory = new RunDirectory(ctx, {
      policy: singleUserPolicy(me),
      actorOf: (request) => ({ kind: "person", id: request.headers.get("x-actor") ?? "me" }),
      runObject: (run) => env.RUN.get(env.RUN.idFromName(run)) as FetcherLike,
      actorHeaders: (actor) => ({ "x-actor": actor.id }),
    });
  }
  fetch(request: Request) {
    return this.directory.fetch(request);
  }
  webSocketMessage(ws: HibernatableWebSocketLike, message: string | ArrayBuffer) {
    return this.directory.webSocketMessage(ws, message);
  }
  webSocketClose(ws: HibernatableWebSocketLike) {
    return this.directory.webSocketClose(ws);
  }
  webSocketError(ws: HibernatableWebSocketLike) {
    return this.directory.webSocketClose(ws);
  }
}

/**
 * The run objects' policy: the one person may do anything; `starter` may start a process and read
 * its run, but not control a run (a paused start needs `run.control` too); `restorer` may read
 * and restart a run, but not control one.
 */
const runPolicy: AccessPolicy = {
  can: (actor, act) =>
    actor.id === me.id ||
    (actor.id === "starter" && (act === "process.start" || act === "run.read")) ||
    // `restorer` may restart a run from here, but not control one (a paused restart).
    (actor.id === "restorer" && (act === "run.read" || act === "run.restore")),
  hasRole: (actor) => actor.id === me.id,
};

/** A run's object: the test host's class, forwarding to RunObject. */
export class FsmRun {
  run!: RunObject;
  /** The requests this object made to other run objects (statewalker-fsm#491), until read. */
  private requests: string[] = [];
  /** The bytes of each answer of another run object, by request (statewalker-fsm#492). */
  private received: Array<{ request: string; bytes: number }> = [];
  /** The runs whose objects this one cannot reach (statewalker-fsm#492). */
  private readonly unreachable = new Set<string>();
  /** A test's hold on the object's alarms (`/hold-alarms`, `/release-alarms`). */
  private alarms = { held: false, missed: false };
  constructor(
    private readonly ctx: DurableObjectStateLike,
    private readonly env: Env,
  ) {
    const inject = env.INJECT_FILE;
    const pause = env.PAUSE_RUN;
    if (!inject && !pause) {
      this.run = this.create(ctx, env);
      return;
    }
    // A change made while the run was down: written before the run object loads the run.
    void ctx.blockConcurrencyWhile(async () => {
      const store = sqlRunStore(ctx.storage);
      if (inject && (await store.files.exists(runFolder(inject.run)))) {
        const path = `${dataFolder(inject.run, "root")}/${inject.path}`;
        await store.files.write(path, [new TextEncoder().encode(inject.content)]);
      }
      if (pause && (await store.files.exists(runFolder(pause)))) {
        await debugStore(store.files).writeControl({ run: pause, paused: true, breakpoints: [] });
      }
      this.run = this.create(ctx, env);
    });
  }
  private create(ctx: DurableObjectStateLike, env: Env) {
    return new RunObject(ctx, {
      ...(env.SLICE ? { slice: env.SLICE } : {}),
      ...(env.LOG_TIMEOUT !== undefined ? { logTimeout: env.LOG_TIMEOUT } : {}),
      policy: runPolicy,
      loader: env.LOADER,
      directory: env.DIRECTORY.get(env.DIRECTORY.idFromName("directory")),
      // The other runs' objects: an alternative's object fetches its original's copy there.
      federation: {
        runObject: (run) => {
          const stub = env.RUN.get(env.RUN.idFromName(run)) as FetcherLike;
          return {
            fetch: async (input: string | Request, init?: RequestInit) => {
              const url = new URL(typeof input === "string" ? input : input.url);
              const request = `${init?.method ?? "GET"} ${url.pathname}`;
              this.requests.push(request);
              if (this.unreachable.has(run)) {
                throw new Error("Network connection lost.");
              }
              for (const cut of this.unreachable) {
                if (cut.startsWith(`${run}~`) && url.pathname.includes(cut.slice(run.length + 1))) {
                  throw new Error("Network connection lost.");
                }
              }
              const response = await stub.fetch(input, init);
              if (!response.body) return response;
              // Counted as it is read: a git client stops at its last packet, before the end.
              const answer = { request, bytes: 0 };
              this.received.push(answer);
              const counted = response.body.pipeThrough(
                new TransformStream<Uint8Array, Uint8Array>({
                  transform: (chunk, controller) => {
                    answer.bytes += chunk.length;
                    controller.enqueue(chunk);
                  },
                }),
              );
              return new Response(counted, { status: response.status, headers: response.headers });
            },
          } as FetcherLike;
        },
        actorHeaders: (actor) => ({ "x-actor": actor.id }),
      },
      // An alternative whose id ends with `-bundle` is copied as a bundle (the comparison's
      // baseline, statewalker-fsm#491); any other shallowly.
      restartCopy: (alt) => (alt.endsWith("-bundle") ? "bundle" : "shallow"),
      ...(env.COPY_SLICE ? { copySlice: env.COPY_SLICE } : {}),
      actorOf: (request) => {
        const id = request.headers.get("x-actor") ?? "me";
        return { kind: "person", id };
      },
      // The host's archive: a folder of the object's own storage (the apps' local default).
      archive: objectArchive(),
      api(channel, actor, run) {
        channel.addEventListener("message", (event) => {
          // `{start}`: a start through the run's engine API, as a host serving it here would.
          const start = (event.data as { start?: { process: string; runId?: string } }).start;
          if (!start) return channel.postMessage({ echo: event.data, actor: actor.id });
          run.api.start(actor, start).then(
            (info) => channel.postMessage({ started: info.run }),
            (error: Error) => channel.postMessage({ refused: error.name }),
          );
        });
      },
      // Jobs of kind `slow` run in the runner object, never in this one.
      jobs: {
        slow: runnerExecutor(async (task) => {
          const runner = env.RUNNER.get(env.RUNNER.idFromName("runner"));
          const response = await runner.fetch(
            new Request("http://runner/", { method: "POST", body: encodeMessage(task) }),
          );
          // Read to its end: an unread body keeps this object referenced (it could not hibernate).
          const answer = await response.text();
          if (!response.ok) throw new Error(`the runner refused the job: ${answer}`);
        }),
      },
    });
  }
  fetch(request: Request) {
    const url = new URL(request.url);
    if (url.pathname.endsWith("/hold-alarms")) {
      // A test's hold on the object's alarms: they come and are kept, not run, until released.
      this.alarms = { held: true, missed: false };
      return Response.json({});
    }
    if (url.pathname.endsWith("/release-alarms")) {
      return (async () => {
        const missed = this.alarms.missed;
        this.alarms = { held: false, missed: false };
        // The alarm kept while held comes now, as the runtime delivers one: the run goes on, and
        // its object asks for its next alarm itself.
        if (missed) await this.run.alarm();
        return Response.json({});
      })();
    }
    if (url.pathname.endsWith("/rehydrate")) {
      // What CellB's hibernation does (statewalker-fsm#114): a new object over the same state.
      this.run = this.create(this.ctx, this.env);
      return this.run.fetch(new Request(url.href.replace(/rehydrate$/, "status")));
    }
    if (url.pathname.endsWith("/object-requests")) {
      // The requests to other run objects since the last read (statewalker-fsm#491).
      const requests = this.requests;
      this.requests = [];
      return Response.json({ requests });
    }
    if (url.pathname.endsWith("/object-received")) {
      // The bytes of each answer of another run object since the last read (#492).
      const received = this.received;
      this.received = [];
      return Response.json({ received });
    }
    if (url.pathname.endsWith("/unreachable")) {
      // `?run=&on=1|0`: the run's object cannot be reached from this one, or again can (#492).
      // `&only=<part>`: only the requests whose path holds `<part>` (#492: the dependents call).
      const only = url.searchParams.get("only");
      const run = `${url.searchParams.get("run") ?? ""}${only ? `~${only}` : ""}`;
      if (url.searchParams.get("on") === "1") this.unreachable.add(run);
      else this.unreachable.delete(run);
      return Response.json({ unreachable: [...this.unreachable] });
    }
    if (url.pathname.endsWith("/copy-incomplete")) {
      // Whether this object's copy of run `?run=` is still a shallow copy (#492).
      return (async () => {
        const remote = await readCopyRemote(
          this.run.store.files,
          `/runs/${url.searchParams.get("run")}`,
        );
        return Response.json({ incomplete: remote !== undefined });
      })();
    }
    if (url.pathname.endsWith("/run-files")) {
      // Each file of run folder `?run=` outside `.git`, as its SHA-256 (statewalker-fsm#491).
      return (async () => {
        const folder = `/runs/${url.searchParams.get("run")}`;
        const out: Record<string, string> = {};
        if (!(await this.run.store.files.exists(folder))) return Response.json({ files: out });
        for await (const entry of this.run.store.files.list(folder, { recursive: true })) {
          const path = entry.path.slice(folder.length + 1);
          if (entry.kind !== "file" || path === ".git" || path.startsWith(".git/")) continue;
          const parts: Uint8Array[] = [];
          for await (const part of this.run.store.files.read(entry.path)) parts.push(part);
          const bytes = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
          let at = 0;
          for (const part of parts) {
            bytes.set(part, at);
            at += part.length;
          }
          const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
          out[path] = [...hash].map((b) => b.toString(16).padStart(2, "0")).join("");
        }
        return Response.json({ files: out });
      })();
    }
    if (url.pathname.endsWith("/drop-lfs")) {
      // Removes run `?run=`'s LFS objects from this object's storage (statewalker-fsm#491).
      return (async () => {
        const dir = `/runs/${url.searchParams.get("run")}/.git/lfs/objects`;
        const removed = (await this.run.store.files.exists(dir))
          ? await this.run.store.files.remove(dir)
          : false;
        return Response.json({ removed });
      })();
    }
    if (url.pathname.endsWith("/forget-claim")) {
      // An object from before the run claim was kept (#385): no claim file, as an old object.
      return (async () => {
        await this.run.store.files.remove("/object/run");
        return Response.json({});
      })();
    }
    if (url.pathname.endsWith("/run-folders")) {
      // The run folders the object's storage holds: its run, and a copy of an original.
      return (async () => {
        const runs: string[] = [];
        for await (const entry of this.run.store.files.list("/runs")) {
          if (entry.kind === "directory") runs.push(entry.name);
        }
        return Response.json({ runs: runs.sort() });
      })();
    }
    return this.run.fetch(request);
  }
  alarm() {
    if (this.alarms.held) {
      this.alarms.missed = true;
      return;
    }
    // Each alarm's requests to other objects, apart (statewalker-fsm#492).
    this.received.push({ request: "alarm", bytes: 0 });
    this.requests.push("alarm");
    return this.run.alarm();
  }
  webSocketMessage(ws: HibernatableWebSocketLike, message: string | ArrayBuffer) {
    return this.run.webSocketMessage(ws, message);
  }
  webSocketClose(ws: HibernatableWebSocketLike) {
    return this.run.webSocketClose(ws);
  }
  webSocketError(ws: HibernatableWebSocketLike) {
    return this.run.webSocketClose(ws);
  }
}

/** A tenant's engine object: the test host's class, forwarding to EngineObject. */
export class FsmEngine {
  readonly engine: EngineObject;
  constructor(ctx: DurableObjectStateLike, env: Env) {
    this.engine = new EngineObject(ctx, {
      ...(env.SLICE ? { slice: env.SLICE } : {}),
      actor: me,
      policy: singleUserPolicy(me),
      loader: env.LOADER,
      actorOf: (request) => ({ kind: "person", id: request.headers.get("x-actor") ?? "me" }),
      bundles: async () => env.LIBRARY ?? [],
    });
  }
  fetch(request: Request) {
    return this.engine.fetch(request);
  }
  alarm() {
    return this.engine.alarm();
  }
  webSocketMessage(ws: HibernatableWebSocketLike, message: string | ArrayBuffer) {
    return this.engine.webSocketMessage(ws, message);
  }
  webSocketClose(ws: HibernatableWebSocketLike) {
    return this.engine.webSocketClose(ws);
  }
  webSocketError(ws: HibernatableWebSocketLike) {
    return this.engine.webSocketClose(ws);
  }
}

/** The runner of `slow` jobs: it calls SLOW and posts the text back to the run's object. */
export class FsmJobRunner {
  private readonly runner: JobRunner;
  constructor(ctx: DurableObjectStateLike, env: Env) {
    this.runner = new JobRunner(ctx, {
      executors: {
        slow: { run: async () => (await env.SLOW.fetch("http://slow/")).text() },
      },
      async deliver(task, delivery) {
        const run = env.RUN.get(env.RUN.idFromName(task.run));
        const response = await run.fetch(
          new Request(`http://run/runs/${task.run}/deliver`, {
            method: "POST",
            body: encodeMessage(delivery),
          }),
        );
        const answer = await response.text();
        if (!response.ok) throw new Error(`delivery: ${response.status} ${answer}`);
      },
    });
  }
  fetch(request: Request) {
    return this.runner.fetch(request);
  }
  alarm() {
    return this.runner.alarm();
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const tenant = url.pathname.match(/^\/engine\/([^/]+)\//);
    if (tenant) {
      // A tenant's engine object, the request as it came (a WebSocket upgrade).
      return env.ENGINE.get(env.ENGINE.idFromName(decodeURIComponent(tenant[1]))).fetch(request);
    }
    if (url.pathname === "/federation/connect") {
      // The run directory's explorer and engine API, the request as it came (a WebSocket upgrade).
      return env.DIRECTORY.get(env.DIRECTORY.idFromName("directory")).fetch(request);
    }
    const bytes = await request.arrayBuffer();
    const body = new TextDecoder().decode(bytes);
    if (url.pathname.startsWith("/bare-directory/")) {
      // The directory object called with its own paths, no host prefix.
      const stub = env.DIRECTORY.get(env.DIRECTORY.idFromName("directory"));
      const path = url.pathname.slice("/bare-directory".length);
      return stub.fetch(
        new Request(`https://directory${path}`, {
          method: request.method,
          body,
          headers: request.headers,
        }),
      );
    }
    if (url.pathname === "/dependents") {
      // What an alternative's object calls on its original (statewalker-fsm#493), through the
      // dependents client: begin, complete, or a restart that fails once begun.
      const { op, original, alternative } = JSON.parse(body) as Record<string, string>;
      const client = dependentsClient(
        (run) => env.RUN.get(env.RUN.idFromName(run)) as FetcherLike,
        (actor) => ({ "x-actor": actor.id }),
      );
      const actor = { kind: "person", id: "me" } as Actor;
      try {
        if (op === "begin")
          return Response.json({ state: await client.begin(actor, original, alternative) });
        if (op === "complete") {
          await client.complete(actor, original, alternative);
          return Response.json({});
        }
        await withDependent(client, actor, original, alternative, async () => {
          throw new Error("the copy failed");
        });
      } catch (error) {
        return new Response((error as Error).message, { status: 500 });
      }
      return new Response("unknown op", { status: 400 });
    }
    if (url.pathname.startsWith("/directory/")) {
      const stub = env.DIRECTORY.get(env.DIRECTORY.idFromName("directory"));
      return stub.fetch(
        new Request(request.url, {
          method: request.method,
          headers: request.headers,
          ...(request.method === "GET" ? {} : { body }),
        }),
      );
    }
    // `…/<run>/<action>`, and the git route's deeper paths (`…/<run>/git/info/refs`).
    const runPath = url.pathname.match(/^\/runs\/([^/]+)\/.+$/);
    if (runPath) {
      const stub = env.RUN.get(env.RUN.idFromName(decodeURIComponent(runPath[1])));
      return stub.fetch(
        new Request(request.url, {
          method: request.method,
          headers: request.headers,
          // As bytes: a run copy (Restart from here) is binary, and text would change it.
          ...(request.method === "GET" ? {} : { body: bytes }),
        }),
      );
    }
    if (url.pathname === "/port" || url.pathname === "/scenario") {
      // One object per suite, test and attempt: a scenario run again in the replay mode, or a test
      // retried for its time (statewalker/statewalker-fsm#252), gets fresh storage.
      const {
        suite,
        test,
        attempt = 0,
      } = JSON.parse(body) as {
        suite: string;
        test: string;
        attempt?: number;
      };
      const stub = env.HARNESS.get(env.HARNESS.idFromName(`${suite}:${test}:${attempt}`));
      return stub.fetch(new Request("http://harness/", { method: "POST", body }));
    }
    return new Response("not found", { status: 404 });
  },
};
