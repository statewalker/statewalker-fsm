// The earliest of many times, kept as they change one by one (statewalker-fsm#224).
import { describe, expect, it } from "vitest";
import { Earliest } from "../../src/core/earliest.ts";

describe("Earliest", () => {
  it("follows the earliest time as keys change, rescanning only when the earliest moves later", () => {
    const e = new Earliest<string>();
    expect(e.at()).toBeUndefined();
    e.set("a", 30);
    e.set("b", 10);
    e.set("c", 20);
    expect(e.at()).toBe(10);
    e.set("c", 5);
    expect(e.at()).toBe(5);
    e.set("c", undefined);
    expect(e.at()).toBe(10);
    e.set("b", 40);
    expect(e.at()).toBe(30);
    e.delete("a");
    expect(e.at()).toBe(40);
    e.delete("b");
    expect(e.at()).toBeUndefined();
  });

  it("recomputes a key only when it is marked changed", () => {
    const e = new Earliest<string>();
    const times: Record<string, number | undefined> = { a: 10, b: 20 };
    let computed = 0;
    const of = (k: string) => {
      computed++;
      return times[k];
    };
    e.changed("a");
    e.changed("b");
    expect(e.at(of)).toBe(10);
    expect(computed).toBe(2);
    expect(e.at(of)).toBe(10);
    expect(computed).toBe(2);
    times.a = 50;
    e.changed("a");
    expect(e.at(of)).toBe(20);
    expect(computed).toBe(3);
  });
});
