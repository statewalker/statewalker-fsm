import { describe, expect, it } from "vitest";
import { TouchedCount } from "../../src/core/touched-count.ts";

describe("TouchedCount", () => {
  it("holds for none until an item that holds is touched", () => {
    const values = new Map([["a", false]]);
    const count = new TouchedCount<string>((k) => values.get(k) ?? false);
    expect(count.any()).toBe(false);
    count.touch("a");
    expect(count.any()).toBe(false);
    values.set("a", true);
    // Not touched since: the last read stands.
    expect(count.any()).toBe(false);
    count.touch("a");
    expect(count.any()).toBe(true);
  });

  it("holds while any touched item holds, and stops once the last one no longer does", () => {
    const values = new Map([
      ["a", true],
      ["b", true],
    ]);
    const count = new TouchedCount<string>((k) => values.get(k) ?? false);
    count.touch("a");
    count.touch("b");
    expect(count.any()).toBe(true);
    values.set("a", false);
    count.touch("a");
    expect(count.any()).toBe(true);
    values.set("b", false);
    count.touch("b");
    expect(count.any()).toBe(false);
  });

  it("looks at each touched item once per read, however often it was touched", () => {
    let looks = 0;
    const count = new TouchedCount<string>(() => {
      looks++;
      return true;
    });
    for (let i = 0; i < 5; i++) count.touch("a");
    count.touch("b");
    expect(count.any()).toBe(true);
    expect(looks).toBe(2);
    expect(count.any()).toBe(true);
    expect(looks).toBe(2);
  });
});
