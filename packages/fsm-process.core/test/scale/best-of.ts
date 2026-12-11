// The scale budgets' times (CPU time, reading the next page) are measured on shared CI runners,
// where noise moves them (statewalker/statewalker-root#669): they are taken as the best of a few
// attempts, the first attempt within budget passing; only a run over budget in every attempt
// fails. A regression is slow every time; noise rarely is. A failed check (a wrong result) and
// more work than budgeted (the counts are the same on every runner, statewalker-fsm#195) are
// never retried. The budgets themselves stay as they are.
import { overBudget, overWorkBudget, type ScaleMeasures } from "../../src/conformance/index.ts";
import { SCALE_BUDGETS, SCALE_WORK_BUDGETS } from "../../src/core/index.ts";

export async function bestOf(
  attempts: number,
  run: (attempt: number) => Promise<ScaleMeasures>,
): Promise<{ measures: ScaleMeasures; attempts: ScaleMeasures[] }> {
  const all: ScaleMeasures[] = [];
  const overs: string[] = [];
  for (let i = 0; i < attempts; i++) {
    const measures = await run(i);
    all.push(measures);
    const work = overWorkBudget(measures.work, SCALE_WORK_BUDGETS);
    if (work.length) throw new Error(`more work than budgeted: ${work.join(", ")}`);
    const over = overBudget(measures, SCALE_BUDGETS);
    if (!over.length) return { measures, attempts: all };
    overs.push(`attempt ${i + 1}: ${over.join(", ")}`);
  }
  throw new Error(`over budget in all ${attempts} attempts: ${overs.join("; ")}`);
}
