import { describe, expect, it } from "vitest";
import { manualClock } from "../../src/core/index.ts";
import { createStamper, stampTime } from "../../src/history/index.ts";

describe("stamps", () => {
  it("are the UTC time of writing and a counter within the millisecond", () => {
    const clock = manualClock(Date.UTC(2026, 11, 10, 8, 16, 8, 123));
    const stamp = createStamper(clock);
    expect(stamp()).toBe("20261210T081608123Z-000000");
    expect(stamp()).toBe("20261210T081608123Z-000001");
    clock.advance(1);
    expect(stamp()).toBe("20261210T081608124Z-000000");
  });

  it("stay unique and ordered when the clock goes backwards", () => {
    let now = Date.UTC(2026, 0, 1);
    const stamp = createStamper({ now: () => now });
    const a = stamp();
    now -= 10_000;
    const b = stamp();
    expect(b > a).toBe(true);
    expect(stampTime(b)).toBe(stampTime(a));
  });

  it("move to the next millisecond when the counter overflows", () => {
    const stamp = createStamper({ now: () => 0 }, { start: "19700101T000000000Z-999999" });
    expect(stamp()).toBe("19700101T000000001Z-000000");
  });

  it("sort as text in the order they were made", () => {
    const clock = manualClock(Date.UTC(2026, 0, 1));
    const stamp = createStamper(clock);
    const made: string[] = [];
    for (let i = 0; i < 50; i++) {
      made.push(stamp());
      if (i % 7 === 0) clock.advance(1);
    }
    expect([...made].sort()).toEqual(made);
    expect(new Set(made).size).toBe(made.length);
  });
});
