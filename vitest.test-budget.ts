import type { ViteUserConfig } from "vitest/config";
import type { Reporter, TestCase, TestModule, TestSuite, Vitest } from "vitest/node";

// The wall-time budget of every test in CI (the human's rule, statewalker/statewalker-root#775):
// about 2 seconds each. Big numbers run only behind an explicit command (`pnpm test:scale`, the
// `VITE_BENCH` benches), whose configs do not merge this one.
// The one place this decision lives: each package's Vitest config merges `testBudget` with
// `mergeConfig`, and a run fails when a test, or a suite's own setup, goes over the limit.

/** The budget of one test, in ms. */
export const testBudgetMs = 2_000;
/** The tolerance over the budget for a slow or busy runner: a test fails above budget × (1 + tolerance). */
export const testBudgetTolerance = 0.25;
/** The limit a test fails above, in ms. */
export const testBudgetLimitMs = testBudgetMs * (1 + testBudgetTolerance);

type Over = { file: string; name: string; what: string; ms: number };

/**
 * Fails the run (exit code 1) when a test, with its beforeEach/afterEach hooks, or the
 * beforeAll/afterAll hooks of a suite or a file, take longer than `testBudgetLimitMs`. The
 * durations are the runner's own (in the worker, or in the browser), so they hold for every pool.
 */
export class TestBudgetReporter implements Reporter {
  private vitest?: Vitest;
  private over: Over[] = [];

  constructor(private readonly limitMs = testBudgetLimitMs) {}

  onInit(vitest: Vitest) {
    this.vitest = vitest;
  }

  onTestRunStart() {
    this.over = [];
  }

  onTestCaseResult(test: TestCase) {
    const diagnostic = test.diagnostic();
    if (!diagnostic || test.result().state === "skipped") return;
    this.check(test.module, test.fullName, "test", diagnostic.duration);
  }

  // A suite's or a file's duration less its children's is its own beforeAll/afterAll time.
  onTestSuiteResult(suite: TestSuite) {
    this.checkSetup(suite.module, suite.fullName, suiteDuration(suite), suite.children);
  }

  onTestModuleEnd(module: TestModule) {
    this.checkSetup(
      module,
      "(the file's own hooks)",
      module.diagnostic().duration,
      module.children,
    );
  }

  onTestRunEnd(_modules: ReadonlyArray<TestModule>, _errors: unknown, reason: string) {
    if (reason === "interrupted" || this.over.length === 0) return;
    const lines = this.over
      .sort((a, b) => b.ms - a.ms)
      .map((o) => `  ${o.file} > ${o.name} [${o.what}]: ${Math.round(o.ms)} ms`);
    const message = [
      "",
      `Over the test time budget: ${testBudgetMs} ms, failing above ${this.limitMs} ms (statewalker/statewalker-root#775).`,
      "Shrink the sizes, waits or timers (not the timeouts), or move the test to an explicit command:",
      ...lines,
      "",
    ].join("\n");
    if (this.vitest) this.vitest.logger.error(message);
    else console.error(message);
    process.exitCode = 1;
  }

  private checkSetup(
    module: TestModule,
    name: string,
    total: number,
    children: Iterable<TestCase | TestSuite>,
  ) {
    let own = total;
    for (const child of children) own -= durationOf(child);
    this.check(module, name, "beforeAll/afterAll", own);
  }

  private check(module: TestModule, name: string, what: string, ms: number) {
    if (ms > this.limitMs) this.over.push({ file: module.relativeModuleId, name, what, ms });
  }
}

function durationOf(node: TestCase | TestSuite) {
  return node.type === "test" ? (node.diagnostic()?.duration ?? 0) : suiteDuration(node);
}

// A suite reports no diagnostic(): its runner task (there at run time, left out of the public
// types) holds its duration, hooks included.
function suiteDuration(suite: TestSuite) {
  return (
    (suite as unknown as { task?: { result?: { duration?: number } } }).task?.result?.duration ?? 0
  );
}

/** Merged into a package's Vitest config: the default reporter, and the budget check. */
export const testBudget: ViteUserConfig = {
  test: { reporters: ["default", new TestBudgetReporter()] },
};
