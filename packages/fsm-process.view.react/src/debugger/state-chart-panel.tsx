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
import { Button } from "@statewalker/ui.view.shadcn";
import { StateChart } from "../state-chart.tsx";
import type { ComponentProps } from "../view-renderer/index.ts";
import { act, listOf, PanelEmpty, PanelShell, usePanelModel } from "./common.tsx";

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
        <PanelEmpty>No chart.</PanelEmpty>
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
      <figure
        className="flex min-w-0 flex-col gap-2"
        data-process={process}
        data-instance={instance ?? ""}
      >
        <figcaption className="font-medium">
          {process}{" "}
          <span className="font-mono text-xs font-normal text-muted-foreground">
            {instance ? `(${instance})` : "(definition)"}
          </span>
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
          <ul className="flex flex-col gap-1" aria-label="Tokens">
            {[...byState].map(([state, ids]) => (
              <li key={state} data-state={state} className="flex flex-wrap items-center gap-1">
                <span className="font-medium">{state}:</span>
                {ids.map((id) => (
                  <Button
                    key={id}
                    type="button"
                    size="xs"
                    variant={id === instance ? "secondary" : "ghost"}
                    aria-pressed={id === instance}
                    onClick={() => void act(p, A.pick, { instance: id, state })}
                  >
                    ● {id}
                  </Button>
                ))}
              </li>
            ))}
          </ul>
        ) : null}
      </figure>
    </PanelShell>
  );
}
