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

  it("lets the commits waiting through, in order, only as far as the next slice holds them", async () => {
    let spent = 0;
    const pacer = new Pacer({ commits: 2, ms: 1_000 }, { onSpent: () => spent++ });
    pacer.admit();
    pacer.admit();
    const order: number[] = [];
    const waiting = [1, 2, 3, 4, 5].map((n) => pacer.admit()?.then(() => order.push(n)));
    expect(spent).toBe(1);
    pacer.begin();
    await Promise.all(waiting.slice(0, 2));
    expect(order).toEqual([1, 2]);
    // The rest wait for the slice after, asked for once the caller is done with this event.
    await Promise.resolve();
    expect(spent).toBe(2);
    expect(pacer.admit()).toBeInstanceOf(Promise);
    pacer.begin();
    await Promise.all(waiting.slice(2, 4));
    expect(order).toEqual([1, 2, 3, 4]);
    pacer.begin();
    await waiting[4];
    expect(order).toEqual([1, 2, 3, 4, 5]);
  });

  it("counts a work's cost in commits: one that does not fit what is left waits", async () => {
    const pacer = new Pacer({ commits: 10, ms: 1_000 });
    expect(pacer.admit(4)).toBeUndefined();
    expect(pacer.admit(6)).toBeUndefined();
    const waiting = pacer.admit(1);
    expect(waiting).toBeInstanceOf(Promise);
    pacer.begin();
    await waiting;
    // 1 counted in the new slice: 9 left
    expect(pacer.admit(9)).toBeUndefined();
    expect(pacer.admit()).toBeInstanceOf(Promise);
  });

  it("waits a cost above what is left for the next slice, and counts it there", async () => {
    const pacer = new Pacer({ commits: 10, ms: 1_000 });
    expect(pacer.admit(3)).toBeUndefined();
    const repack = pacer.admit(8);
    expect(repack).toBeInstanceOf(Promise);
    pacer.begin();
    await repack;
    expect(pacer.admit(2)).toBeUndefined();
    expect(pacer.admit()).toBeInstanceOf(Promise);
  });

  it("admits a cost above a whole slice at a slice's start only, alone", async () => {
    const pacer = new Pacer({ commits: 10, ms: 1_000 });
    // a fresh slice: nothing counted yet
    expect(pacer.admit(25)).toBeUndefined();
    expect(pacer.admit()).toBeInstanceOf(Promise);
    pacer.begin();
    expect(pacer.admit()).toBeUndefined();
    const big = pacer.admit(25);
    expect(big).toBeInstanceOf(Promise);
    pacer.begin();
    await big;
    expect(pacer.admit()).toBeInstanceOf(Promise);
  });

  it("lets the work waiting go on in the next slice only as far as it holds it, the rest after", async () => {
    let spent = 0;
    const pacer = new Pacer({ commits: 10, ms: 1_000 }, { onSpent: () => spent++ });
    expect(pacer.admit(10)).toBeUndefined();
    const order: string[] = [];
    const a = pacer.admit(8)?.then(() => order.push("a"));
    const b = pacer.admit(8)?.then(() => order.push("b"));
    const c = pacer.admit()?.then(() => order.push("c"));
    expect(spent).toBe(1);
    pacer.begin();
    await Promise.all([a, c]);
    // a fits; b does not after it and waits for the slice after, asked for; the commit goes on
    expect(order).toEqual(["a", "c"]);
    // asked for once the caller is done with the event that began the slice
    await Promise.resolve();
    expect(spent).toBe(2);
    expect(pacer.spent).toBe(true);
    pacer.begin();
    await b;
    expect(order).toEqual(["a", "c", "b"]);
    expect(pacer.admit(3)).toBeInstanceOf(Promise);
  });
});
