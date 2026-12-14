// The CI test time budget's numbers and its check of one attempt of a test (statewalker/
// statewalker-root#775, statewalker/statewalker-fsm#238). Imported by vitest.test-budget.ts (the
// config and the reporter, in Node) and by vitest.test-budget.setup.ts (in every pool: Node,
// workerd's driver, Chromium), so it imports nothing.

/** The budget of one test, in ms: about 2 s each in CI (the human's rule). */
export const testBudgetMs = 2_000;
/**
 * The tolerance over the budget for a slow or busy runner: an attempt of a test fails above
 * budget × (1 + tolerance). One measurement on a busy GitHub runner varies a lot: a test of 0.5 s
 * locally once took 2.9 s there, its siblings not.
 */
export const testBudgetTolerance = 0.5;
/** The limit an attempt of a test fails above, in ms. */
export const testBudgetLimitMs = testBudgetMs * (1 + testBudgetTolerance);

/** What an attempt over the limit says; the retry's condition matches it and nothing else. */
export const overBudgetMessage = "over the CI test time budget";

/**
 * The error of an attempt of `ms` over `limitMs`, or undefined within it. Thrown from the setup
 * file's afterEach, it fails the attempt; `testBudgetRetry` runs the test once more.
 */
export function overBudget(ms: number, limitMs = testBudgetLimitMs): Error | undefined {
  if (ms <= limitMs) return undefined;
  return new Error(
    `${Math.round(ms)} ms, ${overBudgetMessage}: ${testBudgetMs} ms, failing above ${limitMs} ms on its run and on its one retry (statewalker/statewalker-root#775). Shrink the sizes, waits or timers (not the timeouts), or move the test to an explicit command.`,
  );
}

/**
 * One retry for an attempt over the limit, and only for that: one measurement on a shared runner
 * is noise, the same test over the limit twice in a row is not. A failed assertion is never
 * retried.
 */
export const testBudgetRetry = { count: 1, condition: new RegExp(overBudgetMessage) };
