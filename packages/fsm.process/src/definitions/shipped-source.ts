// The engine ships some of its own functions as source (`fn.toString()`): the isolate's worker
// module (core/isolate.ts) and the trigger helpers process code imports (trigger-api.ts). A host
// build that lowers syntax below ES2018 rewrites object spread into calls of helpers that source
// cannot reach ("__spreadProps is not defined" inside a run). The one check of that floor: such a
// build is refused where the isolate's source is made (its evaluator spreads), naming the floor
// (statewalker-fsm#423). The trigger helpers have no spread, and still run there.

/** The lowest syntax target a build of the engine may have. */
export const SHIPPED_SOURCE_FLOOR = "ES2018";

/** Written with object spread: a build below the floor rewrites it into a helper call. */
const spreadProbe = (value: object) => ({ ...value });

/** Why this build of the engine cannot ship its source; undefined when it can. */
export function shippedSourceProblem(): string | undefined {
  if (spreadProbe.toString().includes("...")) return undefined;
  return `the engine was built for a target below ${SHIPPED_SOURCE_FLOOR} (object spread was rewritten into helper calls): the functions it ships as source to isolates and process code would fail; build it for ${SHIPPED_SOURCE_FLOOR} or later`;
}

/** Throws {@link shippedSourceProblem}'s reason, if any. */
export function checkShippedSource(): void {
  const problem = shippedSourceProblem();
  if (problem) throw new Error(problem);
}
