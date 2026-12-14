// Timers: `after` and `at` timers wake the run at their time from the visit's entry, through the
// clock's one alarm; they are clock observations, recomputed from the visits and never stored in
// the snapshot; a leaf's `timeout`; request deadlines.
import { describe, expect, it, vi } from "vitest";
import { Forms } from "../../src/core/forms.ts";
import { type AccessPolicy, type ManualClock, manualClock } from "../../src/core/index.ts";
import { Instance } from "../../src/core/instance.ts";
import { engineFor, library, T0, until, user } from "../helpers.ts";

const MIN = 60_000;
const everyone: AccessPolicy = { can: () => true, hasRole: () => false };

/** `Wait` waits for `done` (forced) or its `after` timer's `late`. */
function waitLibrary(wait: Record<string, unknown> = { after: { "30m": "late" } }) {
  return library(
    [{ key: "Wait", events: { late: "Too late.", done: "Done in time." }, ...wait }],
    [
      ["", "*", "Wait"],
      ["Wait", "late", ""],
      ["Wait", "done", ""],
    ],
    { "triggers/wait.ts": `export const Wait = { watch: [], observe: () => undefined };\n` },
  );
}

describe("after timers", () => {
  it("wake the run at their time, are not stored in the snapshot, and fire as a timer step", async () => {
    const { engine, hash, clock, steps } = await engineFor(waitLibrary());
    const run = await engine.start({ process: hash, actor: user });
    await until(() => clock.alarm === T0 + 30 * MIN);
    const [snapshot] = run.snapshot();
    expect("timers" in snapshot).toBe(false);
    expect(snapshot.triggers).toEqual([
      { state: "P", visit: 1, enteredAt: T0 },
      { state: "Wait", visit: 1, enteredAt: T0, armed: true },
    ]);
    clock.advance(29 * MIN);
    await new Promise((r) => setTimeout(r, 5));
    expect(steps).toEqual([]);
    clock.advance(2 * MIN);
    expect(await run.finished).toEqual({ status: "completed", event: "late" });
    expect(steps).toMatchObject([
      {
        event: "late",
        source: "timer",
        facts: { timer: "Wait/after/30m", fireAt: T0 + 30 * MIN, firedAt: T0 + 31 * MIN },
      },
    ]);
    expect(clock.alarm).toBeUndefined();
  });

  it("are dropped when their state exits", async () => {
    const { engine, hash, clock } = await engineFor(waitLibrary());
    const run = await engine.start({ process: hash, actor: user });
    await run.control.force("done", { actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
    expect(clock.alarm).toBeUndefined();
  });

  it("arm the one alarm for the earliest, and a paused run holds a timer that comes due", async () => {
    const files = library(
      [
        {
          key: "Outer",
          after: { "10m": "early" },
          events: { early: "The outer timer.", late: "The inner timer." },
          transitions: [
            ["", "*", "Wait"],
            ["Wait", "late", ""],
          ],
          states: [
            {
              key: "Wait",
              description: "Wait.",
              outcome: "Waited.",
              after: { "1h": "late" },
              events: { late: "The inner timer." },
            },
          ],
        },
      ],
      [
        ["", "*", "Outer"],
        ["Outer", "early", ""],
        ["Outer", "late", ""],
      ],
      { "triggers/wait.ts": `export const Wait = { watch: [], observe: () => undefined };\n` },
    );
    const { engine, hash, clock, steps } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user });
    await until(() => clock.alarm === T0 + 10 * MIN);
    expect("timers" in run.snapshot()[0]).toBe(false);
    run.control.hold();
    clock.advance(10 * MIN);
    await until(() => run.control.held.length === 1);
    expect(run.control.held).toMatchObject([{ instance: "root", event: "early" }]);
    expect(steps).toEqual([]);
    run.control.release();
    expect(await run.finished).toEqual({ status: "completed", event: "early" });
  });
});

