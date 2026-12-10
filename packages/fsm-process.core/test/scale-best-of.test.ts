// The scale budgets measured as the best of a few attempts (test/scale/best-of.ts): runner noise
// alone put the same code between 21 s and 61 s on CI against a 60 s budget (statewalker/statewalker-root#669).
import { describe, expect, it } from "vitest";
import { overBudget, type ScaleMeasures } from "../src/conformance/index.ts";
import { SCALE_BUDGETS } from "../src/core/index.ts";
import { bestOf } from "./scale/best-of.ts";

const measures = (over: Partial<ScaleMeasures>): ScaleMeasures => ({
  size: { children: 1, waiting: 1, entries: 1 },
  totalMs: 1,
  reloadMs: 1,
  nextEntriesMs: 1,
  nextEntries: 1,
  entries: 1,
  phasesMs: { spread: 0, answers: 0, loop: 0 },
  heldWaiting: 0,
  heldReloaded: 0,
  ...over,
});

describe("overBudget", () => {
  it("names every timing budget a run exceeded", () => {
    expect(overBudget(measures({}), SCALE_BUDGETS)).toEqual([]);
    const over = overBudget(
      measures({ totalMs: SCALE_BUDGETS.totalMs + 1, reloadMs: SCALE_BUDGETS.reloadMs + 1 }),
      SCALE_BUDGETS,
    );
    expect(over).toHaveLength(2);
    expect(over[0]).toMatch(/^total /);
    expect(over[1]).toMatch(/^reload /);
  });
});

describe("bestOf", () => {
  it("stops at the first attempt within budget", async () => {
    const seen: number[] = [];
    const result = await bestOf(3, async (i) => {
      seen.push(i);
      return measures({ totalMs: i === 0 ? SCALE_BUDGETS.totalMs + 1 : 10 });
    });
    expect(seen).toEqual([0, 1]);
    expect(result.measures.totalMs).toBe(10);
    expect(result.attempts).toHaveLength(2);
  });

  it("fails when every attempt is over budget, listing each", async () => {
    let calls = 0;
    await expect(
      bestOf(3, async () => {
        calls++;
        return measures({ totalMs: SCALE_BUDGETS.totalMs * 2 });
      }),
    ).rejects.toThrow(/over budget in all 3 attempts/);
    expect(calls).toBe(3);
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
