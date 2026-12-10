// Where a run lives in the run store. Each run is a folder, its run repository:
//
//   /runs/<run>/                       the run repository (git, `.git` inside)
//     run.json                         the run: layout version, process, owner, status, …
//     instances/<instance>/            one per instance (`root` for the root instance)
//       log/<first stamp>.jsonl        log chunks
//       snapshot.json                  the instance at the run's last commit
//       data/                          its own files
//     shared/                          the run's shared data
//   /index/runs/<run>.json             the run index: one small file per run
//
// Core places instance files here; history writes everything else.

/**
 * Instance paths: `root`, then a child's is its parent's, a dot, and its number among the
 * parent's children (`root.2`, `root.2.1`). Ordered as they were spawned (`root.2` before
 * `root.10`).
 */
export function compareInstances(a: string, b: string): number {
  const x = a.split(".");
  const y = b.split(".");
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    if (x[i] === y[i]) continue;
    const [m, n] = [Number(x[i]), Number(y[i])];
    if (Number.isNaN(m) || Number.isNaN(n)) return x[i] < y[i] ? -1 : 1;
    return m - n;
  }
  return x.length - y.length;
}

/** The run repository's folder. */
export const runFolder = (run: string) => `/runs/${run}`;

/** An instance's folder, relative to its run folder. */
export const instancePath = (instance: string) => `instances/${instance}`;

/** An instance's own files. */
export const dataFolder = (run: string, instance: string) =>
  `${runFolder(run)}/${instancePath(instance)}/data`;

/** A file of an instance's own data, relative to its run folder. */
export const dataPath = (instance: string, path: string) =>
  `${instancePath(instance)}/data/${path}`;

/** A file of the run's shared data, relative to its run folder. */
export const sharedPath = (path: string) => `shared/${path}`;

/** The run's shared data. */
export const sharedFolder = (run: string) => `${runFolder(run)}/shared`;

/** The folder of the run index. */
export const RUN_INDEX = "/index/runs";

/** A run id: letters, digits, `_`, `-`, and dots between them (never `..`, never a `/`). */
export const isRunId = (run: string): boolean =>
  typeof run === "string" && /^[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)*$/.test(run) && run.length <= 128;

/** An instance path: `root`, then `.<n>` per level (`root.2.1`). */
export const isInstancePath = (instance: string): boolean =>
  typeof instance === "string" && /^root(\.[1-9][0-9]*)*$/.test(instance);
