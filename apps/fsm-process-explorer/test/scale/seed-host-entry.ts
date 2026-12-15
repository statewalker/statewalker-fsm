// The seeding host's entry (seed-host.ts): a module of its own, without the scale harness's
// dependencies, so that the run's global setup bundles it too (cellb-prebuild.ts).
import { fileURLToPath } from "node:url";

/** The seeding host Worker (exporting `FsmEngine`), in place of workerd/host.ts. */
export const SEED_HOST = fileURLToPath(new URL("./seed-host.ts", import.meta.url));
