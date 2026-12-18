// The rules the step API shares with Cloudflare Workflows, as workerd's engine has them
// (src/workerd/server/workflows/workflows.js at v1.20261207.1).
import { describe, expect, it } from "vitest";
import {
  acrossRpc,
  backoffDelay,
  durationMs,
  failureOf,
  isNonRetryable,
  NonRetryableError,
  nonRetryableError,
  stepConfig,
  validInstanceId,
  validStepConfig,
  workflowError,
} from "../../src/workflows/index.ts";

describe("durations", () => {
  it("reads a number as milliseconds and '<n> <unit>[s]' from millisecond to year", () => {
    expect(durationMs(250)).toBe(250);
    expect(durationMs("500 milliseconds")).toBe(500);
    expect(durationMs("1 second")).toBe(1000);
    expect(durationMs("2 minutes")).toBe(120_000);
    expect(durationMs("1.5 hours")).toBe(5_400_000);
    expect(durationMs("1 day")).toBe(86_400_000);
    expect(durationMs("1 week")).toBe(7 * 86_400_000);
    expect(durationMs("1 month")).toBe(30 * 86_400_000);
    expect(durationMs("1 year")).toBe(365 * 86_400_000);
    expect(durationMs("10seconds")).toBe(10_000);
  });

  it("refuses what is not a duration", () => {
    expect(() => durationMs("soon")).toThrow('Invalid duration "soon"');
    expect(() => durationMs("1 fortnight")).toThrow(TypeError);
  });
});

describe("step config", () => {
  it("defaults to 5 retries, 10 s apart, exponential, and a 10-minute timeout", () => {
    expect(stepConfig(undefined)).toEqual({
      retries: { limit: 5, delay: 10_000, backoff: "exponential" },
      timeout: "10 minutes",
    });
    expect(stepConfig({ retries: { limit: 1, delay: "1 second" } })).toEqual({
      retries: { limit: 1, delay: "1 second", backoff: "exponential" },
      timeout: "10 minutes",
    });
  });

  it("accepts only retries, timeout and sensitive, with their values", () => {
    expect(validStepConfig(undefined)).toBe(true);
    expect(validStepConfig({})).toBe(true);
    expect(validStepConfig({ retries: { limit: 0, delay: 0 } })).toBe(true);
    expect(validStepConfig({ retries: { limit: 2, delay: () => 1, backoff: "linear" } })).toBe(
      true,
    );
    expect(validStepConfig({ timeout: "1 minute", sensitive: "output" })).toBe(true);
    expect(validStepConfig({ timeout: 0 })).toBe(false);
    expect(validStepConfig({ retries: { limit: 1.5, delay: 1 } })).toBe(false);
    expect(validStepConfig({ retries: { limit: 1, delay: 1, backoff: "random" } })).toBe(false);
    expect(validStepConfig({ retries: { limit: 1, delay: 1, jitter: true } })).toBe(false);
    expect(validStepConfig({ other: 1 })).toBe(false);
    expect(validStepConfig({ sensitive: "input" })).toBe(false);
    expect(validStepConfig(null)).toBe(false);
  });

  it("backs off constant, linear (base × attempt) or exponential (base × 2^(attempt-1))", () => {
    const of = (backoff: "constant" | "linear" | "exponential", attempt: number) =>
      backoffDelay({ limit: 5, delay: "1 second", backoff }, attempt);
    expect([1, 2, 3].map((a) => of("constant", a))).toEqual([1000, 1000, 1000]);
    expect([1, 2, 3].map((a) => of("linear", a))).toEqual([1000, 2000, 3000]);
    expect([1, 2, 3].map((a) => of("exponential", a))).toEqual([1000, 2000, 4000]);
  });
});

describe("errors", () => {
  it("names a workflow error with its code in its message", () => {
    const e = workflowError("instance.not_found", "Instance does not exist");
    expect(e.name).toBe("WorkflowError");
    expect(e.message).toBe("(instance.not_found) Instance does not exist");
  });

  it("knows a NonRetryableError by its name, or by its message across RPC", () => {
    expect(new NonRetryableError("no").name).toBe("NonRetryableError");
    expect(new NonRetryableError("no", "Custom").name).toBe("Custom");
    expect(isNonRetryable(new NonRetryableError("no"))).toBe(true);
    expect(isNonRetryable(new Error("NonRetryableError: no"))).toBe(true);
    expect(isNonRetryable(new Error("no"))).toBe(false);
  });

  it("reports an unhandled NonRetryableError as WorkflowFatalError, as workerd does by default", () => {
    const e = new NonRetryableError("bad input");
    expect(nonRetryableError(e, 1)).toEqual({
      name: "WorkflowFatalError",
      message: 'Step threw a NonRetryableError with message "bad input"',
    });
    expect(failureOf(e)).toEqual({
      name: "WorkflowFatalError",
      message:
        "The execution of the Workflow instance was terminated, as a step threw an NonRetryableError and it was not handled",
    });
    expect(failureOf(new TypeError("x"))).toEqual({ name: "TypeError", message: "x" });
  });
});

describe("instance ids", () => {
  it("takes up to 100 of [a-zA-Z0-9_-], not starting with '-'", () => {
    expect(validInstanceId("run-1_A")).toBe(true);
    expect(validInstanceId("-run")).toBe(false);
    expect(validInstanceId("a".repeat(101))).toBe(false);
    expect(validInstanceId("a b")).toBe(false);
  });
});

describe("errors across workerd's RPC", () => {
  it("keeps JavaScript's own error types and names any other in an Error's message", () => {
    const type = new TypeError("bad");
    expect(acrossRpc(type)).toBe(type);
    const plain = new Error("plain");
    expect(acrossRpc(plain)).toBe(plain);
    const timeout = acrossRpc(
      Object.assign(new Error("Execution timed out after 5ms"), {
        name: "WorkflowTimeoutError",
      }),
    ) as Error;
    expect(timeout).toBeInstanceOf(Error);
    expect([timeout.name, timeout.message]).toEqual([
      "Error",
      "WorkflowTimeoutError: Execution timed out after 5ms",
    ]);
    expect((acrossRpc(new NonRetryableError("no")) as Error).message).toBe("NonRetryableError: no");
    expect(acrossRpc("a string")).toBe("a string");
  });
});
