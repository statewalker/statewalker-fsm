import type { ViteUserConfig } from "vitest/config";
import type { Reporter, TestCase, TestModule, TestSuite, Vitest } from "vitest/node";
/** The budget of one test, in ms. */
export declare const testBudgetMs = 2000;
/** The tolerance over the budget for a slow or busy runner: a test fails above budget × (1 + tolerance). */
export declare const testBudgetTolerance = 0.25;
/** The limit a test fails above, in ms. */
export declare const testBudgetLimitMs: number;
/**
 * Fails the run (exit code 1) when a test, with its beforeEach/afterEach hooks, or the
 * beforeAll/afterAll hooks of a suite or a file, take longer than `testBudgetLimitMs`. The
 * durations are the runner's own (in the worker, or in the browser), so they hold for every pool.
 */
export declare class TestBudgetReporter implements Reporter {
    private readonly limitMs;
    private vitest?;
    private over;
    constructor(limitMs?: number);
    onInit(vitest: Vitest): void;
    onTestRunStart(): void;
    onTestCaseResult(test: TestCase): void;
    onTestSuiteResult(suite: TestSuite): void;
    onTestModuleEnd(module: TestModule): void;
    onTestRunEnd(_modules: ReadonlyArray<TestModule>, _errors: unknown, reason: string): void;
    private checkSetup;
    private check;
}
/** Merged into a package's Vitest config: the default reporter, and the budget check. */
export declare const testBudget: ViteUserConfig;
//# sourceMappingURL=vitest.test-budget.d.ts.map