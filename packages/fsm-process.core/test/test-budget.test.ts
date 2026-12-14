// The CI test time budget (statewalker/statewalker-root#775): the reporter every package's Vitest
// config merges fails a run whose test, or whose suite's own setup, goes over the limit.
import { afterEach, describe, expect, it, vi } from "vitest";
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

function run(feed: (r: TestBudgetReporter) => void) {
  const errors: string[] = [];
  const reporter = new TestBudgetReporter(100);
  reporter.onInit({ logger: { error: (m: string) => errors.push(m) } } as unknown as Vitest);
  reporter.onTestRunStart();
  feed(reporter);
  reporter.onTestRunEnd([], [], "passed");
  return errors.join("\n");
}

describe("the test time budget", () => {
  const exitCode = process.exitCode;
  afterEach(() => {
    process.exitCode = exitCode;
  });

  it("is about 2 s, with a stated tolerance, and every package config merges the reporter", () => {
    expect(testBudgetMs).toBe(2_000);
    expect(testBudgetLimitMs).toBe(2_500);
    expect(testBudget.test?.reporters).toContainEqual(expect.any(TestBudgetReporter));
  });

  it("passes a run whose tests are all within the limit", () => {
    const out = run((r) => {
      r.onTestCaseResult(testCase("fast", 99));
      r.onTestCaseResult(testCase("skipped", 500, "skipped"));
    });
    expect(out).toBe("");
    expect(process.exitCode).toBe(exitCode);
  });

  it("fails a run with a test over the limit, naming it", () => {
    const out = run((r) => r.onTestCaseResult(testCase("slow one", 150)));
    expect(out).toContain("test/a.test.ts > slow one [test]: 150 ms");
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
    expect(out).not.toContain("fine");
    expect(out).toContain("slow setup [beforeAll/afterAll]: 210 ms");
    expect(out).toContain("(the file's own hooks) [beforeAll/afterAll]: 250 ms");
    expect(process.exitCode).toBe(1);
  });
});
