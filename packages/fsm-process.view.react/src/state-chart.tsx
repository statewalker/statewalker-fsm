// A process chart drawn by @statewalker/fsm-viewer, its active path highlighted.
import { type FsmStateChartsConfig, newProcessCharts } from "@statewalker/fsm-viewer";
import * as lodash from "lodash-es";
import { useEffect, useRef } from "react";

export type StateChartProps = {
  /** A process chart (`process.fsm.json`): `{ key, transitions, states }`. */
  chart: FsmStateChartsConfig;
  /** The active path, from the chart's own key down (as an instance's `path`). */
  path?: string[];
  direction?: "tb" | "bt" | "lr" | "rl";
  /** A click on a state: the stack of keys from the root. */
  onStateClick?(stack: string[]): void;
};

/** Transitions as `[from, event, to]` triples: fsm-viewer reads only those. */
function viewerConfig(chart: FsmStateChartsConfig): FsmStateChartsConfig {
  return {
    key: chart.key,
    transitions: (chart.transitions ?? []).filter(
      (t): t is [string, string, string] => Array.isArray(t) && t.length === 3,
    ),
    states: (chart.states ?? []).map(viewerConfig),
  };
}

export function StateChart({ chart, path, direction = "lr", onStateClick }: StateChartProps) {
  const host = useRef<HTMLDivElement>(null);
  const drawn = useRef<ReturnType<typeof newProcessCharts>>(undefined);
  const config = JSON.stringify(chart);
  useEffect(() => {
    const element = newProcessCharts({
      config: viewerConfig(chart),
      direction,
      lodash,
      onStateClick: onStateClick
        ? (stack) => onStateClick(stack.map((node) => String(node.key ?? node.id)))
        : undefined,
    });
    host.current?.append(element);
    drawn.current = element;
    return () => {
      element.dispose();
      element.remove();
      drawn.current = undefined;
    };
  }, [config, direction]);
  const active = JSON.stringify(path ?? []);
  useEffect(() => {
    if (!path?.length || !drawn.current) return;
    return drawn.current.selectState(path);
  }, [active, config]);
  // fsm-charts draws light states with dark labels: the chart keeps a light card in both themes.
  return (
    <div
      className="max-w-full overflow-auto rounded-lg border bg-white p-2 text-neutral-900 [color-scheme:light]"
      data-path={(path ?? []).join("/")}
      ref={host}
    />
  );
}