describe("at timers", () => {
  const atLibrary = () => waitLibrary({ at: { "order.due": "late" } });

  it("fire at a date held in the variables (a time or an ISO date)", async () => {
    for (const due of [T0 + 5 * MIN, new Date(T0 + 5 * MIN).toISOString()]) {
      const { engine, hash, clock, steps } = await engineFor(atLibrary());
      const run = await engine.start({
        process: hash,
        actor: user,
        parameters: { order: { due } },
      });
      await until(() => clock.alarm === T0 + 5 * MIN);
      clock.advance(5 * MIN);
      expect(await run.finished).toEqual({ status: "completed", event: "late" });
      expect(steps[0]).toMatchObject({
        source: "timer",
        facts: { timer: "Wait/at/order.due", fireAt: T0 + 5 * MIN },
      });
    }
  });

  it("are not armed without a date, and fail the visit with one that is not a date", async () => {
    const absent = await engineFor(atLibrary());
    const run = await absent.engine.start({ process: absent.hash, actor: user });
    await until(() => run.snapshot()[0].triggers?.[1]?.armed === true);
    expect(absent.clock.alarm).toBeUndefined();
    expect(run.activePath()).toEqual(["P", "Wait"]);

    const bad = await engineFor(atLibrary());
    const failing = await bad.engine.start({
      process: bad.hash,
      actor: user,
      parameters: { order: { due: "soon" } },
    });
    expect(await failing.finished).toEqual({ status: "failed", event: "failed" });
    expect(bad.steps[0].facts).toMatchObject({ check: "timer" });
  });
});

describe("a leaf's timeout", () => {
  const slowLibrary = (routed: boolean) =>
    library(
      [
        {
          key: "Work",
          timeout: "5m",
          events: { done: "Done." },
          outputs: { variables: [{ name: "aborted", required: false }] },
        },
        ...(routed ? [{ key: "Slow", events: { noted: "Noted." } }] : []),
      ],
      [
        ["", "*", "Work"],
        ["Work", "done", ""],
        ...(routed
          ? ([
              ["Work", "timedOut", "Slow"],
              ["Slow", "noted", ""],
            ] as [string, string, string][])
          : []),
        ["*", "failed", ""],
      ],
      {
        // Work's handler never finishes; its exit handler runs when the timeout leaves it.
        "handlers/main/work.ts": `export async function Work(ctx: any) {\n  await new Promise(() => {});\n}\n`,
        "exits/work.ts": `export function Work(ctx: any) {\n  ctx.variables.aborted = true;\n}\n`,
        "triggers/work.ts": [
          `export const Work = { watch: [], observe: () => undefined };`,
          ...(routed ? [`export const Slow = { watch: [], observe: () => "noted" };`] : []),
          ``,
        ].join("\n"),
      },
    );

  it("runs the exit handler and, unrouted, fails the step check", async () => {
    const { engine, hash, clock, steps } = await engineFor(slowLibrary(false));
    const run = await engine.start({ process: hash, actor: user });
    clock.advance(5 * MIN);
    expect(await run.finished).toEqual({ status: "failed", event: "failed" });
    expect(steps[0]).toMatchObject({
      event: "failed",
      source: "check",
      facts: { check: "timeout", timer: "Work/timeout", fireAt: T0 + 5 * MIN },
    });
    expect(run.snapshot()[0].variables.aborted).toBe(true);
  });

  it("fires timedOut, which the chart may route", async () => {
    const { engine, hash, clock, steps } = await engineFor(slowLibrary(true));
    const run = await engine.start({ process: hash, actor: user });
    clock.advance(5 * MIN);
    expect(await run.finished).toEqual({ status: "completed", event: "noted" });
    expect(steps.map((s) => [s.event, s.source])).toEqual([
      ["timedOut", "timer"],
      ["noted", "trigger"],
    ]);
  });

  // A trigger that blocks the thread past the deadline: the clock moves, the alarm cannot fire
  // (statewalker-fsm#113). The trigger stands in for the blocking loop by moving a stalled clock.
  const blockingLibrary = (routed: boolean, blockMs: number) =>
    library(
      [
        { key: "Work", timeout: "5m", events: { done: "Done." } },
        ...(routed ? [{ key: "Slow", events: { noted: "Noted." } }] : []),
      ],
      [
        ["", "*", "Work"],
        ["Work", "done", ""],
        ...(routed
          ? ([
              ["Work", "timedOut", "Slow"],
              ["Slow", "noted", ""],
            ] as [string, string, string][])
          : []),
        ["*", "failed", ""],
      ],
      {
        "triggers/work.ts": [
          `export const Work = { watch: [], observe: () => {`,
          `  (globalThis as any).__blockFor(${blockMs});`,
          `  return "done";`,
          `} };`,
          ...(routed ? [`export const Slow = { watch: [], observe: () => "noted" };`] : []),
          ``,
        ].join("\n"),
      },
    );
  /** A manual clock whose time also moves while its alarm cannot fire: a blocked thread. */
  const stalledClock = (): ManualClock => {
    const base = manualClock(T0);
    let blocked = 0;
    (globalThis as { __blockFor?: (ms: number) => void }).__blockFor = (ms) => {
      blocked += ms;
    };
    return { ...base, now: () => base.now() + blocked };
  };

  it("refuses a proposal made after the deadline as a timeout (#113)", async () => {
    const { engine, hash, steps, dropped } = await engineFor(blockingLibrary(false, 6 * MIN), {
      clock: stalledClock(),
    });
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "failed", event: "failed" });
    expect(steps).toHaveLength(1);
    expect(steps[0]).toMatchObject({
      event: "failed",
      source: "check",
      facts: {
        check: "timeout",
        timer: "Work/timeout",
        fireAt: T0 + 5 * MIN,
        firedAt: T0 + 6 * MIN,
      },
    });
    await until(() => dropped.length > 0);
    expect(dropped.map((d) => d.event)).toEqual(["done"]);
  });

  it("turns a late proposal into timedOut, which the chart may route (#113)", async () => {
    const { engine, hash, steps } = await engineFor(blockingLibrary(true, 6 * MIN), {
      clock: stalledClock(),
    });
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "noted" });
    expect(steps.map((s) => [s.event, s.source])).toEqual([
      ["timedOut", "timer"],
      ["noted", "trigger"],
    ]);
  });

  it("fires the visit's earlier overdue timers first, in fireAt order (#113)", async () => {
    const files = library(
      [
        {
          key: "Work",
          timeout: "5m",
          after: { "1m": "ping" },
          events: { done: "Done.", ping: "Pinged." },
        },
        { key: "Pinged", events: { noted: "Noted." } },
      ],
      [
        ["", "*", "Work"],
        ["Work", "done", ""],
        ["Work", "ping", "Pinged"],
        ["Pinged", "noted", ""],
        ["*", "failed", ""],
      ],
      {
        "triggers/work.ts": [
          `export const Work = { watch: [], observe: () => {`,
          `  (globalThis as any).__blockFor(${6 * MIN});`,
          `  return "done";`,
          `} };`,
          `export const Pinged = { watch: [], observe: () => "noted" };`,
          ``,
        ].join("\n"),
      },
    );
    const { engine, hash, steps } = await engineFor(files, { clock: stalledClock() });
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "noted" });
    expect(steps.map((s) => [s.event, s.source])).toEqual([
      ["ping", "timer"],
      ["noted", "trigger"],
    ]);
  });

  it("commits a proposal made before the deadline", async () => {
    const { engine, hash, steps } = await engineFor(blockingLibrary(false, 4 * MIN), {
      clock: stalledClock(),
    });
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
    expect(steps.map((s) => [s.event, s.source])).toEqual([["done", "trigger"]]);
  });
});

