import { describe, expect, it } from "vitest";
import { localEvaluator, TriggerEngine } from "../engine.ts";
import { memoryKv } from "../kv.ts";
import { readEvents } from "../trigger-records.ts";
import { triggers } from "../sample.ts";

function setup(strategy: "deps" | "all" = "deps") {
  const kv = memoryKv();
  let time = 1_000_000;
  const alarms: (number | undefined)[] = [];
  const events: string[] = [];
  const make = () =>
    new TriggerEngine({
      kv,
      evaluator: localEvaluator(triggers),
      now: () => time,
      setAlarm: (t) => alarms.push(t),
      onEvent: (e) => events.push(`${e.id}:${e.proposal.event}`),
      strategy,
    });
  return { kv, make, events, alarms, advance: (ms: number) => (time += ms), now: () => time };
}

describe("observation triggers", () => {
  for (const mode of ["T", "D"]) {
    it(`${mode}: a form submission fires, an unrelated write does not re-evaluate`, async () => {
      const s = setup();
      const e = s.make();
      await e.arm("1:Approve", 1, [`Approve.${mode}`]);
      expect(e.stats.evaluations).toBe(1);
      await e.write([{ key: "var:unrelated", value: 1 }]);
      expect(e.stats.evaluations).toBe(1);
      await e.write([{ key: "form:approve", value: { submitted: true } }]);
      expect(s.events).toEqual([`1:Approve#0:approved`]);
      expect(e.size).toBe(0);
    });
    it(`${mode}: a deeper variable path follows the top-level write`, async () => {
      const s = setup();
      const e = s.make();
      await e.arm("1.1:Work", 1, [`Work1.${mode}`]);
      await e.write([{ key: "var:c1", value: { progress: 0.5 } }]);
      expect(s.events).toEqual([]);
      await e.write([{ key: "var:c1", value: { progress: 1, done: true } }]);
      expect(s.events).toEqual([`1.1:Work#0:done`]);
    });
  }

  it("declared: a read outside the watches fails loudly", async () => {
    const s = setup();
    await expect(s.make().arm("1:X", 1, ["Sloppy"])).rejects.toThrow(/outside the declared/);
  });
});

describe("re-arming after a reload (memory store, new engine)", () => {
  it("a subscription sees a file added while unloaded; a file there at entry is not an event", async () => {
    const s = setup();
    await s.kv.batch([{ key: "file:/inbox/old.txt", value: "x" }]);
    await s.make().arm("1:Collect", 1, ["Inbox"]);
    expect(s.events).toEqual([]);
    // Unloaded: an outside writer drops a file straight into the store.
    await s.kv.batch([{ key: "file:/inbox/new.txt", value: "y" }]);
    const reloaded = s.make();
    await reloaded.load();
    expect(s.events).toEqual(["1:Collect#0:fileArrived"]);
    const [ev] = await readEvents(s.kv);
    expect(ev.proposal.facts).toEqual({ name: "new.txt", path: "/inbox/new.txt" });
  });

  it("a removal while unloaded is seen too", async () => {
    const s = setup();
    await s.kv.batch([{ key: "file:/inbox/a.txt", value: "x" }]);
    await s.make().arm("1:Collect", 1, ["Inbox"]);
    await s.kv.batch([{ key: "file:/inbox/a.txt" }]);
    await s.make().load();
    expect(s.events).toEqual(["1:Collect#0:fileGone"]);
  });

  it("an observation needs no cursor: the file is there after reload", async () => {
    const s = setup();
    await s.make().arm("1:Wait", 1, ["Ready.T"]);
    await s.kv.batch([{ key: "file:/ready.txt", value: "ok" }]);
    await s.make().load();
    expect(s.events).toEqual(["1:Wait#0:ready"]);
  });
});

describe("timers are observations of the clock", () => {
  it("after: no stored timer, the wake-up time comes back from evaluating", async () => {
    const s = setup();
    await s.make().arm("1:Nap", 1, ["after:5s"]);
    expect(s.alarms.at(-1)).toBe(s.now() + 5000);
    s.advance(6000); // unloaded past the time
    const e = s.make();
    await e.load();
    expect(s.events).toEqual(["1:Nap#0:done"]);
    expect(s.alarms.at(-1)).toBeUndefined();
  });

  it("at: follows its variable (moving the deadline re-arms the alarm)", async () => {
    const s = setup();
    const e = s.make();
    await e.arm("1:Due", 1, ["at:deadline"], [{ key: "var:deadline", value: s.now() + 60_000 }]);
    expect(s.alarms.at(-1)).toBe(s.now() + 60_000);
    await e.write([{ key: "var:deadline", value: s.now() + 10_000 }]);
    expect(s.alarms.at(-1)).toBe(s.now() + 10_000);
    s.advance(10_000);
    await e.tick();
    expect(s.events).toEqual(["1:Due#0:late"]);
  });

  it("several triggers on one leaf: the first event leaves it, the others are disarmed", async () => {
    const s = setup();
    const e = s.make();
    await e.arm("1:Collect", 1, ["Approve.D", "after:1h"]);
    expect(e.size).toBe(2);
    s.advance(3_600_000);
    await e.tick();
    expect(s.events).toEqual(["1:Collect#1:timedOut"]);
    expect(e.size).toBe(0);
  });
});

it("an observation of a file in the root folder (declared): fires when it appears", async () => {
  const s = setup();
  const e = s.make();
  await e.arm("1:Wait", 1, ["Ready.D"]);
  await e.write([{ key: "file:/other.txt", value: "x" }]);
  expect(s.events).toEqual([]);
  await e.write([{ key: "file:/ready.txt", value: "x" }]);
  expect(s.events).toEqual(["1:Wait#0:ready"]);
});
