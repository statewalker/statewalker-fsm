// The alarm clock of a Durable Object (statewalker-fsm#226): the object's one storage alarm is
// shared by the engine's timers and the object's own wake-ups (its next slice of a long run).
import { describe, expect, it } from "vitest";
import { alarmClock } from "../../src/durable-object/clock.ts";
import { eventPacer } from "../../src/durable-object/slice.ts";

function fakeStorage() {
  const calls: Array<number | "delete"> = [];
  let alarm: number | null = null;
  return {
    calls,
    alarm: () => alarm,
    storage: {
      async setAlarm(at: number | Date) {
        alarm = Number(at);
        calls.push(alarm);
      },
      async deleteAlarm() {
        alarm = null;
        calls.push("delete");
      },
    },
  };
}
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("alarmClock", () => {
  it("wakes the object soon, before the engine's next timer, and keeps that timer", async () => {
    const s = fakeStorage();
    let now = 1_000;
    const clock = alarmClock(s.storage, { now: () => now });
    clock.setAlarm(5_000);
    clock.wakeSoon();
    await flush();
    expect(s.alarm()).toBe(1_000);
    // The wake-up's alarm comes: the engine's timer is armed again.
    now = 1_010;
    clock.fire();
    await flush();
    expect(s.alarm()).toBe(5_000);
  });

  it("lets the engine move its timer while a wake-up is pending, and clears it after", async () => {
    const s = fakeStorage();
    const clock = alarmClock(s.storage, { now: () => 1_000 });
    clock.wakeSoon();
    clock.setAlarm(3_000);
    await flush();
    expect(s.alarm()).toBe(1_000);
    clock.setAlarm(undefined);
    await flush();
    expect(s.alarm()).toBe(1_000);
    clock.fire();
    await flush();
    expect(s.alarm()).toBe(null);
  });

  it("wakes the object at a time asked, the earlier of it and the engine's timer (statewalker-fsm#492)", async () => {
    const s = fakeStorage();
    let now = 1_000;
    const clock = alarmClock(s.storage, { now: () => now });
    clock.setAlarm(9_000);
    clock.wakeAt(4_000);
    clock.wakeAt(6_000);
    await flush();
    expect(s.alarm()).toBe(4_000);
    // An alarm before it (the engine's timer moved earlier) keeps the wake asked.
    clock.setAlarm(2_000);
    now = 2_000;
    clock.fire();
    await flush();
    expect(s.alarm()).toBe(2_000);
    clock.setAlarm(9_000);
    await flush();
    expect(s.alarm()).toBe(4_000);
    // Its alarm comes: the engine's timer is armed again.
    now = 4_000;
    clock.fire();
    await flush();
    expect(s.alarm()).toBe(9_000);
  });

  it("runs the engine's alarm handlers when the alarm comes", () => {
    const s = fakeStorage();
    const clock = alarmClock(s.storage, { now: () => 0 });
    let fired = 0;
    clock.onAlarm(() => fired++);
    clock.wakeSoon();
    clock.fire();
    expect(fired).toBe(1);
  });

  it("sets the engine's timers as before when nothing else wakes the object", async () => {
    const s = fakeStorage();
    const clock = alarmClock(s.storage, { now: () => 0 });
    clock.setAlarm(7_000);
    clock.setAlarm(undefined);
    await flush();
    expect(s.calls).toEqual([7_000, "delete"]);
  });

  it("is woken again when an alarm's new slice leaves work waiting (a repack, statewalker-fsm#414)", async () => {
    const s = fakeStorage();
    const now = 1_000;
    const clock = alarmClock(s.storage, { now: () => now });
    const pacer = eventPacer(clock, { commits: 10, ms: 60_000 });
    expect(pacer.admit(10)).toBeUndefined();
    void pacer.admit(8);
    const repack = pacer.admit(8);
    await flush();
    expect(s.alarm()).toBe(1_000);
    // The alarm's event, as the objects handle it: the new slice, then the clock fires.
    pacer.begin();
    clock.fire();
    await flush();
    // The second repack stays for the slice after: the object is woken for it.
    expect(s.alarm()).toBe(1_000);
    pacer.begin();
    clock.fire();
    await repack;
  });
});
