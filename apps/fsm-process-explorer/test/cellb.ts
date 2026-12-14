// The `cellb` runtime (statewalker/statewalker-root#777): the apps' workerd host (workerd/host.ts)
// run unchanged on CellB, a Durable Objects runtime whose reference is workerd. CellB is not a
// dependency of this repository: the runtime is there only when CellB is, named by `FSM_CELLB`
// (the module of its Node entry, a path or a URL: cellb.dev's CI points it at its build) or
// installed as `@statewalker/cellb`. Each engine runs in a Node process of its own
// (cellb-host.mjs), as Miniflare runs workerd: out of Vitest's module runner, which would transform
// the project's bundle again on every start, and with CellB's process globals its own.
//
// The one place the project CellB runs is shaped: `cellbProject`.

import { type ChildProcess, spawn } from "node:child_process";
import { once } from "node:events";
import { rmSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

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

/** Runs the host script's `command` with `options` in a Node process of its own. */
const hostProcess = (command: "build" | "serve", options: object): ChildProcess =>
  spawn(process.execPath, [...nodeFlags(), HOST, command, JSON.stringify(options)], {
    stdio: ["pipe", "pipe", "inherit"],
  });

/** The built projects of this test process, by app and host script: each is built once. */
const builds = new Map<string, Promise<string>>();
const builtFolders: string[] = [];
process.once("exit", () => {
  for (const dir of builtFolders) rmSync(dir, { recursive: true, force: true });
});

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
      const project = await mkdtemp(join(tmpdir(), "fsm-app-cellb-project-"));
      const out = await mkdtemp(join(tmpdir(), "fsm-app-cellb-built-"));
      builtFolders.push(out);
      try {
        await writeFile(join(project, "worker.js"), script);
        await writeFile(
          join(project, "wrangler.json"),
          JSON.stringify(cellbProject({ app, main: "worker.js" }), null, 2),
        );
        const [code] = await once(hostProcess("build", { entry, project, out }), "exit");
        if (code !== 0) throw new Error(`cellb: building the host ended with ${code}`);
        return out;
      } finally {
        await removeCellbFolder(project);
      }
    })();
    builds.set(key, built);
  }
  return built;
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
  // One restart at a time: each waits for its own answer line, never for an earlier one's.
  let restarts: Promise<void> = Promise.resolve();
  return {
    port,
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
