// The chart drawer for the page: fsm-viewer, bundled for the browser by build.mjs.
import * as lodash from "lodash-es";
import { newProcessCharts } from "../../../../../fsm-viewer/src/index.ts";

type Config = Parameters<typeof newProcessCharts>[0]["config"];
Object.assign(globalThis, {
  drawChart: (config: Config, onState: (key: string) => void) =>
    newProcessCharts({
      config,
      direction: "tb",
      lodash,
      onStateClick: (stack) => onState(String(stack.at(-1)?.key ?? "")),
    }),
});
