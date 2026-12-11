// A long run of many tests fails when it stops making progress, not when it is slow as a whole
// (test/progress-timeout.ts; statewalker-fsm#196: the OPFS Worker suite on a slow runner).
import { afterEach, describe, expect, it, vi } from "vitest";
import { progressTimeout } from "./progress-timeout.ts";

afterEach(() => vi.useRealTimers());

describe("progressTimeout", () => {
  it("does not fire while progress keeps coming, however long the whole run takes", () => {
    vi.useFakeTimers();
    const stalled = vi.fn();
    const timer = progressTimeout(1_000, stalled);
    for (let i = 0; i < 10; i++) {
      vi.advanceTimersByTime(900);
      timer.progress(`test ${i}`);
    }
    expect(stalled).not.toHaveBeenCalled();
    timer.stop();
  });

  it("fires once when no progress comes in time, naming the last one", () => {
    vi.useFakeTimers();
    const stalled = vi.fn();
    const timer = progressTimeout(1_000, stalled);
    timer.progress("first");
    vi.advanceTimersByTime(1_000);
    expect(stalled).toHaveBeenCalledTimes(1);
    expect(String(stalled.mock.calls[0][0])).toMatch(/no progress in 1000 ms after "first"/);
    vi.advanceTimersByTime(5_000);
    expect(stalled).toHaveBeenCalledTimes(1);
  });

  it("never fires once stopped", () => {
    vi.useFakeTimers();
    const stalled = vi.fn();
    progressTimeout(1_000, stalled).stop();
    vi.advanceTimersByTime(5_000);
    expect(stalled).not.toHaveBeenCalled();
  });
});
