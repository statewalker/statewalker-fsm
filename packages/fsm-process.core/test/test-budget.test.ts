// The CI test time budget (statewalker/statewalker-root#775): the reporter every package's Vitest
// config merges fails a run whose test, or whose suite's own setup, goes over the limit.
import { afterEach, describe, expect, it } from "vitest";
import type { TestCase, TestModule, TestSuite, Vitest } from "vitest/node";
import {
  TestBudgetReporter,
  testBudget,
  testBudgetLimitMs,
  testBudgetMs,
} from "../../../vitest.test-budget.ts";

const module = { relativeModuleId: "test/a.test.ts" } as unknown as TestModule;

function testCase(name: string, duration: number, state = "passed") {
  return {
    type: "test",
    module,
    fullName: name,
    diagnostic: () => ({ duration }),
    result: () => ({ state }),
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

  it("fails a run with a test over the limit, naming it", () => {
    const out = run((r) => r.onTestCaseResult(testCase("slow one", 150)));
    expect(out.errors).toContain("test/a.test.ts > slow one [test]: 150 ms");
    expect(process.exitCode).toBe(1);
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
});