describe("request deadlines", () => {
  const askLibrary = (ask: Record<string, unknown>) =>
    library(
      [
        {
          key: "Review",
          events: { approve: "Approved.", reject: "Rejected.", expired: "Nobody answered." },
          asks: { ok: { kind: "approval", message: "Approve?", deadline: "1h", ...ask } },
          outputs: { variables: [{ name: "decision" }] },
        },
      ],
      [
        ["", "*", "Review"],
        ["Review", "approve", ""],
        ["Review", "reject", ""],
        ["Review", "expired", ""],
      ],
      {
        "handlers/main/review.ts": `export function Review(ctx: any) {\n  ctx.form("ok");\n}\n`,
        // An expired form moves the run on as `expired`; an answer, the deadline's default
        // included, as its decision.
        "triggers/review.ts": [
          `export const Review = { watch: ["form:ok"], observe: (d: any) => {`,
          `  const f = d.get("form:ok");`,
          `  if (f?.status === "expired") return { event: "expired", assign: { decision: "expired", status: f.status } };`,
          `  if (f?.status !== "answered") return undefined;`,
          `  const decision = f.answer.value.decision;`,
          `  return { event: decision, assign: { decision, by: f.answeredBy } };`,
          `} };`,
          ``,
        ].join("\n"),
      },
    );

  it("open with the deadline, and expire the request when it passes", async () => {
    const { engine, hash, clock } = await engineFor(askLibrary({}), { policy: everyone });
    const run = await engine.start({ process: hash, actor: user });
    const data = engine.data(run.id);
    await until(() => (data?.list().length ?? 0) === 1);
    const record = data?.list()[0].record;
    expect(record?.type === "request" && record.request).toMatchObject({
      status: "open",
      deadline: T0 + 60 * MIN,
      onExpiry: "expire",
    });
    await until(() => clock.alarm === T0 + 60 * MIN);
    expect("timers" in run.snapshot()[0]).toBe(false);
    const changes: string[] = [];
    engine.bus.on("state.data", (e) => {
      changes.push(`${e.change}:${e.record.type === "request" ? e.record.request.status : ""}`);
    });
    clock.advance(60 * MIN);
    expect(await run.finished).toEqual({ status: "completed", event: "expired" });
    expect(changes).toEqual(["expired:expired"]);
    expect(run.snapshot()[0].variables.status).toBe("expired");
  });

  it("answer with the default when onExpiry is default, answered by the deadline", async () => {
    const { engine, hash, clock } = await engineFor(
      askLibrary({ onExpiry: "default", default: { decision: "reject" } }),
    );
    const run = await engine.start({ process: hash, actor: user });
    await until(() => (engine.data(run.id)?.list().length ?? 0) === 1);
    clock.advance(60 * MIN);
    expect(await run.finished).toEqual({ status: "completed", event: "reject" });
    expect(run.snapshot()[0].variables.by).toBe("deadline");
  });

  it("are dropped when the request is answered in time", async () => {
    const { engine, hash, clock } = await engineFor(askLibrary({}), { policy: everyone });
    const run = await engine.start({ process: hash, actor: user });
    const data = engine.data(run.id);
    await until(() => (data?.list().length ?? 0) === 1);
    await until(() => clock.alarm === T0 + 60 * MIN);
    const answer = { action: "accept" as const, value: { decision: "approve" } };
    const address = { instance: "root", state: "Review", key: "ok" };
    expect(await data?.answer(address, answer, user)).toEqual({ accepted: true });
    expect(await run.finished).toEqual({ status: "completed", event: "approve" });
    expect(clock.alarm).toBeUndefined();
  });
});

