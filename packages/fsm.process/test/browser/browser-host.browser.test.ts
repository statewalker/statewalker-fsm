// The browser engine host on the real OPFS and Web Locks (test/adapters/browser-host.test.ts has it
// on Node, over stand-ins): each Worker is a tab's host over one folder of the origin's OPFS.
// Moved here from the explorer app's end-to-end tests when the apps moved to statewalker-platform
// (statewalker/statewalker-fsm#470).
import { afterEach, beforeEach, expect, inject, it } from "vitest";
import { webLocksRunLock } from "../../src/index.ts";

type Reply = Record<string, unknown>;

/** The test's Workers (its tabs), terminated after it. */
const workers = new Set<Worker>();
let dir: string;
let tests = 0;

beforeEach(async () => {
  dir = `browser-host-${Date.now().toString(36)}-${++tests}`;
});
afterEach(async () => {
  for (const worker of workers) worker.terminate();
  workers.clear();
  const root = await navigator.storage.getDirectory();
  await root.removeEntry(dir, { recursive: true }).catch(() => {});
});

/** Sends `message` to `worker` and resolves its reply carrying `key`. */
function ask<T>(worker: Worker, message: Reply, key: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const onError = (e: ErrorEvent) => reject(new Error(e.message));
    worker.addEventListener("error", onError, { once: true });
    worker.addEventListener("message", function on(m: MessageEvent<Reply>) {
      if (m.data.error !== undefined) reject(new Error(String(m.data.error)));
      else if (!(key in m.data)) return;
      else resolve(m.data[key] as T);
      worker.removeEventListener("message", on);
      worker.removeEventListener("error", onError);
    });
    worker.postMessage(message);
  });
}

type Resumed = { opened: string[]; locked: string[] };

/**
 * A tab's Worker, its script still loading: a test starts all its tabs' Workers first, so they
 * parse the engine's bundle at once, not one after another (about 0.1 s each on a loaded machine,
 * statewalker-fsm#481). It does nothing until it is opened.
 */
function spawn(): Worker {
  const script = new Blob([inject("workerScripts").host], { type: "text/javascript" });
  const worker = new Worker(URL.createObjectURL(script), { type: "module" });
  workers.add(worker);
  return worker;
}

/** Opens a tab: its Worker hosts the engine over the test's folder; resolves what it resumed. */
function open(worker: Worker): Promise<Resumed> {
  return ask<Resumed>(worker, { library: inject("expenseBundles"), dir }, "resumed");
}

async function until(check: () => Promise<boolean>, what: string) {
  for (let i = 0; i < 500; i++) {
    if (await check()) return;
    await new Promise((r) => setTimeout(r, 10));
  }
  throw new Error(`timed out waiting for ${what}`);
}

/** The folder of `run`'s repository in the test's folder, once it has one. */
async function runFolder(run: string) {
  const root = await (await navigator.storage.getDirectory()).getDirectoryHandle(dir);
  const runs = await root.getDirectoryHandle("runs");
  return runs.getDirectoryHandle(run);
}

/** The names in `run`'s `.git` folder on OPFS. */
async function gitEntries(run: string): Promise<string[]> {
  const git = await (await runFolder(run)).getDirectoryHandle(".git");
  const names: string[] = [];
  for await (const name of git.keys()) names.push(name);
  return names.sort();
}

it("keeps no git reflog in its run repositories on OPFS", async () => {
  const worker = spawn();
  await open(worker);
  const run = await ask<string>(worker, { start: true }, "run");
  expect(await ask<string>(worker, { cancel: run }, "cancelled")).toBe("cancelled");
  let names: string[] = [];
  await until(async () => {
    names = await gitEntries(run).catch(() => []);
    return names.includes("HEAD");
  }, "the run's repository");
  // Git's reflog would be .git/logs: OPFS has no append, so each ref update would rewrite it.
  expect(names).not.toContain("logs");
});

// Tests of two tabs each: one test of three tabs, each loading the engine in turn, took 5.7 to
// 10 s on a loaded machine (statewalker-fsm#481).
it("skips a run another tab advances", async () => {
  const [first, second] = [spawn(), spawn()];
  await open(first);
  const run = await ask<string>(first, { start: true }, "run");
  expect(await webLocksRunLock().acquire(run), "the first tab holds the run's Web Lock").toBe(
    undefined,
  );

  // A second tab of the same origin lists the run but leaves it to the first.
  expect(await open(second)).toEqual({ opened: [], locked: [run] });
});

/** A run `first` starts, then `first` closed: resolves the run once its Web Lock is free. */
async function startThenClose(first: Worker): Promise<string> {
  await open(first);
  const run = await ask<string>(first, { start: true }, "run");
  // The first tab is closed: its Worker and its Web Locks are gone.
  first.terminate();
  const lock = webLocksRunLock();
  await until(async () => {
    const lease = await lock.acquire(run);
    await lease?.release();
    return lease !== undefined;
  }, "the first tab's lock to go");
  return run;
}

it("resumes a run once the tab advancing it is gone", async () => {
  const [first, next] = [spawn(), spawn()];
  const run = await startThenClose(first);

  // The next tab's start resumes the run: it holds the run's Web Lock.
  expect(await open(next)).toEqual({ opened: [run], locked: [] });
  expect(await webLocksRunLock().acquire(run), "the next tab holds the run's Web Lock").toBe(
    undefined,
  );
});

it("advances a run it resumed: the run is live in its engine", async () => {
  const [first, next] = [spawn(), spawn()];
  const run = await startThenClose(first);
  await open(next);
  expect(await ask<string>(next, { cancel: run }, "cancelled")).toBe("cancelled");
});
