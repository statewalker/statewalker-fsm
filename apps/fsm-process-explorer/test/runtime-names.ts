// Which runtimes the apps' end-to-end tests run on (runtimes.ts): `FSM_RUNTIMES`, or every
// runtime there is, CellB's only where CellB is. `workerd-runs` is workerd on the apps' default
// host: one object per run beside the run directory (statewalker/statewalker-root#770,
// statewalker/statewalker-fsm#392); `workerd` is workerd on the second shape, one engine object
// (`EngineObject`), the one CellB runs. A module of its own, without the runtimes' dependencies, so
// that the run's global setup reads it too (cellb-prebuild.ts).
import { cellbEntry } from "./cellb.ts";

export type RuntimeName =
  | "browser"
  | "node"
  | "workerd"
  | "workerd-runs"
  | "cellb"
  | "cellb-browser";

const ALL: RuntimeName[] = ["browser", "node", "workerd-runs", "workerd", "cellb", "cellb-browser"];

/** The runtimes that run on CellB: there only where CellB is. */
const ON_CELLB: RuntimeName[] = ["cellb", "cellb-browser"];

/**
 * The runtimes named in `spec` (`FSM_RUNTIMES`: comma-separated, unknown names left out), or every
 * runtime there is: CellB's only where CellB is (`cellb`), and refused when named without it.
 */
export function selectRuntimes(spec: string | undefined, cellb: boolean): RuntimeName[] {
  if (!spec) return ALL.filter((r) => cellb || !ON_CELLB.includes(r));
  const named = spec
    .split(",")
    .map((s) => s.trim())
    .filter((r): r is RuntimeName => ALL.includes(r as RuntimeName));
  const missing = named.filter((r) => ON_CELLB.includes(r));
  if (missing.length && !cellb) {
    throw new Error(
      `FSM_RUNTIMES names ${missing.join(", ")}, but CellB is not there: set FSM_CELLB to the module of its Node entry (@statewalker/cellb/node, built), or install @statewalker/cellb`,
    );
  }
  return named;
}

/**
 * The runtime whose scale sizes and targets (`APP_SCALE`, fsm.process's budgets) a runtime is
 * measured with: CellB's run workerd's host, so they have workerd's.
 */
export const scaleRuntimeOf = (name: RuntimeName): "browser" | "node" | "workerd" =>
  ON_CELLB.includes(name) || name === "workerd-runs"
    ? "workerd"
    : (name as "browser" | "node" | "workerd");

/** The runtimes to test: `FSM_RUNTIMES`, or all there are. */
export const RUNTIMES: RuntimeName[] = selectRuntimes(
  process.env.FSM_RUNTIMES,
  cellbEntry() !== undefined,
);