describe("timers of a resumed run", () => {
  it("fire on load when overdue, in fireAt order", async () => {
    // Outer's timer (10m) exits Wait, whose own timer (20m) never fires if the order is kept.
    const files = library(
      [
        {
          key: "Outer",
          after: { "10m": "early" },
          events: { early: "The outer timer.", late: "The inner timer." },
          transitions: [
            ["", "*", "Wait"],
            ["Wait", "late", ""],
          ],
          states: [
            {
              key: "Wait",
              description: "Wait.",
              outcome: "Waited.",
              after: { "20m": "late" },
              events: { late: "The inner timer." },
            },
          ],
        },
      ],
      [
        ["", "*", "Outer"],
        ["Outer", "early", ""],
        ["Outer", "late", ""],
      ],
      { "triggers/wait.ts": `export const Wait = { watch: [], observe: () => undefined };\n` },
    );
    const first = await engineFor(files);
    const run = await first.engine.start({ process: first.hash, actor: user, runId: "r1" });
    run.control.hold();
    const snapshot = run.snapshot();
    first.clock.advance(60 * MIN);
    const second = first.make();
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    expect(await resumed.finished).toEqual({ status: "completed", event: "early" });
    expect(second.steps.map((s) => [s.event, s.facts?.fireAt, s.facts?.firedAt])).toEqual([
      ["early", T0 + 10 * MIN, T0 + 60 * MIN],
    ]);
  });
});

describe("an expired request opened again by a resumed visit", () => {
  it("is expired still instead of open again, waiting forever", async () => {
    const files = library(
      [
        {
          key: "Review",
          events: { approve: "Approved.", expired: "Nobody answered." },
          asks: {
            ok: { kind: "approval", message: "Approve?", deadline: "1h" },
            again: { kind: "approval", message: "Approve late?" },
          },
          outputs: { variables: [{ name: "decision" }] },
        },
      ],
      [
        ["", "*", "Review"],
        ["Review", "approve", ""],
        ["Review", "expired", ""],
      ],
      {
        // The handler opens "ok", and "again" once "ok" expired: a resumed visit runs it again
        // and finds "ok" expired, so it opens "again" without waiting for anything.
        "handlers/main/review.ts": [
          `export function Review(ctx: any) {`,
          `  if (ctx.form("ok").status === "expired") ctx.form("again");`,
          `}`,
          ``,
        ].join("\n"),
        "triggers/review.ts": [
          `export const Review = { watch: ["form:ok", "form:again"], observe: (d: any) => {`,
          `  const ok = d.get("form:ok");`,
          `  if (ok?.status === "answered") return { event: "approve", assign: { decision: "approve" } };`,
          `  const again = d.get("form:again");`,
          `  if (ok?.status === "expired" && again?.status === "answered")`,
          `    return { event: "expired", assign: { decision: "expired" } };`,
          `  return undefined;`,
          `} };`,
          ``,
        ].join("\n"),
      },
    );
    const first = await engineFor(files, { policy: everyone });
    const run = await first.engine.start({ process: first.hash, actor: user, runId: "r1" });
    const data = first.engine.data(run.id);
    await until(() => (data?.list().length ?? 0) === 1);
    await until(() => first.clock.alarm === T0 + 60 * MIN);
    first.clock.advance(60 * MIN);
    // "ok" expired; nothing opens "again" in this visit, so the run waits.
    const status = () => {
      const record = data?.list()[0]?.record;
      return record?.type === "request" ? record.request.status : undefined;
    };
    await until(() => status() === "expired");
    expect(data?.list()).toHaveLength(1);
    const snapshot = run.snapshot();
    const second = first.make();
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    const answer = { action: "accept" as const, value: { decision: "approve" } };
    const address = { instance: "root", state: "Review", key: "again" };
    expect(await second.engine.data("r1")?.answer(address, answer, user)).toEqual({
      accepted: true,
    });
    expect(await resumed.finished).toEqual({ status: "completed", event: "expired" });
  });
});

