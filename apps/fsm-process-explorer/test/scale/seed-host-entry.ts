// The seeding host's entry (seed-host.ts): a module of its own, without the scale harness's
// dependencies, so that the run's global setup bundles it too (cellb-prebuild.ts).
import { fileURLToPath } from "node:url";

/** The seeding host Worker (exporting `FsmEngine`), in place of workerd/host.ts. */
export const SEED_HOST = fileURLToPath(new URL("./seed-host.ts", import.meta.url));
/** The seeding host of one object per run (statewalker-root#770), in place of workerd/runs-host.ts. */
export const SEED_RUNS_HOST = fileURLToPath(new URL("./seed-runs-host.ts", import.meta.url));
