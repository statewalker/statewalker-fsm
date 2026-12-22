// Step budgets (statewalker-fsm#115): the budget an isolating loader enforces, and the record of
// an exceeded one.
import { describe, expect, it } from "vitest";
import {
  budgetFacts,
  DEFAULT_STEP_BUDGET,
  isStepBudgetError,
  lowerStepBudget,
  readBudgetRecord,
  StepBudgetError,
  StepBudgetUnsupportedError,
  stepBudgetOf,
} from "../../src/core/index.ts";

const both = { wall: true, cpu: true };
const wallOnly = { wall: true, cpu: false };

describe("stepBudgetOf", () => {
  it("fills what the host leaves out with the default", () => {
    expect(stepBudgetOf(undefined, both, "R")).toEqual(DEFAULT_STEP_BUDGET);
    expect(stepBudgetOf({ cpuMs: 50 }, both, "R")).toEqual({
      wallMs: DEFAULT_STEP_BUDGET.wallMs,
      cpuMs: 50,
    });
  });

  it("keeps only what the runtime measures, and refuses a budget it cannot enforce", () => {
    expect(stepBudgetOf(undefined, wallOnly, "R")).toEqual({ wallMs: DEFAULT_STEP_BUDGET.wallMs });
    expect(stepBudgetOf({ wallMs: 10 }, wallOnly, "R")).toEqual({ wallMs: 10 });
    const refused = (() => {
      try {
        stepBudgetOf({ cpuMs: 10 }, wallOnly, "the browser");
      } catch (error) {
        return error;
      }
    })();
    expect(refused).toBeInstanceOf(StepBudgetUnsupportedError);
    expect((refused as StepBudgetUnsupportedError).resource).toBe("cpu");
    expect((refused as Error).message).toMatch(/the browser cannot enforce a CPU step budget/);
  });

  it("refuses a budget that is not a positive number", () => {
    expect(() => stepBudgetOf({ wallMs: 0 }, both, "R")).toThrow(RangeError);
    expect(() => stepBudgetOf({ cpuMs: Number.NaN }, both, "R")).toThrow(RangeError);
  });
});

describe("lowerStepBudget (statewalker-fsm#190)", () => {
  it("lowers the host's budget to a process's own, resource by resource", () => {
    const host = { wallMs: 30_000, cpuMs: 2_000 };
    expect(lowerStepBudget(host, { stepWallMs: 200 })).toEqual({ wallMs: 200, cpuMs: 2_000 });
    expect(lowerStepBudget(host, { stepCpuMs: 50 })).toEqual({ wallMs: 30_000, cpuMs: 50 });
    expect(lowerStepBudget(host, {})).toEqual(host);
  });

  it("never raises it", () => {
    expect(
      lowerStepBudget({ wallMs: 100, cpuMs: 10 }, { stepWallMs: 5_000, stepCpuMs: 50 }),
    ).toEqual({
      wallMs: 100,
      cpuMs: 10,
    });
  });

  it("leaves out what the host's loader does not enforce", () => {
    expect(lowerStepBudget({ wallMs: 100 }, { stepCpuMs: 50 })).toEqual({ wallMs: 100 });
    expect(lowerStepBudget({}, { stepWallMs: 50, stepCpuMs: 50 })).toEqual({});
  });
});

describe("the budget record", () => {
  it("is written and read back by its owner module, without the time measured", () => {
    const facts = budgetFacts("trigger", "Work", new StepBudgetError("cpu", 50));
    expect(facts).toEqual({
      check: "budget",
      message: "the trigger of Work exceeded its CPU budget of 50 ms",
      budget: { call: "trigger", state: "Work", resource: "cpu", limitMs: 50 },
    });
    expect(readBudgetRecord(JSON.parse(JSON.stringify(facts)))).toEqual(facts.budget);
  });

  it("is not read from the facts of another check", () => {
    expect(readBudgetRecord({ check: "error", message: "x" })).toBeUndefined();
    expect(readBudgetRecord({ check: "budget", budget: { call: "x" } })).toBeUndefined();
    expect(readBudgetRecord(undefined)).toBeUndefined();
  });

  it("recognizes a budget error of another copy of the class by its shape", () => {
    const copy = Object.assign(new Error("x"), {
      name: "StepBudgetError",
      resource: "wall",
      limitMs: 5,
    });
    expect(isStepBudgetError(copy)).toBe(true);
    expect(isStepBudgetError(new Error("x"))).toBe(false);
  });
});
