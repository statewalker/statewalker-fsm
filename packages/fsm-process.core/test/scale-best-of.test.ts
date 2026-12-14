// The scale budgets measured as the best of a few attempts (test/scale/best-of.ts): runner noise
// alone put the same code between 21 s and 61 s on CI against a 60 s budget (statewalker/statewalker-root#669).
import { describe, expect, it } from "vitest";
import {
  newScaleWork,
  overBudget,
  type ScaleMeasures,
  wallWarnings,
} from "../src/conformance/index.ts";
import { SCALE_ANSWERS_WORK_BUDGETS, SCALE_BUDGETS } from "../src/core/index.ts";
import { bestOf } from "./scale/best-of.ts";

const measures = (over: Partial<ScaleMeasures>): ScaleMeasures => ({
  size: { children: 1, waiting: 1, entries: 1 },
  totalMs: 1,
  reloadMs: 1,
  nextEntriesMs: 1,
  nextEntries: 1,
  entries: 1,
  phasesMs: { spread: 0, answers: 0, loop: 0 },
  phaseWork: {
    spread: newScaleWork(),
    reload: newScaleWork(),
    answers: newScaleWork(),
    loop: newScaleWork(),
  },
  answerMs: 1,
  answersCpuMs: 1,
  heldWaiting: 0,
  heldReloaded: 0,
  cpuMs: 1,
  reloadCpuMs: 1,
  work: newScaleWork(),
  ...over,
});

describe("overBudget", () => {
  it("is empty within every budget", () => {
    expect(overBudget(measures({}), SCALE_BUDGETS)).toEqual([]);
  });

  it("gates on what does not depend on the runner's latency: CPU time, the next page, the work", () => {
    const over = overBudget(
      measures({
        cpuMs: SCALE_BUDGETS.cpuMs + 1,
        reloadCpuMs: SCALE_BUDGETS.reloadCpuMs + 1,
        nextEntriesMs: SCALE_BUDGETS.nextEntriesMs + 1,
        work: { ...newScaleWork(), appends: 10_000_000 },
      }),
      SCALE_BUDGETS,
    );
    expect(over).toHaveLength(4);
    expect(over[0]).toMatch(/^CPU /);
    expect(over[1]).toMatch(/^reload CPU /);
    expect(over[2]).toMatch(/^next entries /);
    expect(over[3]).toMatch(/^appends 10000000 > /);
  });

  it("gates the answers phase on its CPU time and its own work (statewalker-fsm#199)", () => {
    const base = measures({});
    const over = overBudget(
      measures({
        answersCpuMs: SCALE_BUDGETS.answersCpuMs + 1,
        phaseWork: {
          ...base.phaseWork,
          answers: { ...newScaleWork(), writes: SCALE_ANSWERS_WORK_BUDGETS.writes + 1 },
        },
      }),
      SCALE_BUDGETS,
    );
    expect(over).toEqual([
      `answers CPU ${SCALE_BUDGETS.answersCpuMs + 1} ms`,
      `answers: writes ${SCALE_ANSWERS_WORK_BUDGETS.writes + 1} > ${SCALE_ANSWERS_WORK_BUDGETS.writes}`,
    ]);
  });

  it("does not gate on wall time: a slow runner alone takes 41-71 s (statewalker-fsm#195)", () => {
    const slow = measures({
      totalMs: SCALE_BUDGETS.totalMs * 2,
      reloadMs: SCALE_BUDGETS.reloadMs * 2,
      answerMs: SCALE_BUDGETS.answerMs * 2,
    });
    expect(overBudget(slow, SCALE_BUDGETS)).toEqual([]);
  });

  it("fails a run whose CPU time was not measured: the gate cannot pass unseen", () => {
    expect(overBudget(measures({ cpuMs: undefined }), SCALE_BUDGETS)).toEqual([
      "CPU time not measured",
    ]);
  });
});

describe("wallWarnings", () => {
  it("names the wall-time budgets a run exceeded, reported but not gated", () => {
    expect(wallWarnings(measures({}), SCALE_BUDGETS)).toEqual([]);
    const warnings = wallWarnings(
      measures({
        totalMs: SCALE_BUDGETS.totalMs + 1,
        reloadMs: SCALE_BUDGETS.reloadMs + 1,
        answerMs: SCALE_BUDGETS.answerMs + 1,
      }),
      SCALE_BUDGETS,
    );
    expect(warnings).toHaveLength(3);
    expect(warnings[0]).toMatch(/^total /);
    expect(warnings[1]).toMatch(/^reload /);
    expect(warnings[2]).toBe(`answer ${SCALE_BUDGETS.answerMs + 1} ms`);
  });
});

describe("bestOf", () => {
  it("stops at the first attempt within budget", async () => {
    const seen: number[] = [];
    const result = await bestOf(3, async (i) => {
      seen.push(i);
      return measures({ cpuMs: i === 0 ? SCALE_BUDGETS.cpuMs + 1 : 10 });
    });
    expect(seen).toEqual([0, 1]);
    expect(result.measures.cpuMs).toBe(10);
    expect(result.attempts).toHaveLength(2);
  });

  it("fails when every attempt is over budget, listing each", async () => {
    let calls = 0;
    await expect(
      bestOf(3, async () => {
        calls++;
        return measures({ cpuMs: SCALE_BUDGETS.cpuMs * 2 });
      }),
    ).rejects.toThrow(/over budget in all 3 attempts/);
    expect(calls).toBe(3);
  });

  it("does not retry more work than budgeted: the counts are the same on every runner", async () => {
    let calls = 0;
    await expect(
      bestOf(3, async () => {
        calls++;
        return measures({ work: { ...newScaleWork(), writes: 10_000_000 } });
      }),
    ).rejects.toThrow(/writes 10000000 >/);
    expect(calls).toBe(1);
  });

  it("does not retry more work than budgeted in the answers phase either", async () => {
    let calls = 0;
    await expect(
      bestOf(3, async () => {
        calls++;
        const base = measures({});
        return measures({
          phaseWork: { ...base.phaseWork, answers: { ...newScaleWork(), reads: 10_000_000 } },
        });
      }),
    ).rejects.toThrow(/answers: reads 10000000 >/);
    expect(calls).toBe(1);
  });

  it("does not retry a failed check: a wrong result is not noise", async () => {
    let calls = 0;
    await expect(
      bestOf(3, async () => {
        calls++;
        throw new Error("the history holds 100000 entries: 5");
      }),
    ).rejects.toThrow(/history holds/);
    expect(calls).toBe(1);
  });
});
