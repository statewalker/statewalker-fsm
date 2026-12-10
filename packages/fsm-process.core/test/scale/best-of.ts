// The scale budgets are wall-clock times on shared CI runners, where noise alone moved the same
// code between 21 s and 61 s against a 60 s budget (statewalker/statewalker-root#669). They are
// measured as the best of a few attempts: the first attempt within budget passes, and only a
// run over budget in every attempt fails. A regression is slow every time; noise rarely is. A
// failed check (a wrong result) is never retried. The budgets themselves stay as they are.
import { overBudget, type ScaleMeasures } from "../../src/conformance/index.ts";
import { SCALE_BUDGETS } from "../../src/core/index.ts";

export async function bestOf(
  attempts: number,
  run: (attempt: number) => Promise<ScaleMeasures>,
): Promise<{ measures: ScaleMeasures; attempts: ScaleMeasures[] }> {
  const all: ScaleMeasures[] = [];
  const overs: string[] = [];
  for (let i = 0; i < attempts; i++) {
    const measures = await run(i);
    all.push(measures);
    const over = overBudget(measures, SCALE_BUDGETS);
    if (!over.length) return { measures, attempts: all };
    overs.push(`attempt ${i + 1}: ${over.join(", ")}`);
  }
  throw new Error(`over budget in all ${attempts} attempts: ${overs.join("; ")}`);
}
