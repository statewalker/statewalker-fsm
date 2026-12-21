// The `cellb` runtime (statewalker/statewalker-root#777): the apps' workerd host of one engine
// object (workerd/host.ts, the shape CellB runs) unchanged on CellB, a Durable Objects runtime
// whose reference is workerd. CellB is not a dependency of this repository: the runtime is there
// only when CellB is, named by `FSM_CELLB` (the module of its Node entry, a path or a URL:
// cellb.dev's CI points it at its build) or installed as `@statewalker/cellb`. Each engine runs in
// a Node process of its own (cellb-host.mjs), as Miniflare runs workerd: out of Vitest's module
// runner, which would transform the project's bundle again on every start, and with CellB's process
// globals its own.
//
// Starting a process costs a test about 250 ms (Node, CellB's import, the project's load), so one
// spare, started with data of its own, waits for the next test (`servedCellb`), as cellb-browser's
// spare tab does; a suite's setup builds the project and starts the first spare
// (`prepareServedCellb`), so that its first test pays for neither.
//
// The one place the project CellB runs is shaped: `cellbProject`.

import { type ChildProcess, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { existsSync, rmSync } from "node:fs";
import { mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { inject } from "vitest";
import { sparePool } from "./spare-pool.ts";

/** CellB's Node entry as a package, when it is installed. */
const PACKAGE_ENTRY = "@statewalker/cellb/node";

/** The module of CellB's Node entry (`FSM_CELLB`, or the installed package), or none. */
export function cellbEntry(
  env: Record<string, string | undefined> = process.env,
): string | undefined {
  if (env.FSM_CELLB) return env.FSM_CELLB;
  try {
    createRequire(import.meta.url).resolve(PACKAGE_ENTRY);
    return PACKAGE_ENTRY;
  } catch {
    return undefined;
  }
}

/** What the host's project is made of. */
export type CellbProjectOptions = {
  /** The app's build: the host's ASSETS, as Workers static assets. */
  app: string;
  /** The host Worker's module file, relative to the project folder. */
  main: string;
};

/**
 * The project of the apps' host on CellB, as `wrangler.json`: the engine object's class with
 * SQLite storage, the Worker Loader and the app's build as static assets.
 */
export function cellbProject({ app, main }: CellbProjectOptions) {
  return {
    name: "fsm-process-apps",
    main,
    compatibility_date: "2025-09-01",
    durable_objects: { bindings: [{ name: "ENGINE", class_name: "FsmEngine" }] },
    migrations: [{ tag: "v1", new_sqlite_classes: ["FsmEngine"] }],
    worker_loaders: [{ binding: "LOADER" }],
    assets: { directory: resolve(app), binding: "ASSETS" },
  };
}

/** A project on CellB in its own process. */
export type CellbProcess = {
  readonly port: number;
  /** The process's id. */
  readonly pid: number;
  /**
   * Closes the project and loads it again from its data, in the same process (a new process
   * costs about 200 ms more): the runtime and every object start again, as in a restart.
   */
  restart(): Promise<void>;
  /** Closes the project and ends its process. */
  close(): Promise<void>;
};

const HOST = fileURLToPath(new URL("./cellb-host.mjs", import.meta.url));
/** How long an engine still running may take to finish on close (ms): workerd's dispose waits for none. */
const CLOSE_GRACE_MS = 100;
/** How long a process may take to start or to end (ms). */
const PROCESS_MS = 30_000;

/** Node's flags for CellB: AsyncLocalStorage on async context frames (the default from Node 24). */
const nodeFlags = () =>
  Number(process.versions.node.split(".")[0]) < 24 ? ["--experimental-async-context-frame"] : [];

/**
 * The host processes still running, and the folders to remove, when this process ends. Vitest ends
 * its test processes by a signal, where this hook does not run: there the run's folder holds what
 * a test process keeps (`cellbFolder`).
 */
const running = new Set<ChildProcess>();
const ownFolders = new Set<string>();
process.once("exit", () => {
  for (const child of running) child.kill("SIGKILL");
  for (const dir of ownFolders) rmSync(dir, { recursive: true, force: true });
});

/** The run's folder (cellb-prebuild.ts), when this process runs tests under its global setup. */
function runFolder(): string | undefined {
  try {
    return inject("cellbRun");
  } catch {
    return undefined; // not in a test process: the global setup, or a plain Node process
  }
}

/**
 * A new folder for what this test process keeps until it ends (a built project, the tab's
 * files): in the run's folder, which the run's global setup removes; else in the system's temp
 * folder, removed when this process exits.
 */
export async function cellbFolder(prefix: string): Promise<string> {
  const run = runFolder();
  if (run) return mkdtemp(join(run, prefix));
  const dir = await mkdtemp(join(tmpdir(), prefix));
  ownFolders.add(dir);
  return dir;
}

/** Runs the host script's `command` with `options` in a Node process of its own. */
const hostProcess = (command: "build" | "serve", options: object): ChildProcess => {
  const child = spawn(process.execPath, [...nodeFlags(), HOST, command, JSON.stringify(options)], {
    stdio: ["pipe", "pipe", "inherit"],
  });
  running.add(child);
  child.once("exit", () => running.delete(child));
  return child;
};

/** The built projects of this test process, by app and host script: each is built once. */
const builds = new Map<string, Promise<string>>();

/** `cellb build`s the host's project over `app` (the host Worker bundled as `script`) into `out`. */
async function buildInto(entry: string, app: string, script: string, out: string) {
  const project = await mkdtemp(join(tmpdir(), "fsm-app-cellb-project-"));
  try {
    await writeFile(join(project, "worker.js"), script);
    await writeFile(
      join(project, "wrangler.json"),
      JSON.stringify(cellbProject({ app, main: "worker.js" }), null, 2),
    );
    const [code] = await once(hostProcess("build", { entry, project, out }), "exit");
    if (code !== 0) throw new Error(`cellb: building the host ended with ${code}`);
  } finally {
    await removeCellbFolder(project);
  }
}

/**
 * The host's project over `app` (the host Worker bundled as `script`), `cellb build` once for the
 * test process: a built folder loads in about 60 ms, the sources in about 250 (bundled again).
 * Resolves the built folder.
 */
export function buildCellbProject(entry: string, app: string, script: string): Promise<string> {
  const key = `${resolve(app)}\0${script}`;
  let built = builds.get(key);
  if (!built) {
    built = (async () => {
      const out = await cellbFolder("fsm-app-cellb-built-");
      await buildInto(entry, app, script, out);
      return out;
    })();
    builds.set(key, built);
  }
  return built;
}

/**
 * The host's project over `app` (the host Worker bundled as `script`) in `cache`, the run's cache
 * of CellB builds (cellb-prebuild.ts): built there once, by the run's global setup or by the first
 * test process that needs it, and reused by every other. Resolves the built folder.
 */
export async function cachedCellbProject(
  cache: string,
  entry: string,
  app: string,
  script: string,
): Promise<string> {
  const key = createHash("sha256")
    .update(JSON.stringify([entry, resolve(app), script]))
    .digest("hex")
    .slice(0, 16);
  const dir = join(cache, `project-${key}`);
  if (existsSync(dir)) return dir;
  // Built beside it, then moved into place: a folder there is a whole build.
  const out = await mkdtemp(`${dir}.building-`);
  try {
    await buildInto(entry, app, script, out);
    await rename(out, dir);
  } catch (error) {
    if (!existsSync(dir)) throw error; // another process built it first: that one serves
  } finally {
    await removeCellbFolder(out);
  }
  return dir;
}

/** Starts the built project `project` on CellB, its cells in `data`, on `port` (0: any). */
export async function startCellb(options: {
  entry: string;
  project: string;
  data: string;
  port: number;
}): Promise<CellbProcess> {
  const child = hostProcess("serve", { ...options, closeGraceMs: CLOSE_GRACE_MS });
  const exited = once(child, "exit");
  // The host's lines on its standard output, in order: `{"port":N}`, then one per restart.
  const lines = createInterface({ input: child.stdout as NodeJS.ReadableStream });
  const nextLine = (what: string) =>
    new Promise<string>((done, fail) => {
      const timer = setTimeout(
        () => fail(new Error(`cellb: the host did not ${what}`)),
        PROCESS_MS,
      );
      lines.once("line", (line) => {
        clearTimeout(timer);
        done(line);
      });
      void exited.then(([code]) => {
        clearTimeout(timer);
        fail(new Error(`cellb: the host ended with ${code} before it could ${what}`));
      });
    });
  const port = (JSON.parse(await nextLine("start")) as { port: number }).port;
  // Started, the process does not keep this one alive (a spare would keep the test process
  // running after its tests): it is ended with it.
  child.unref();
  for (const pipe of [child.stdin, child.stdout]) (pipe as { unref?(): void } | null)?.unref?.();
  // One restart at a time: each waits for its own answer line, never for an earlier one's.
  let restarts: Promise<void> = Promise.resolve();
  return {
    port,
    pid: child.pid as number,
    restart() {
      restarts = restarts
        .catch(() => {})
        .then(async () => {
          const restarted = nextLine("restart");
          child.stdin?.write("restart\n");
          await restarted;
        });
      return restarts;
    },
    async close() {
      if (child.exitCode !== null) return;
      child.kill("SIGTERM");
      const timer = setTimeout(() => child.kill("SIGKILL"), PROCESS_MS);
      await exited;
      clearTimeout(timer);
    },
  };
}

/** Removes a folder a runtime made. */
export const removeCellbFolder = (dir: string) =>
  rm(dir, { recursive: true, force: true, maxRetries: 5 });

/** A project on CellB in its own process, with data of its own, removed on close. */
export type ServedCellb = CellbProcess & { readonly data: string };

/** The served project's key in the spare pool: CellB's entry and the built project. */
type ServedKey = { entry: string; project: string };

/** Starts `key`'s project on any port, its data in a new folder (removed with this process). */
async function serve(key: string): Promise<ServedCellb> {
  const { entry, project } = JSON.parse(key) as ServedKey;
  const data = await mkdtemp(join(tmpdir(), "fsm-app-cellb-"));
  ownFolders.add(data);
  const removeData = async () => {
    await removeCellbFolder(data);
    ownFolders.delete(data);
  };
  let started: CellbProcess;
  try {
    started = await startCellb({ entry, project, data, port: 0 });
  } catch (error) {
    await removeData();
    throw error;
  }
  return {
    port: started.port,
    pid: started.pid,
    data,
    restart: () => started.restart(),
    async close() {
      await started.close();
      await removeData();
    },
  };
}

const spares = sparePool(serve, (served) => served.close());
const servedKey = (entry: string, project: string) =>
  JSON.stringify({ entry, project } satisfies ServedKey);

/**
 * The built project `project` on CellB, from the spare process started for it ahead (or a new
 * one); the next spare starts meanwhile, unless `spare` is false.
 */
export const servedCellb = (
  entry: string,
  project: string,
  { spare = true }: { spare?: boolean } = {},
): Promise<ServedCellb> => spares.take(servedKey(entry, project), { next: spare });

/** Starts the spare process for `project` ahead of the first `servedCellb`, and waits for it. */
export const prepareServedCellb = (entry: string, project: string): Promise<void> =>
  spares.prepare(servedKey(entry, project));

/** The spare process waiting for the next `servedCellb`, if any (to look at it). */
export const spareCellb = (): Promise<ServedCellb> | undefined => spares.spare();
