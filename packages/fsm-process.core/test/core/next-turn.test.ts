// The next turn of the event loop (src/core/next-turn.ts; statewalker-fsm#272): the engine's
// evaluations of changed data wait for it, so the changes made in one turn are read once.
import { afterEach, describe, expect, it } from "vitest";
import { nextTurn } from "../../src/core/next-turn.ts";

/** Resolves once `n` chained promise jobs ran. */
async function jobs(n: number, done: string[]) {
  for (let i = 0; i < n; i++) await Promise.resolve();
  done.push("jobs");
}

const saved = (globalThis as { setImmediate?: unknown }).setImmediate;
afterEach(() => {
  (globalThis as { setImmediate?: unknown }).setImmediate = saved;
});

describe("nextTurn", () => {
  it("resolves after the promise jobs queued in this turn, however long their chain", async () => {
    const done: string[] = [];
    const turn = nextTurn().then(() => done.push("turn"));
    await Promise.all([jobs(1_000, done), turn]);
    expect(done).toEqual(["jobs", "turn"]);
  });

  it("does the same without setImmediate (browsers, workerd)", async () => {
    (globalThis as { setImmediate?: unknown }).setImmediate = undefined;
    const done: string[] = [];
    const turn = nextTurn().then(() => done.push("turn"));
    await Promise.all([jobs(1_000, done), turn]);
    expect(done).toEqual(["jobs", "turn"]);
  });
});
