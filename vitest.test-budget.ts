import { fileURLToPath } from "node:url";
import type { ViteUserConfig } from "vitest/config";
import type { Reporter, TestCase, TestModule, TestSuite, Vitest } from "vitest/node";
import {
  overBudgetMessage,
  testBudgetLimitMs,
  testBudgetMs,
  testBudgetRetry,
} from "./vitest.test-budget.check.ts";

// The wall-time budget of every test in CI (the human's rule, statewalker/statewalker-root#775):
// about 2 seconds each. Big numbers run only behind an explicit command (`pnpm test:scale`, the
// `VITE_BENCH` benches), whose configs do not merge this one.
// The one place this decision lives: each package's Vitest config merges `testBudget` with
// `mergeConfig`. A test over the limit on its run and on its one retry fails (the setup file
// measures each attempt, hooks included: statewalker/statewalker-fsm#238); a run fails when a
// suite's own setup goes over the limit. On GitHub Actions a test over the budget, or over the
// limit on its run only, is annotated as a warning. The numbers: vitest.test-budget.check.ts.

export {
  overBudget,
  testBudgetLimitMs,
  testBudgetMs,
  testBudgetTolerance,
} from "./vitest.test-budget.check.ts";

type Over = { file: string; name: string; what: string; ms: number; note?: string };

export type TestBudgetOptions = {
  /** The budget, in ms (`testBudgetMs`). */
  budgetMs?: number;
  /** The limit a test or a suite's setup fails above, in ms (`testBudgetLimitMs`). */
  limitMs?: number;
  /** Annotate a test over the budget as a GitHub Actions warning; default: on GitHub Actions. */
  annotate?: boolean;
};

/**
 * Fails the run (exit code 1) when the beforeAll/afterAll hooks of a suite or a file take longer
 * than `testBudgetLimitMs`, and annotates the tests over the budget. A test over the limit fails
 * on its own, on its run and its retry (vitest.test-budget.setup.ts). The durations are the
 * runner's own (in the worker, or in the browser), so they hold for every pool.
 */
export class TestBudgetReporter implements Reporter {
  private vitest?: Vitest;
  private over: Over[] = [];
  private near: Over[] = [];
  private retryFailed: Over[] = [];
  private readonly budgetMs: number;
  private readonly limitMs: number;
  private readonly annotate: boolean;

  constructor(options: TestBudgetOptions = {}) {
    this.budgetMs = options.budgetMs ?? testBudgetMs;
    this.limitMs = options.limitMs ?? testBudgetLimitMs;
    this.annotate = options.annotate ?? process.env.GITHUB_ACTIONS === "true";
  }

  onInit(vitest: Vitest) {
    this.vitest = vitest;
  }

  onTestRunStart() {
    this.over = [];
    this.near = [];
    this.retryFailed = [];
  }

  // A test over the limit fails on its own (vitest.test-budget.setup.ts); passed after a retry,
  // its duration is both attempts': its first attempt's time is in that attempt's error.
  onTestCaseResult(test: TestCase) {
    const diagnostic = test.diagnostic();
    const result = test.result();
    if (!diagnostic || (result.state !== "passed" && result.state !== "failed")) return;
    const found = { file: test.module.relativeModuleId, name: test.fullName, what: "test" };
    const overOnce = result.errors?.find((e) => e.message?.includes(overBudgetMessage));
    const last = result.errors?.[result.errors.length - 1];
    if (result.state === "failed") {
      // Over the limit, then its retry failed on something else: that retry did not start clean.
      if (overOnce && last && last !== overOnce && !last.message?.includes(overBudgetMessage)) {
        const ms = Number.parseInt(overOnce.message, 10);
        this.retryFailed.push({ ...found, ms, note: last.message });
      }
      return;
    }
    if (overOnce && diagnostic.flaky) {
      const ms = Number.parseInt(overOnce.message, 10);
      this.near.push({
        ...found,
        ms,
        note: `over the ${this.limitMs} ms limit, within it on its retry`,
      });
    } else if (diagnostic.duration > this.budgetMs) {
      this.near.push({ ...found, ms: diagnostic.duration });
    }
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
    if (reason === "interrupted") return;
    if (this.annotate) {
      for (const o of this.near) {
        this.log(
          `::warning file=${o.file}::${o.name} [${o.what}]: ${Math.round(o.ms)} ms, ${o.note ?? `over the ${this.budgetMs} ms budget`}`,
        );
      }
    }
    if (this.retryFailed.length) {
      const message = [
        "",
        "Over the test time limit on its run, then its retry failed on something else: a retry must start from a clean state (name per-test state with its attempt: vitest.test-budget.attempt.ts, testAttempt):",
        ...this.retryFailed.map(
          (o) =>
            `  ${o.file} > ${o.name} [${o.what}]: ${Math.round(o.ms)} ms over the ${this.limitMs} ms limit, then its retry failed: ${o.note}`,
        ),
        "",
      ].join("\n");
      if (this.vitest) this.vitest.logger.error(message);
      else console.error(message);
      process.exitCode = 1;
    }
    if (this.over.length === 0) return;
    const lines = this.over
      .sort((a, b) => b.ms - a.ms)
      .map((o) => `  ${o.file} > ${o.name} [${o.what}]: ${Math.round(o.ms)} ms`);
    const message = [
      "",
      `Over the test time budget: ${this.budgetMs} ms, failing above ${this.limitMs} ms (statewalker/statewalker-root#775).`,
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
    const found = { file: module.relativeModuleId, name, what, ms };
    if (ms > this.limitMs) this.over.push(found);
    else if (ms > this.budgetMs) this.near.push(found);
  }

  private log(line: string) {
    if (this.vitest) this.vitest.logger.log(line);
    else console.log(line);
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

/**
 * Merged into a package's Vitest config: the default reporter and the budget's, the setup file
 * measuring each attempt of a test, and the one retry of an attempt over the limit.
 */
export const testBudget: ViteUserConfig = {
  test: {
    reporters: ["default", new TestBudgetReporter()],
    setupFiles: [fileURLToPath(new URL("./vitest.test-budget.setup.ts", import.meta.url))],
    retry: testBudgetRetry,
  },
};
