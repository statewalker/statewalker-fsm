// OPFS helpers of the browser tests.
import { progressTimeout } from "../progress-timeout.ts";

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

/** Runs a suite in a module Worker: its tests' results, by name. */
export async function inWorker(
  suite: string,
  dir: string,
  options: {
    steps?: number;
    details?: Map<string, unknown>;
    /** Fails the run when no test of it ends for this long (test/progress-timeout.ts). */
    progressMs?: number;
  } = {},
): Promise<Map<string, string | undefined>> {
  const worker = new Worker(new URL("./worker-tests.ts", import.meta.url), { type: "module" });
  const results = new Map<string, string | undefined>();
  let progress: ReturnType<typeof progressTimeout> | undefined;
  try {
    await new Promise<void>((resolve, reject) => {
      if (options.progressMs) progress = progressTimeout(options.progressMs, reject);
      worker.onerror = (e) => reject(new Error(e.message));
      worker.onmessage = (m) => {
        if (m.data.done) return resolve();
        progress?.progress(m.data.name);
        results.set(m.data.name, m.data.error);
        if (m.data.detail !== undefined) options.details?.set(m.data.name, m.data.detail);
      };
      worker.postMessage({ suite, dir, ...(options.steps ? { steps: options.steps } : {}) });
    });
  } finally {
    progress?.stop();
    worker.terminate();
  }
  return results;
}
