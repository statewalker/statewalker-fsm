// OPFS helpers of the browser tests.
/** A new, empty directory at `path` (slash-separated) under the OPFS root. */
export async function freshDir(path: string): Promise<FileSystemDirectoryHandle> {
  const names = path
    .split("/")
    .filter(Boolean)
    .map((n) => n.replace(/[^\w.-]+/g, "_"));
  let dir = await navigator.storage.getDirectory();
  const last = names.pop() as string;
  for (const name of names) dir = await dir.getDirectoryHandle(name, { create: true });
  await dir.removeEntry(last, { recursive: true }).catch(() => {});
  return dir.getDirectoryHandle(last, { create: true });
}

/** What a suite in the test Worker reports: each test's error (none when it passed), by name. */
export type WorkerResults = Map<string, string | undefined>;

type RunOptions = {
  steps?: number;
  details?: Map<string, unknown>;
  /** Only the tests of these names (all when absent). */
  only?: string[];
};

/**
 * A module Worker running suites (worker-tests.ts), one request at a time: a file opens it once
 * and runs each test in it, so a test does not pay for starting a Worker and esbuild-wasm.
 */
export function openWorker() {
  const worker = new Worker(new URL("./worker-tests.ts", import.meta.url), { type: "module" });
  return {
    run(suite: string, dir: string, options: RunOptions = {}): Promise<WorkerResults> {
      const results: WorkerResults = new Map();
      return new Promise<WorkerResults>((resolve, reject) => {
        worker.onerror = (e) => reject(new Error(e.message));
        worker.onmessage = (m) => {
          if (m.data.done) return resolve(results);
          results.set(m.data.name, m.data.error);
          if (m.data.detail !== undefined) options.details?.set(m.data.name, m.data.detail);
        };
        worker.postMessage({
          suite,
          dir,
          ...(options.steps ? { steps: options.steps } : {}),
          ...(options.only ? { only: options.only } : {}),
        });
      });
    },
    terminate: () => worker.terminate(),
  };
}

/** Runs a suite in a module Worker of its own: its tests' results, by name. */
export async function inWorker(
  suite: string,
  dir: string,
  options: RunOptions = {},
): Promise<WorkerResults> {
  const worker = openWorker();
  try {
    return await worker.run(suite, dir, options);
  } finally {
    worker.terminate();
  }
}
