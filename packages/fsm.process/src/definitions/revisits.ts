// Which states of a chart one instance can enter more than once (A4, statewalker-fsm#420): read
// from the chart's transitions alone. A state is visited again when it lies on a cycle of its
// parent's transitions (a send-back, a retry, a self-loop, a wildcard source `*` that targets it),
// or when its parent is. Not seen: a person moving the run back (a move is not in the chart), and
// a continuation, which starts a new run. The engine's `cancel` is delivered once per instance, so
// its transitions make no cycle.
import { ENGINE_EVENTS } from "./engine-events.ts";
import type { ProcessState } from "./types.ts";

/** The paths (`Root/Parent/State`, as `indexStates` gives them) of the states visited again. */
export function revisitedStates(chart: ProcessState): Set<string> {
  const out = new Set<string>();
  const walk = (state: ProcessState, path: string[], revisited: boolean) => {
    const children = (state.states ?? []).filter(
      (c): c is ProcessState => typeof c === "object" && c !== null && typeof c.key === "string",
    );
    const keys = new Set(children.map((c) => c.key));
    const next = new Map<string, Set<string>>();
    for (const t of state.transitions ?? []) {
      if (!Array.isArray(t)) continue;
      const [from, event, to] = t;
      if (!keys.has(to) || event === ENGINE_EVENTS.cancel) continue;
      for (const source of from === "*" ? keys : keys.has(from) ? [from] : []) {
        if (!next.has(source)) next.set(source, new Set());
        next.get(source)?.add(to);
      }
    }
    const onCycle = (key: string) => {
      const seen = new Set<string>();
      const stack = [...(next.get(key) ?? [])];
      while (stack.length) {
        const k = stack.pop() as string;
        if (k === key) return true;
        if (seen.has(k)) continue;
        seen.add(k);
        stack.push(...(next.get(k) ?? []));
      }
      return false;
    };
    for (const child of children) {
      const childPath = [...path, child.key];
      const again = revisited || onCycle(child.key);
      if (again) out.add(childPath.join("/"));
      walk(child, childPath, again);
    }
  };
  walk(chart, [chart.key], false);
  return out;
}
