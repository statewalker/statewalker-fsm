// A running machine on a page: its statechart (fsm-viewer, following the process), one button
// per event the current state accepts, and the engine's enter/exit trace. Pages' cells call
// `liveMachine(config)` and display what it returns.
import {
  FsmProcessSync,
  type FsmStateConfig,
  getStateTransitions,
  setProcessTracer,
} from "@statewalker/fsm";
import { renderStateCharts } from "@statewalker/fsm-viewer";
import * as lodash from "lodash-es";

export interface LiveMachineOptions {
  /** Chart direction, "lr" by default (it reads best on a narrow column). */
  direction?: "lr" | "rl" | "tb" | "bt";
  /** Resolves when the cell re-runs: the process stops and the chart lets go of it. */
  invalidation?: Promise<void>;
  /** The machine's name in the controls' accessible labels (default: the root key). */
  label?: string;
}

export interface LiveMachine {
  element: HTMLElement;
  process: FsmProcessSync;
  /** Dispatches an event if the current state accepts it; returns whether it did. */
  send(event: string): boolean;
}

export function liveMachine(config: FsmStateConfig, options: LiveMachineOptions = {}): LiveMachine {
  const { direction = "lr", invalidation, label = config.key } = options;
  const process = new FsmProcessSync(config);

  const element = document.createElement("div");
  element.className = "fsm-live";

  const chart = document.createElement("div");
  chart.className = "fsm-demo";
  chart.setAttribute("role", "group");
  chart.setAttribute("aria-label", `Statechart of ${label}, the active states highlighted`);

  const events = document.createElement("div");
  events.className = "fsm-events";
  events.setAttribute("role", "group");
  events.setAttribute("aria-label", `Events for ${label}`);

  const status = document.createElement("p");
  status.setAttribute("aria-live", "polite");

  const log = document.createElement("pre");
  log.className = "fsm-log";
  log.tabIndex = 0;
  log.setAttribute("aria-label", `Trace of ${label}`);

  let line = 1;
  setProcessTracer(process, (...args: unknown[]) => {
    log.append(`${String(line++).padStart(3, " ")} ${args.join("")}\n`);
    log.scrollTop = log.scrollHeight;
  });

  const charts = renderStateCharts({ process, lodash, direction, invalidation });
  // fsm-charts scopes its colors to the chart's id and labels states in gray, under the 4.5:1
  // contrast the site keeps; the chart sits on a white card (fsm.css) in both color schemes.
  charts.style.setProperty("--state-label-color", "#374151");
  charts.style.setProperty("--transition-label-color", "#4b5563");
  chart.append(charts);

  const send = (event: string) => {
    const enabled = getStateTransitions(process.state).some(([, e]) => e === event || e === "*");
    if (!enabled) return false;
    process.dispatch(event);
    update();
    return true;
  };

  function update() {
    const stack: string[] = [];
    for (let s = process.state; s; s = s.parent) stack.unshift(s.key);
    status.replaceChildren(
      stack.length ? "Active: " : "The machine has finished.",
      ...(stack.length
        ? [
            Object.assign(document.createElement("span"), {
              className: "fsm-state",
              textContent: stack.join(" › "),
            }),
          ]
        : []),
    );
    const names = [
      ...new Set(
        getStateTransitions(process.state)
          .map(([, e]) => e)
          .filter((e) => e !== "" && e !== "*"),
      ),
    ];
    events.replaceChildren(
      ...names.map((name) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = name;
        button.addEventListener("click", () => send(name));
        return button;
      }),
    );
  }

  process.dispatch("");
  update();
  invalidation?.then(() => process.shutdown());

  element.append(chart, status, events, log);
  return { element, process, send };
}
