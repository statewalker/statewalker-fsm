// The app with fsm-process.core's example processes, built once for the run (built-app.ts).

import { EXAMPLES_LIBRARY } from "@statewalker/fsm-process-explorer/test/examples-library.ts";
import { buildAppOnce } from "./built-app.ts";

export default buildAppOnce(EXAMPLES_LIBRARY);
