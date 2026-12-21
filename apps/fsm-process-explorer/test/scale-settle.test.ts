// The scale tests' settle step (statewalker-fsm#264): probes until enough fast answers in a row,
// or gives up at its cap.
import { describe, expect, it } from "vitest";
import { settle } from "./scale/settle.ts";

const probes = (times: number[]) => {
  let i = 0;
  return async () => times[Math.min(i++, times.length - 1)];
};

describe("settle", () => {
  it("waits for enough fast probes in a row", async () => {
    const result = await settle(probes([1500, 20, 900, 20, 20, 20]), {
      fastMs: 200,
      times: 2,
      pauseMs: 0,
    });
    expect(result).toEqual({ settled: true, probes: [1500, 20, 900, 20, 20] });
  });

  it("gives up at its cap", async () => {
    const result = await settle(probes([1500]), { fastMs: 200, pauseMs: 5, capMs: 30 });
    expect(result.settled).toBe(false);
    expect(result.probes.length).toBeGreaterThan(1);
  });
});
