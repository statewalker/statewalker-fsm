// Measures each attempt of a test, its beforeEach/afterEach hooks included, and fails an attempt
// over the limit (vitest.test-budget.check.ts); `testBudgetRetry` runs it once more. Every config
// merging `testBudget` runs this file first in each test file: its beforeEach runs before the
// file's own, its afterEach after them (Vitest's default hook order, "stack").
import { afterEach, beforeEach } from "vitest";
import { overBudget } from "./vitest.test-budget.check.ts";

// By task: concurrent tests overlap.
const started = new WeakMap<object, number>();

beforeEach((ctx) => {
  started.set(ctx.task, performance.now());
});

afterEach((ctx) => {
  const start = started.get(ctx.task);
  started.delete(ctx.task);
  // A failed attempt reports its own error, not its time.
  if (start === undefined || ctx.task.result?.state === "fail") return;
  const error = overBudget(performance.now() - start);
  if (error) throw error;
});
