// The pacer (statewalker-fsm#226): an engine's commits run in slices, so a host whose events have
// a CPU limit (a Durable Object on workerd) ends an event once its slice is spent and goes on in
// the next one.
import { describe, expect, it } from "vitest";
import { Pacer } from "../../src/core/pacer.ts";

describe("Pacer", () => {
  it("admits the commits of a slice at once, then waits for the next slice", async () => {
    let spent = 0;
    const pacer = new Pacer({ commits: 2, ms: 1_000 }, { onSpent: () => spent++ });
    expect(pacer.admit()).toBeUndefined();
    expect(pacer.admit()).toBeUndefined();
    const waiting = pacer.admit();
    expect(waiting).toBeInstanceOf(Promise);
    expect(spent).toBe(1);
    let admitted = false;
    void waiting?.then(() => {
      admitted = true;
    });
    await Promise.resolve();
    expect(admitted).toBe(false);
    pacer.begin();
    await waiting;
    expect(admitted).toBe(true);
    // The admitted one counts in the new slice.
    expect(pacer.admit()).toBeUndefined();
    expect(pacer.admit()).toBeInstanceOf(Promise);
    expect(spent).toBe(2);
  });

  it("spends a slice once its time is up, whatever its commits", () => {
    let now = 0;
    const pacer = new Pacer({ commits: 1_000, ms: 50 }, { now: () => now });
    expect(pacer.admit()).toBeUndefined();
    now = 49;
    expect(pacer.admit()).toBeUndefined();
    now = 50;
    expect(pacer.admit()).toBeInstanceOf(Promise);
    pacer.begin();
    expect(pacer.admit()).toBeUndefined();
  });

  it("reports a spent slice once, however many commits wait", () => {
    let spent = 0;
    const pacer = new Pacer({ commits: 1, ms: 1_000 }, { onSpent: () => spent++ });
    pacer.admit();
    pacer.admit();
    pacer.admit();
    expect(spent).toBe(1);
    expect(pacer.spent).toBe(true);
  });

  it("lets every waiting commit through when the next slice begins, in order", async () => {
    const pacer = new Pacer({ commits: 1, ms: 1_000 });
    pacer.admit();
    const order: number[] = [];
    const a = pacer.admit()?.then(() => order.push(1));
    const b = pacer.admit()?.then(() => order.push(2));
    pacer.begin();
    await Promise.all([a, b]);
    expect(order).toEqual([1, 2]);
  });
});
