// Which attempt of the running test this is (statewalker/statewalker-fsm#252): 0 for its run, 1 for
// the time budget's one retry (vitest.test-budget.check.ts). A retry must start from a clean state,
// so state a test names after itself (a Durable Object, a run id, a folder) includes its attempt.
// Imported by tests and their helpers only, never by a config.
import { TestRunner } from "vitest";

/** The running test's attempt: 0 on its run, then 1, 2… on its retries (0 outside a test). */
export function testAttempt(): number {
  return TestRunner.getCurrentTest()?.result?.retryCount ?? 0;
}
