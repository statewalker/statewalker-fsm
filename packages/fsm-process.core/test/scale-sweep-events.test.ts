// The workerd sweep's events (test/scale/sweep/events.ts, statewalker-fsm#295): a Durable Object
// carries one slice of a run per event, so the sweep's workerd point drives the harness's scenario
// one event at a time, under the engines' pacer, and measures each event. Here on Node's run
// store, with a slice small enough for several events.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { runShape } from "../src/conformance/index.ts";
import type { Pacer } from "../src/core/index.ts";
import { EVENT_SLICE } from "../src/durable-object/index.ts";
import { nodeBundler, nodeRunStore } from "../src/node/index.ts";
import { eventsOf, SWEEP_SLICE } from "./scale/sweep/events.ts";

const dirs: string[] = [];
afterEach(async () => {
  for (const dir of dirs.splice(0)) {
    await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

/** Drives `events` to its end: how many events it took, and its value. */
async function drive<T>(events: ReturnType<typeof eventsOf<T>>) {
  for (let count = 1; ; count++) {
    const outcome = await events.next();
    if (outcome.done) return { count, value: outcome.value };
  }
}

describe("a scenario driven one event at a time", () => {
  it("slices as an object does in production by default: by commits, not by the clock", () => {
    // Local workerd's clock advances during CPU work; in production it stops, so only the commit
    // count ends a slice of pure CPU (durable-object/slice.ts).
    expect(SWEEP_SLICE).toEqual({ commits: EVENT_SLICE.commits, ms: Number.POSITIVE_INFINITY });
  });

  it("ends no event on the clock with its default slice", async () => {
    let now = 0;
    const realNow = Date.now;
    Date.now = () => now;
    try {
      const events = eventsOf(undefined, async (pacer: Pacer) => {
        for (let i = 0; i < 3; i++) {
          now += 60_000;
          await pacer.admit();
        }
        return "done";
      });
      expect(await events.next()).toEqual({ done: true, value: "done" });
    } finally {
      Date.now = realNow;
    }
  });

  it("ends an event once its slice is spent, and begins the next slice at the next event", async () => {
    let commits = 0;
    const log: string[] = [];
    const events = eventsOf({ commits: 3, ms: 60_000 }, async (pacer: Pacer) => {
      for (let i = 0; i < 7; i++) {
        await pacer.admit();
        commits++;
        log.push(`commit ${i}`);
      }
      return "done";
    });
    expect(await events.next()).toEqual({ done: false });
    expect(commits).toBe(3);
    expect(await events.next()).toEqual({ done: false });
    expect(commits).toBe(6);
    expect(await events.next()).toEqual({ done: true, value: "done" });
    expect(commits).toBe(7);
  });

  it("ends in the event the scenario fails in, with its error", async () => {
    const events = eventsOf({ commits: 1, ms: 60_000 }, async (pacer: Pacer) => {
      await pacer.admit();
      await pacer.admit();
      throw new Error("a check failed");
    });
    expect(await events.next()).toEqual({ done: false });
    await expect(events.next()).rejects.toThrow("a check failed");
  });

  it("refuses an event after the scenario's end", async () => {
    const events = eventsOf({ commits: 1, ms: 60_000 }, async () => 1);
    expect(await events.next()).toEqual({ done: true, value: 1 });
    await expect(events.next()).rejects.toThrow(/ended/);
  });

  it("runs the harness's scenario under the engines' pacer, over several events", async () => {
    const dir = await mkdtemp(join(tmpdir(), "fsm-sweep-events-"));
    dirs.push(dir);
    const shape = { entries: 250, width: 4, depth: 1, waiting: 2 };
    const { count, value: m } = await drive(
      eventsOf({ commits: 5, ms: 60_000 }, (pacer) =>
        runShape({ bundler: nodeBundler(), runStore: () => nodeRunStore(dir), pacer }, shape),
      ),
    );
    // Every commit of the run is paced (a commit carries a run's steps since the last one): 5 per event.
    expect(count).toBeGreaterThan(2);
    expect(m.entries).toBeGreaterThanOrEqual(250);
    expect(m.answered).toBe(2);
    expect(m.instances).toBe(5);
  });
});
