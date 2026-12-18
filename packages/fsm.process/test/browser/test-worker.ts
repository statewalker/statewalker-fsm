// The page's side of the test Worker (worker-tests.ts): its script is bundled once for the run
// (global-setup.ts) and started from a Blob URL. Started from the dev server, the Worker loaded the
// engine's ~250 modules one request at a time, about 0.7 s on an idle machine and 1.5 to 2.7 s on
// a loaded one, in the setup of each file that opens it: over the 3 s limit with esbuild-wasm's
// start on top (statewalker-fsm#468, as #444 and #445 for the engine's Worker).
import wasmURL from "esbuild-wasm/esbuild.wasm?url";
import { inject } from "vitest";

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
  const script = new Blob([inject("workerScripts").tests], { type: "text/javascript" });
  const worker = new Worker(URL.createObjectURL(script), { type: "module" });
  // A Blob URL Worker resolves no relative URL: esbuild-wasm's binary by its absolute one.
  const wasm = new URL(wasmURL, location.href).href;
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
          wasmURL: wasm,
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
