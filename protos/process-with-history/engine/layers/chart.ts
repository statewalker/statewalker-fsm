// A live statechart of the run: lays the process out with @statewalker/fsm-charts and rewrites
// .process/chart.html on every state change, with the active stack highlighted, the visited
// states marked, and the event timeline beside it. The page reloads itself while the run lasts.

import {
  buildCharts,
  buildStatechartCss,
  buildStatechartsPanel,
  getGraphParamsProvider,
  StateChartIndex,
} from "@statewalker/fsm-charts";
import * as lodash from "lodash-es";
import type { Layer, ProcessStateConfig, RuntimeApi } from "../types.ts";

export type ChartModel = { html: string; css: string; index: StateChartIndex };

export function buildChartModel(config: ProcessStateConfig): ChartModel {
  let counter = 0;
  const newId = (prefix = "id") => `${prefix}-${++counter}`;
  const statechart = buildCharts({
    lodash,
    // fsm-charts reads key/transitions/states only; the extra fields are ignored.
    config: config as never,
    newId,
    direction: "lr",
    ...getGraphParamsProvider({ fontSize: 12 }),
  });
  const lines: string[] = [];
  buildStatechartsPanel({ statechart, newId, println: (line: string) => lines.push(line) });
  return {
    html: lines.join("\n"),
    css: buildStatechartCss({ prefix: "#chart" }),
    index: new StateChartIndex({ statechart }),
  };
}

/** A standalone page of the chart; `active` is the stack, `visited` every stack seen. */
export function chartPage(
  model: ChartModel,
  opts: { title: string; active: string[]; visited: string[][]; timeline: string[]; live: boolean },
): string {
  const ids = (stack: string[]) => model.index.getStatesIds(...stack);
  const activeIds = ids(opts.active);
  const visitedIds = [...new Set(opts.visited.flatMap(ids))].filter(
    (id) => !activeIds.includes(id),
  );
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>${esc(opts.title)}</title>
${opts.live ? '<meta http-equiv="refresh" content="2">' : ""}
<style>
body{font-family:system-ui,sans-serif;margin:16px;display:grid;grid-template-columns:minmax(0,1fr) 380px;gap:16px}
#timeline{font:12px/1.5 ui-monospace,monospace;white-space:pre-wrap;max-height:90vh;overflow:auto;background:#f6f6f6;padding:8px}
#chart .state--visited rect,#chart .state--visited ellipse{fill:#e6f2e6}
</style>
<style>${model.css}</style></head>
<body><div><h2>${esc(opts.title)}</h2><p>Active: <b>${esc(opts.active.join(" › ") || "—")}</b></p><div id="chart">${model.html}</div></div>
<div><h3>Timeline</h3><div id="timeline">${esc(opts.timeline.join("\n"))}</div></div>
<script>
const mark=(id,m)=>document.querySelectorAll('#chart [data-state-id="'+id+'"]').forEach(e=>{
  if(e.tagName.toLowerCase()==="details"){e.classList.add("state-details--"+m);if(m==="active")e.setAttribute("open","open");
    e.querySelector(".state-details__label")?.classList.add("state-details__label--"+m);}
  else e.classList.add("state--"+m);});
${JSON.stringify(visitedIds)}.forEach(id=>mark(id,"visited"));
${JSON.stringify(activeIds)}.forEach(id=>mark(id,"active"));
</script></body></html>
`;
}

function esc(s: string): string {
  return s.replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string,
  );
}

export class ChartLayer implements Layer {
  readonly name = "chart";

  private readonly path: string;
  constructor(path = ".process/chart.html") {
    this.path = path;
  }
  setup(rt: RuntimeApi): void {
    const model = buildChartModel(rt.process.config);
    let active: string[] = [];
    const visited: string[][] = [];
    const timeline: string[] = [];
    const write = (live: boolean) =>
      rt.workspace.writeText(
        this.path,
        chartPage(model, { title: rt.process.config.key, active, visited, timeline, live }),
      );
    rt.on("state:enter", ({ stack }) => {
      active = stack;
      visited.push(stack);
      write(true);
    });
    rt.on("transition", ({ key, event, reason }) => {
      timeline.push(
        `${new Date().toISOString().slice(11, 19)} ${key} ⇒ ${event}${reason ? ` — ${reason}` : ""}`,
      );
      write(true);
    });
    rt.on("process:end", ({ status }) => {
      timeline.push(`■ ${status}`);
      active = [];
      write(false);
    });
  }
}
