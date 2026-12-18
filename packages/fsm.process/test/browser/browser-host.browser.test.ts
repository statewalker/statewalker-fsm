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

/** A tab: a Worker hosting the engine over the test's folder; resolves what its start resumed. */
async function tab(): Promise<{ worker: Worker; resumed: Resumed }> {
  const script = new Blob([inject("workerScripts").host], { type: "text/javascript" });
  const worker = new Worker(URL.createObjectURL(script), { type: "module" });
  workers.add(worker);
  const resumed = await ask<Resumed>(worker, { library: inject("expenseBundles"), dir }, "resumed");
  return { worker, resumed };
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
  const { worker } = await tab();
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

it("skips a run another tab advances, and resumes it once that tab is gone", async () => {
  const first = await tab();
  const run = await ask<string>(first.worker, { start: true }, "run");
  const lock = webLocksRunLock();
  expect(await lock.acquire(run), "the first tab holds the run's Web Lock").toBeUndefined();

  // A second tab of the same origin lists the run but leaves it to the first.
  const second = await tab();
  expect(second.resumed).toEqual({ opened: [], locked: [run] });

  // The first tab is closed: its Worker and its Web Locks are gone.
  first.worker.terminate();
  await until(async () => {
    const lease = await lock.acquire(run);
    await lease?.release();
    return lease !== undefined;
  }, "the first tab's lock to go");

  // The next tab's start resumes the run, and advances it: it holds the run's Web Lock.
  const third = await tab();
  expect(third.resumed).toEqual({ opened: [run], locked: [] });
  expect(await lock.acquire(run), "the third tab holds the run's Web Lock").toBeUndefined();
  expect(await ask<string>(third.worker, { cancel: run }, "cancelled")).toBe("cancelled");
});
