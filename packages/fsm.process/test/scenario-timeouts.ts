// How long a conformance scenario may run as a Vitest test: one place for the suites of
// test/conformance.test.ts. A timeout only stops a hung test; the scale scenario's time is
// measured against its budgets (src/core/budgets.ts), not here.
import type { Scenario } from "../src/conformance/index.ts";

/**
 * A scenario in the replay-everything mode reloads the run at every checkpoint and runs every
 * handler and trigger again: a long one takes seconds (statewalker/statewalker-fsm#140).
 */
export const REPLAY_TIMEOUT = 30_000;

/**
 * Every other scenario: most take tens of milliseconds, but a slow CI runner stalled one of
 * 50 ms for 5.2 s, past Vitest's 5 s default (statewalker/statewalker-fsm#196). The same room as
 * the replay mode, so a hang still fails in seconds.
 */
export const SCENARIO_TIMEOUT = 30_000;

/**
 * Every scenario, the scale ones too: CI runs them at `CI_SCALE` (core/budgets.ts), sized to its
 * wall-clock budget per test (statewalker-root#771); the full size runs only on demand.
 */
export const timeoutOf = (_scenario: Scenario): number => SCENARIO_TIMEOUT;
