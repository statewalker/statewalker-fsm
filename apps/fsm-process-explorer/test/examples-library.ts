// The example processes' library folder of fsm.process (statewalker-root#769): a module of
// its own, which the apps' globalSetup reads without loading the engine.
import { fileURLToPath } from "node:url";

/** The example processes' library folder. */
export const EXAMPLES_LIBRARY = fileURLToPath(
  new URL("../../../packages/fsm.process/examples/processes", import.meta.url),
);
