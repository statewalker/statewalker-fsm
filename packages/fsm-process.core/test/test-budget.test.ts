// The CI test time budget (statewalker/statewalker-root#775): every package's Vitest config merges
// it. A test over the limit on its run and on its one retry fails (statewalker/statewalker-fsm#238);
// the reporter fails a run whose suite's own setup goes over the limit, and annotates the rest.
import { afterEach, describe, expect, it } from "vitest";
import type { TestCase, TestModule, TestSuite, Vitest } from "vitest/node";
import { testAttempt } from "../../../vitest.test-budget.attempt.ts";
import {
  overBudget,
  TestBudgetReporter,
  testBudget,
  testBudgetLimitMs,
  testBudgetMs,
} from "../../../vitest.test-budget.ts";

const module = { relativeModuleId: "test/a.test.ts" } as unknown as TestModule;

function testCase(
  name: string,
  duration: number,
  state = "passed",
  retried?: { first: number; retryError?: string },
) {
  const errors = retried ? [overBudget(retried.first, 100) as Error] : [];
  if (retried?.retryError) errors.push(new Error(retried.retryError));
  const flaky = !!retried && state === "passed";
  return {
    type: "test",
    module,
    fullName: name,
    diagnostic: () => ({ duration, flaky, retryCount: retried ? 1 : 0 }),
    result: () => ({ state, errors }),
  } as unknown as TestCase;
}

function suite(name: string, duration: number, children: (TestCase | TestSuite)[]) {
  return {
    type: "suite",
    module,
    fullName: name,
    task: { result: { duration } },
    children,
  } as unknown as TestSuite;
}

/** A run with a budget of 50 ms failing above 100 ms; what it logged as errors (and as lines). */
function run(feed: (r: TestBudgetReporter) => void, annotate = false) {
  const errors: string[] = [];
  const lines: string[] = [];
  const reporter = new TestBudgetReporter({ budgetMs: 50, limitMs: 100, annotate });
  reporter.onInit({
    logger: { error: (m: string) => errors.push(m), log: (m: string) => lines.push(m) },
  } as unknown as Vitest);
  reporter.onTestRunStart();
  feed(reporter);
  reporter.onTestRunEnd([], [], "passed");
  return { errors: errors.join("\n"), lines: lines.join("\n") };
}

describe("the test time budget", () => {
  const exitCode = process.exitCode;
  afterEach(() => {
    process.exitCode = exitCode;
  });

  it("is about 2 s, with a stated tolerance, and every package config merges the reporter", () => {
    expect(testBudgetMs).toBe(2_000);
    // The tolerance covers a busy CI runner: the same test took 0.5 s locally and 2.9 s there.
    expect(testBudgetLimitMs).toBe(3_000);
    expect(testBudget.test?.reporters).toContainEqual(expect.any(TestBudgetReporter));
  });

  it("passes a run whose tests are all within the limit", () => {
    const out = run((r) => {
      r.onTestCaseResult(testCase("fast", 99));
      r.onTestCaseResult(testCase("skipped", 500, "skipped"));
    });
    expect(out.errors).toBe("");
    expect(process.exitCode).toBe(exitCode);
  });

  it("annotates a test over the budget but within the limit on GitHub Actions, without failing", () => {
    const out = run((r) => r.onTestCaseResult(testCase("slowish", 70)), true);
    expect(out.errors).toBe("");
    expect(out.lines).toContain(
      "::warning file=test/a.test.ts::slowish [test]: 70 ms, over the 50 ms budget",
    );
    expect(process.exitCode).toBe(exitCode);
    expect(run((r) => r.onTestCaseResult(testCase("slowish", 70))).lines).toBe("");
  });

  it("retries a test over the limit once, and only for that: a failed assertion is not noise", () => {
    const retry = testBudget.test?.retry as { count: number; condition: RegExp };
    expect(retry.count).toBe(1);
    expect(retry.condition.test((overBudget(3_001) as Error).message)).toBe(true);
    expect(retry.condition.test("expected 1 to be 2")).toBe(false);
    expect(retry.condition.test("Test timed out in 60000ms.")).toBe(false);
  });

  it("measures each attempt of a test, its hooks included, in a setup file every config merges", () => {
    const setupFiles = testBudget.test?.setupFiles as string[];
    expect(setupFiles).toHaveLength(1);
    expect(setupFiles[0]).toMatch(/vitest\.test-budget\.setup\.ts$/);
  });

  it("finds an attempt over the limit, and none within it", () => {
    expect(overBudget(testBudgetLimitMs)).toBeUndefined();
    expect(overBudget(150, 100)?.message).toContain("150 ms");
    expect(overBudget(3_456)?.message).toMatch(/3456 ms.*over the CI test time budget/);
  });

  it("leaves the failing of a test over the limit to its retry, not to its total time", () => {
    // Over the limit on its run and its retry: the test itself failed; the reporter adds nothing.
    const failed = run((r) => r.onTestCaseResult(testCase("slow twice", 3_000, "failed")));
    expect(failed.errors).toBe("");
    // Over on its run, within on its retry: passed, its total time over the limit.
    const passed = run((r) =>
      r.onTestCaseResult(testCase("slow once", 180, "passed", { first: 150 })),
    );
    expect(passed.errors).toBe("");
    expect(process.exitCode).toBe(exitCode);
  });

  it("says when a retry after an attempt over the limit failed on something else", () => {
    const out = run((r) =>
      r.onTestCaseResult(
        testCase("reused", 300, "failed", { first: 150, retryError: 'run id "r1" is taken' }),
      ),
    );
    expect(out.errors).toContain(
      'test/a.test.ts > reused [test]: 150 ms over the 100 ms limit, then its retry failed: run id "r1" is taken',
    );
    expect(out.errors).toContain("testAttempt");
    expect(process.exitCode).toBe(1);
  });

  it("annotates a test over the limit on its run and within it on its retry", () => {
    const out = run(
      (r) => r.onTestCaseResult(testCase("slow once", 180, "passed", { first: 150 })),
      true,
    );
    expect(out.lines).toContain(
      "::warning file=test/a.test.ts::slow once [test]: 150 ms, over the 100 ms limit, within it on its retry",
    );
  });

  it("counts a suite's or a file's own beforeAll/afterAll time, not its tests'", () => {
    const fast = testCase("fast", 90);
    const out = run((r) => {
      r.onTestSuiteResult(suite("fine", 180, [fast, testCase("also", 80)]));
      r.onTestSuiteResult(suite("slow setup", 300, [fast]));
      r.onTestModuleEnd({
        ...module,
        diagnostic: () => ({ duration: 250 }),
        children: [],
      } as unknown as TestModule);
    });
    expect(out.errors).not.toContain("fine");
    expect(out.errors).toContain("slow setup [beforeAll/afterAll]: 210 ms");
    expect(out.errors).toContain("(the file's own hooks) [beforeAll/afterAll]: 250 ms");
    expect(process.exitCode).toBe(1);
  });

  it("numbers each attempt of a test, so state named after it can be the attempt's own", {
    retry: 1,
  }, () => {
    // The first attempt stands for one over the time limit: the test runs again.
    if (testAttempt() === 0) throw new Error("the first attempt fails: the test runs again");
    expect(testAttempt()).toBe(1);
  });
});
