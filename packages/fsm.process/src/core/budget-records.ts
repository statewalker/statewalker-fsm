// The stored record of an exceeded step budget (statewalker-fsm#115): the one owner of its shape.
// A call of process code that exceeds its budget is stopped, and its visit fails its `budget`
// step check: the `failed` event, committed as any failed check (a `step` entry, source `check`),
// carries these facts. The chart routes `failed` as it routes any event.
//
//   { "check": "budget", "message": "the handler of Work exceeded its CPU budget of 50 ms",
//     "budget": { "call": "handler", "state": "Work", "resource": "cpu", "limitMs": 50 } }
//
// The facts hold what was exceeded and its limit, never the time measured: a reload that runs the
// code again must record the same step.
import type { BudgetResource, StepBudgetError } from "./budgets.ts";

/** The step check an exceeded budget fails. */
export const BUDGET_CHECK = "budget";

/** The kind of call that exceeded its budget and failed its visit. */
export type BudgetCall = "handler" | "trigger";

/** What a failed `budget` check records about the budget. */
export type BudgetRecord = {
  call: BudgetCall;
  /** The state whose code it was. */
  state: string;
  resource: BudgetResource;
  limitMs: number;
};

/** The facts of a failed `budget` check. */
export type BudgetFacts = { check: typeof BUDGET_CHECK; message: string; budget: BudgetRecord };

/** The facts a visit's failed `budget` check commits, from the error that stopped the call. */
export function budgetFacts(call: BudgetCall, state: string, error: StepBudgetError): BudgetFacts {
  const what = call === "handler" ? `the handler of ${state}` : `the trigger of ${state}`;
  const resource = error.resource === "cpu" ? "CPU" : "wall-time";
  return {
    check: BUDGET_CHECK,
    message: `${what} exceeded its ${resource} budget of ${error.limitMs} ms`,
    budget: { call, state, resource: error.resource, limitMs: error.limitMs },
  };
}

/** The budget record of a step's facts, when they are a failed `budget` check's. */
export function readBudgetRecord(facts: unknown): BudgetRecord | undefined {
  if (typeof facts !== "object" || facts === null) return undefined;
  const f = facts as Record<string, unknown>;
  if (f.check !== BUDGET_CHECK) return undefined;
  const b = f.budget as Record<string, unknown> | undefined;
  if (
    typeof b !== "object" ||
    b === null ||
    (b.call !== "handler" && b.call !== "trigger") ||
    typeof b.state !== "string" ||
    (b.resource !== "cpu" && b.resource !== "wall") ||
    typeof b.limitMs !== "number"
  ) {
    return undefined;
  }
  return { call: b.call, state: b.state, resource: b.resource, limitMs: b.limitMs };
}
