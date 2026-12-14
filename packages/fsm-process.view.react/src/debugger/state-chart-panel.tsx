// The State chart with tokens: the chart of the picked instance's process (the root's without a
// pick; the definition's without a run), drawn by fsm-viewer with the picked instance's active
// path selected, and a token for each instance of that process at each state it stands in.
// Clicking a state picks it.
import {
  DEBUGGER_ACTIONS,
  type DebuggerInstance,
  ROOT_INSTANCE,
} from "@statewalker/fsm-process.core";
import type { FsmStateChartsConfig } from "@statewalker/fsm-viewer";
import { StateChart } from "../state-chart.tsx";
import type { ComponentProps } from "../view-renderer/index.ts";
import { act, listOf, PanelShell, usePanelModel } from "./common.tsx";

const A = DEBUGGER_ACTIONS.chart;

export function StateChartPanel(p: ComponentProps) {
  const { context, instances, charts } = usePanelModel(p, "chart");
  const all = listOf<DebuggerInstance>(instances);
  const byHash = (charts ?? {}) as Record<string, FsmStateChartsConfig>;
  const pickedId = context.picked?.instance ?? ROOT_INSTANCE;
  const picked = all.find((i) => i.instance === pickedId) ?? all[0];
  const hash = picked?.hash ?? Object.keys(byHash)[0];
  const chart = hash ? byHash[hash] : undefined;
  if (!chart) {
    return (
      <PanelShell panel="chart" context={context}>
        <p className="fsm-empty">No chart.</p>
      </PanelShell>
    );
  }
  const process = picked?.process ?? context.process ?? "";
  /** The tokens: each live instance of this process, at its innermost active state. */
  const tokens = all.filter((i) => i.hash === hash && i.path.length);
  const byState = new Map<string, string[]>();
  for (const t of tokens) {
    const state = t.path[t.path.length - 1];
    byState.set(state, [...(byState.get(state) ?? []), t.instance]);
  }
  const instance = picked?.instance;
  return (
    <PanelShell panel="chart" context={context}>
      <figure className="fsm-chart" data-process={process} data-instance={instance ?? ""}>
        <figcaption>
          {process}
          {instance ? ` (${instance})` : " (definition)"}
        </figcaption>
        <StateChart
          chart={chart}
          path={picked?.path ?? []}
          onStateClick={
            instance
              ? (stack) => void act(p, A.pick, { instance, state: stack[stack.length - 1] })
              : undefined
          }
        />
        {byState.size ? (
          <ul className="fsm-tokens" aria-label="Tokens">
            {[...byState].map(([state, ids]) => (
              <li key={state} data-state={state}>
                <span className="fsm-token-state">{state}</span>:{" "}
                {ids.map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={id === instance ? "fsm-token fsm-picked" : "fsm-token"}
                    onClick={() => void act(p, A.pick, { instance: id, state })}
                  >
                    ● {id}
                  </button>
                ))}
              </li>
            ))}
          </ul>
        ) : null}
      </figure>
    </PanelShell>
  );
}