describe("the alarm, across many live runs (statewalker-fsm#224)", () => {
  it("recomputes only the timers of the instance whose data changed", async () => {
    const { engine, hash, clock } = await engineFor(waitLibrary());
    const runs = [];
    for (let i = 0; i < 20; i++) {
      // Each run waits on its `after` timer, staggered: the earliest is the first run's.
      clock.advance(1_000);
      runs.push(await engine.start({ process: hash, actor: user, runId: `r${i}` }));
    }
    await until(() => clock.alarm === T0 + 1_000 + 30 * MIN);
    const spy = vi.spyOn(Instance.prototype, "nextFireAt");
    // Its form records are read for their deadlines, not copied (statewalker-root#772).
    const copies = vi.spyOn(Forms.prototype, "records");
    try {
      await runs[7].control.edit("root", { variables: { set: { other: 1 } } }, { actor: user });
      await new Promise((r) => setTimeout(r, 5));
      // One instance changed: its timers are recomputed, not those of the 19 other runs.
      expect(spy.mock.calls.length).toBeGreaterThan(0);
      expect(spy.mock.calls.length).toBeLessThan(5);
      expect(clock.alarm).toBe(T0 + 1_000 + 30 * MIN);
      expect(copies).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
      copies.mockRestore();
    }
    // The alarm follows the earliest timer as runs end.
    clock.advance(30 * MIN - 19_000);
    expect(await runs[0].finished).toEqual({ status: "completed", event: "late" });
    await until(() => clock.alarm === T0 + 2_000 + 30 * MIN);
  });
});

describe("the alarm after a run is released (statewalker-fsm#224)", () => {
  it("is not armed again by a late handler of the released run", async () => {
    const files = library(
      [
        {
          key: "Wait",
          outputs: { variables: [{ name: "x" }] },
          events: { late: "Too late." },
          after: { "30m": "late" },
        },
      ],
      [
        ["", "*", "Wait"],
        ["Wait", "late", ""],
      ],
      {
        "handlers/actions/wait.ts": [
          `export async function Wait(ctx: any) {`,
          `  await (globalThis as any).__releasedGate;`,
          `  ctx.variables.x = 1;`,
          `}`,
          ``,
        ].join("\n"),
        "triggers/wait.ts": `export const Wait = { watch: [], observe: () => undefined };\n`,
      },
    );
    let open: () => void = () => {};
    (globalThis as any).__releasedGate = new Promise<void>((r) => {
      open = r;
    });
    const { engine, hash, clock } = await engineFor(files);
    let sets = 0;
    const setAlarm = clock.setAlarm.bind(clock);
    clock.setAlarm = (at) => {
      // Bounded: a loop re-arming the alarm is the failure, not a hang.
      if (++sets <= 100) setAlarm(at);
    };
    await engine.start({ process: hash, actor: user, runId: "a" });
    await until(() => clock.alarm === T0 + 30 * MIN);
    expect(engine.release("a")).toBe(true);
    // Its handler goes on after the release, and changes its data.
    open();
    await new Promise((r) => setTimeout(r, 20));
    expect(clock.alarm).toBeUndefined();
    sets = 0;
    clock.advance(31 * MIN);
    await new Promise((r) => setTimeout(r, 20));
    expect(sets).toBeLessThan(3);
    expect(clock.alarm).toBeUndefined();
  });
});
