import { describe, expect, it } from "vitest";
import { CelError, compileCel, evaluateCel } from "../../src/debug/index.ts";

const vars = {
  amount: 120,
  name: "Ada",
  tags: ["urgent", "new"],
  order: { items: [{ sku: "a" }, { sku: "b" }], paid: false, total: 12.5 },
  nothing: null,
};

describe("the CEL subset", () => {
  it.each([
    ["amount > 100", true],
    ["amount >= 121", false],
    ["amount == 120 && name == 'Ada'", true],
    ['name != "Ada" || order.paid', false],
    ["!order.paid", true],
    ["order.total < 13.0", true],
    ["order.items[1].sku == 'b'", true],
    ["order['total'] == 12.5", true],
    ["'urgent' in tags", true],
    ["'old' in tags", false],
    ["'paid' in order", true],
    ["size(tags) == 2", true],
    ["size(name) == 3", true],
    ["size(order) == 3", true],
    ["tags.size() == 2", true],
    ["nothing == null", true],
    ["true && !(false || amount <= 0)", true],
    ["-amount < 0", true],
    ["[1, 2] == [1, 2]", true],
    ["order.items[0] == {'sku': 'a'}", true],
    ["amount", 120],
    ["order.items[5]", undefined],
  ])("%s is %j", (expr, expected) => {
    expect(evaluateCel(expr, vars)).toEqual(expected);
  });

  it("short-circuits && and ||, so a guarded path never fails", () => {
    expect(evaluateCel("has(order.missing) && order.missing.x > 1", vars)).toBe(false);
    expect(evaluateCel("false && missing.deep.path", vars)).toBe(false);
    expect(evaluateCel("true || missing.deep.path", vars)).toBe(true);
  });

  it("reads a missing path as undefined, and has() tests presence", () => {
    expect(evaluateCel("missing", vars)).toBeUndefined();
    expect(evaluateCel("has(order.paid)", vars)).toBe(true);
    expect(evaluateCel("has(order.unknown)", vars)).toBe(false);
  });

  it("compiles once and evaluates against many contexts", () => {
    const check = compileCel("amount > limit");
    expect(check({ amount: 5, limit: 1 })).toBe(true);
    expect(check({ amount: 0, limit: 1 })).toBe(false);
  });

  it.each([
    ["amount >", "unexpected end"],
    ["amount = 1", "unexpected"],
    ["foo(1)", "unknown function"],
    ["a.b(", "unexpected"],
    ["'open", "unterminated string"],
    ["amount > 1 extra", "unexpected"],
  ])("refuses %j with a CelError", (expr, message) => {
    expect(() => compileCel(expr)).toThrow(CelError);
    expect(() => compileCel(expr)).toThrow(new RegExp(message));
  });

  it("refuses to compare across types instead of guessing", () => {
    expect(() => evaluateCel("name > 1", vars)).toThrow(CelError);
  });

  it("never reaches the prototype chain", () => {
    expect(evaluateCel("name.constructor", vars)).toBeUndefined();
    expect(evaluateCel("has(order.__proto__)", vars)).toBe(false);
  });
});
