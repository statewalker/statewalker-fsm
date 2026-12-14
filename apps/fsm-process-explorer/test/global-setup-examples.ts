// The app with fsm-process.core's example processes, built once for the run (built-app.ts).
import { buildAppOnce } from "./built-app.ts";
import { EXAMPLES_LIBRARY } from "./examples-library.ts";

export default buildAppOnce(EXAMPLES_LIBRARY);
