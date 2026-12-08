// A running machine on a page: its statechart (fsm-viewer, following the process), one button
// per event the current state accepts, and the engine's enter/exit trace. Pages' cells call
// `liveMachine(config)` and display what it returns.
import {
  FsmProcessSync,
  type FsmStateConfig,
  getStateTransitions,
  setProcessTracer,
} from "@statewalker/fsm";
import { prepareStateDescriptions, renderStateCharts } from "@statewalker/fsm-viewer";
import * as lodash from "lodash-es";

export interface LiveMachineOptions {
  /** Chart direction, "lr" by default (it reads best on a narrow column). */
  direction?: "lr" | "rl" | "tb" | "bt";
  /** Resolves when the cell re-runs: the process stops and the chart lets go of it. */
  invalidation?: Promise<void>;
  /** The machine's name in the controls' accessible labels (default: the root key). */
  label?: string;
  /**
   * Called with the process before its first event, to attach `onStateCreate` handlers of the
   * page's own (a light bulb's lamp, a timer); `send` dispatches as the buttons do.
   */
  setup?: (process: FsmProcessSync, send: (event: string) => boolean) => void;
  /**
   * State descriptions: an element whose headings read `[StateKey] Title` (a root heading for
   * the machine's key, one heading below it per state). The description of the deepest active
   * state that has one is shown under the chart.
   */
  descriptions?: HTMLElement;
  /**
   * Events the page raises itself (a state's own internal event, such as the wizard's `saved`):
   * no button is offered for them.
   */
  hidden?: string[];
  /** Shown in the row of event buttons, before them: what the machine drives (a lamp). */
  aside?: HTMLElement;
}

export interface LiveMachine {
  element: HTMLElement;
  process: FsmProcessSync;
  /** Dispatches an event if the current state accepts it; returns whether it did. */
  send(event: string): boolean;
}

export function liveMachine(config: FsmStateConfig, options: LiveMachineOptions = {}): LiveMachine {
  const {
    direction = "lr",
    invalidation,
    label = config.key,
    setup,
    descriptions,
    hidden = [],
    aside,
  } = options;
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
    // The first enter carries the empty start event: `event=""` reads as a fault, so drop it.
    const text = args
      .join("")
      .replace(/ <!-- event="" -->$/, "")
      .replace(/ event=""(?=>)/, "");
    log.append(`${String(line++).padStart(3, " ")} ${text}\n`);
    log.scrollTop = log.scrollHeight;
  });

  const charts = renderStateCharts({ process, lodash, direction, invalidation });
  // fsm-charts scopes its colors to the chart's id and labels states in gray, under the 4.5:1
  // contrast the site keeps; the chart sits on a white card (fsm.css) in both color schemes.
  charts.style.setProperty("--state-label-color", "#374151");
  charts.style.setProperty("--transition-label-color", "#4b5563");
  chart.append(charts);

  const describe = descriptions
    ? prepareStateDescriptions({ element: descriptions, rootStateKey: config.key })
    : undefined;
  const description = document.createElement("div");
  description.className = "fsm-description";
  description.setAttribute("aria-live", "polite");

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
    if (describe) {
      let view: Node | undefined;
      for (let s = process.state; s && !view; s = s.parent) {
        const keys: string[] = [];
        for (let p: typeof s | undefined = s; p; p = p.parent) keys.unshift(p.key);
        view = describe(keys);
      }
      description.replaceChildren(...(view ? [view] : []));
    }
    const names = [
      ...new Set(
        getStateTransitions(process.state)
          .map(([, e]) => e)
          .filter((e) => e !== "" && e !== "*" && !hidden.includes(e)),
      ),
    ];
    events.replaceChildren(
      ...(aside ? [aside] : []),
      ...names.map((name) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = name;
        button.addEventListener("click", () => send(name));
        return button;
      }),
    );
  }

  setup?.(process, send);
  process.dispatch("");
  update();
  invalidation?.then(() => process.shutdown());

  element.append(chart, status, ...(describe ? [description] : []), events, log);
  return { element, process, send };
}
