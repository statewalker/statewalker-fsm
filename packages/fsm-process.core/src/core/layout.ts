// Where a run lives in the run store. Each run is a folder, its run repository:
//
//   /runs/<run>/                       the run repository (git, `.git` inside)
//     run.json                         the run: layout version, process, owner, status, …
//     instances/<instance>/            one per instance (`root` for the root instance)
//       log/<first stamp>.jsonl        log chunks
//       snapshot.json                  the instance at the run's last commit
//       data/                          its own files
//   /index/runs/<run>.json             the run index: one small file per run
//
// Core places instance files here; history writes everything else.

/** The run repository's folder. */
export const runFolder = (run: string) => `/runs/${run}`;

/** An instance's folder, relative to its run folder. */
export const instancePath = (instance: string) => `instances/${instance}`;

/** An instance's own files. */
export const dataFolder = (run: string, instance: string) =>
  `${runFolder(run)}/${instancePath(instance)}/data`;

/** The folder of the run index. */
export const RUN_INDEX = "/index/runs";
