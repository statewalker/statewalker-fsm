// A state's chain in its chart: the config of each level from the root down to it, as
// @statewalker/fsm resolves keys, and the path of keys to a state. The agent hook reads a state's
// agent options and its ancestors' context through them; the engine finds a child's spawning state.
import type { ProcessState } from "../definitions/index.ts";

/** The state's config at each level of its path, as @statewalker/fsm resolves keys. */
export function stateChainOf(chart: ProcessState, path: string[]): ProcessState[] {
  const chain: ProcessState[] = [chart];
  for (const key of path.slice(1)) {
    let found: ProcessState | undefined;
    for (let i = chain.length - 1; i >= 0 && !found; i--) {
      found = chain[i].states?.find((s: ProcessState) => s.key === key);
    }
    chain.push(found ?? { key });
  }
  return chain;
}

/** The path of keys from the chart's root to the state `key` (the first found), or undefined. */
export function statePathOf(
  chart: ProcessState,
  key: string,
  path: string[] = [],
): string[] | undefined {
  const here = [...path, chart.key];
  if (chart.key === key) return here;
  for (const child of chart.states ?? []) {
    const found = statePathOf(child, key, here);
    if (found) return found;
  }
  return undefined;
}
