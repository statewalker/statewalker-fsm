// The step runtime (statewalker/statewalker-root#884): Cloudflare Workflows' `step` API on a
// journal of step records, replayed from the top like workerd's engine (workflows.js
// v1.20261207.1): a step that completed returns its record, a wait keeps its deadline.
import { describe, expect, it } from "vitest";
import { NonRetryableError } from "../../src/workflows/index.ts";
import { memoryJournal, memoryPort, types } from "./memory-port.ts";

/**
 * A step's own error as workflow code sees it: across workerd's RPC, an `Error` whose message
 * names it (`acrossRpc`).
 */
const seen = (name: string, message: string) => ({
  name: "Error",
  message: `${name}: ${message}`,
});

describe("step.do", () => {
  it("runs a step once and returns its result; a replay returns the record", async () => {
    const journal = memoryJournal();
    const first = memoryPort(journal);
    let calls = 0;
    const r1 = await first.step.do("fetch", async (ctx) => {
      calls++;
      return { got: ctx.step, attempt: ctx.attempt };
    });
    expect(r1).toEqual({ got: { name: "fetch", count: 1 }, attempt: 1 });
    expect(types(first.store.logged)).toEqual([
      "step_started fetch-1",
      "attempt_started fetch-1",
      "attempt_completed fetch-1",
      "step_completed fetch-1",
    ]);
    const second = memoryPort(journal);
    expect(await second.step.do("fetch", async () => calls++)).toEqual(r1);
    expect(calls).toBe(1);
    expect(second.store.logged.length).toBe(4);
  });

  it("counts each name: the n-th call of a name is its own step", async () => {
    const p = memoryPort(memoryJournal());
    expect(await p.step.do("x", () => 1)).toBe(1);
    expect(await p.step.do("x", () => 2)).toBe(2);
    expect(await p.step.do("y", () => 3)).toBe(3);
    expect(types(p.store.logged).filter((t) => t.startsWith("step_completed"))).toEqual([
      "step_completed x-1",
      "step_completed x-2",
      "step_completed y-1",
    ]);
  });

  it("logs the config with its defaults, a delay function as [dynamic]", async () => {
    const p = memoryPort(memoryJournal());
    await p.step.do("a", { retries: { limit: 1, delay: () => 5 } }, () => 1);
    expect(p.store.logged[0]).toEqual({
      type: "step_started",
      stepName: "a-1",
      config: {
        retries: { limit: 1, delay: "[dynamic]", backoff: "exponential" },
        timeout: "10 minutes",
      },
    });
  });

  it("retries a failing step with exponential backoff, then fails with its error", async () => {
    const p = memoryPort(memoryJournal());
    const attempts: number[] = [];
    const done = p.step
      .do("flaky", { retries: { limit: 2, delay: "1 second" } }, async (ctx) => {
        attempts.push(ctx.attempt);
        throw new TypeError(`no ${ctx.attempt}`);
      })
      .catch((e) => e);
    await p.advance(999);
    expect(attempts).toEqual([1]);
    await p.advance(1);
    expect(attempts).toEqual([1, 2]);
    await p.advance(2000);
    const error = await done;
    expect(attempts).toEqual([1, 2, 3]);
    expect(error).toBeInstanceOf(TypeError);
    expect(error.message).toBe("no 3");
    expect(p.store.logged.filter((e) => e.type === "attempt_errored")).toEqual([
      {
        type: "attempt_errored",
        stepName: "flaky-1",
        attempt: 1,
        retryDelayMs: 1000,
        error: { name: "TypeError", message: "no 1" },
      },
      {
        type: "attempt_errored",
        stepName: "flaky-1",
        attempt: 2,
        retryDelayMs: 2000,
        error: { name: "TypeError", message: "no 2" },
      },
      {
        type: "attempt_errored",
        stepName: "flaky-1",
        attempt: 3,
        error: { name: "TypeError", message: "no 3" },
      },
    ]);
  });

  it("succeeds on a retry", async () => {
    const p = memoryPort(memoryJournal());
    const done = p.step.do("s", { retries: { limit: 3, delay: 100, backoff: "constant" } }, (c) => {
      if (c.attempt < 3) throw new Error("not yet");
      return "ok";
    });
    await p.advance(200);
    expect(await done).toBe("ok");
  });

  it("does not retry a NonRetryableError, and logs it as workerd does", async () => {
    const p = memoryPort(memoryJournal());
    const e = await p.step
      .do("s", () => {
        throw new NonRetryableError("bad input");
      })
      .catch((x) => x);
    // Across workerd's RPC, run() sees it as an Error naming it in its message.
    expect(e).toMatchObject(seen("NonRetryableError", "bad input"));
    expect(p.store.logged.find((x) => x.type === "attempt_errored")).toEqual({
      type: "attempt_errored",
      stepName: "s-1",
      attempt: 1,
      error: {
        name: "WorkflowFatalError",
        message: 'Step threw a NonRetryableError with message "bad input"',
      },
    });
  });

  it("times an attempt out", async () => {
    const p = memoryPort(memoryJournal());
    const done = p.step
      .do(
        "slow",
        { retries: { limit: 0, delay: 0 }, timeout: "1 second" },
        () => new Promise(() => {}),
      )
      .catch((e: Error) => e);
    await p.advance(1000);
    const e = (await done) as Error;
    expect(e).toMatchObject(seen("WorkflowTimeoutError", "Execution timed out after 1000ms"));
  });

  it("refuses a bad config and a missing callback as fatal errors", async () => {
    const p = memoryPort(memoryJournal());
    await expect(p.step.do("c", { retries: { limit: 1 } } as never, () => 1)).rejects.toMatchObject(
      seen(
        "WorkflowFatalError",
        'Step config for "c" is in a invalid format. See https://developers.cloudflare.com/workflows/build/sleeping-and-retrying/',
      ),
    );
    await expect(p.step.do("d", {} as never)).rejects.toMatchObject(
      seen("WorkflowFatalError", 'Step "d" requires a callback function'),
    );
  });

  it("retries an attempt the host stopped in at once, as a failed attempt", async () => {
    const journal = memoryJournal();
    const first = memoryPort(journal);
    const stopped = first.step.do("effect", () => new Promise(() => {})).catch((e: Error) => e);
    await first.settle();
    first.abort();
    expect(await stopped).toMatchObject(
      seen("WorkflowAbortedError", "This run of the instance has ended"),
    );
    // The host stopped mid-attempt: the record says attempt 1 started.
    expect(journal.saved.records["s:do:1:effect"]).toMatchObject({ attempts: 1 });
    const second = memoryPort(journal);
    const calls: number[] = [];
    expect(
      await second.step.do("effect", (c) => {
        calls.push(c.attempt);
        return "done";
      }),
    ).toBe("done");
    expect(calls).toEqual([2]);
    expect(second.store.logged.slice(2)).toEqual([
      {
        type: "attempt_errored",
        stepName: "effect-1",
        attempt: 1,
        error: {
          name: "WorkflowInternalError",
          message: "Attempt failed due to internal workflows error",
        },
      },
      { type: "attempt_started", stepName: "effect-1", attempt: 2 },
      { type: "attempt_completed", stepName: "effect-1", attempt: 2 },
      { type: "step_completed", stepName: "effect-1", output: "done" },
    ]);
  });

  it("with recovery `fail`, fails an interrupted step instead of running it again", async () => {
    const journal = memoryJournal();
    const first = memoryPort(journal);
    const stopped = first.step.do("pay", () => new Promise(() => {})).catch((e: Error) => e);
    await first.settle();
    first.abort();
    expect(await stopped).toMatchObject(
      seen("WorkflowAbortedError", "This run of the instance has ended"),
    );
    const second = memoryPort(journal);
    const step = (await import("../../src/workflows/index.ts")).createWorkflowStep({
      ...second.port,
      recovery: "fail",
    });
    await expect(step.do("pay", () => "paid twice")).rejects.toMatchObject(
      seen("WorkflowInternalError", 'Attempt 1 of step "pay" did not finish'),
    );
  });

  it("throws WorkflowAbortedError once its run ended", async () => {
    const p = memoryPort(memoryJournal());
    p.abort();
    await expect(p.step.do("x", () => 1)).rejects.toMatchObject(
      seen("WorkflowAbortedError", "This run of the instance has ended"),
    );
  });

  it("redacts a sensitive output in its log", async () => {
    const p = memoryPort(memoryJournal());
    await p.step.do("secret", { sensitive: "output" }, () => "token");
    expect(p.store.logged.at(-1)).toEqual({
      type: "step_completed",
      stepName: "secret-1",
      output: "[REDACTED]",
    });
  });
});

describe("step.sleep and step.sleepUntil", () => {
  it("sleeps until its deadline, which a replay keeps", async () => {
    const journal = memoryJournal();
    const first = memoryPort(journal, 1000);
    let woke = false;
    const stopped = first.step.sleep("nap", "1 minute").then(
      () => (woke = true),
      (e: Error) => e,
    );
    await first.advance(30_000);
    expect(woke).toBe(false);
    first.abort();
    expect(await stopped).toMatchObject(
      seen("WorkflowAbortedError", "This run of the instance has ended"),
    );
    expect(first.store.logged).toEqual([
      { type: "sleep_started", stepName: "nap-1", durationMs: 60_000 },
    ]);
    // A later run at 31 s waits only the 30 s left.
    const second = memoryPort(journal, 31_000);
    let again = false;
    void second.step.sleep("nap", "1 minute").then(() => (again = true));
    await second.advance(29_999);
    expect(again).toBe(false);
    await second.advance(1);
    expect(again).toBe(true);
    expect(types(second.store.logged)).toEqual(["sleep_started nap-1", "sleep_completed nap-1"]);
  });

  it("sleeps until a time, and refuses one in the past", async () => {
    const p = memoryPort(memoryJournal(), 5000);
    const done = p.step.sleepUntil("at", new Date(6000));
    await p.advance(1000);
    await done;
    await expect(p.step.sleepUntil("past", 10)).rejects.toThrow(
      "You can't sleep until a time in the past, time-traveler",
    );
  });
});

describe("step.waitForEvent", () => {
  it("takes an event sent before or after it waits, oldest first", async () => {
    const journal = memoryJournal();
    const p = memoryPort(journal, 100);
    await p.send("approval", { ok: 1 });
    await p.send("approval", { ok: 2 });
    const first = await p.step.waitForEvent("a", { type: "approval" });
    expect(first).toEqual({ type: "approval", payload: { ok: 1 }, timestamp: new Date(100) });
    const later = p.step.waitForEvent("b", { type: "approval" });
    expect(await later).toMatchObject({ payload: { ok: 2 } });
    const third = p.step.waitForEvent("c", { type: "approval" });
    await p.advance(50);
    await p.send("approval", { ok: 3 });
    expect(await third).toEqual({
      type: "approval",
      payload: { ok: 3 },
      timestamp: new Date(150),
    });
    expect(types(p.store.logged)).toEqual([
      "wait_started a-1",
      "wait_completed a-1",
      "wait_started b-1",
      "wait_completed b-1",
      "wait_started c-1",
      "wait_completed c-1",
    ]);
    // A replay returns each recorded event, a Date again.
    const replay = memoryPort(journal, 999);
    expect(await replay.step.waitForEvent("a", { type: "approval" })).toEqual(first);
  });

  it("times out after 24 hours by default", async () => {
    const p = memoryPort(memoryJournal());
    const done = p.step.waitForEvent("w", { type: "never" }).catch((e) => e);
    await p.advance(24 * 60 * 60 * 1000);
    const e = await done;
    expect(e).toMatchObject(seen("WorkflowTimeoutError", "Execution timed out after 86400000ms"));
    expect(types(p.store.logged)).toEqual(["wait_started w-1", "wait_timed_out w-1"]);
  });
});

describe("the store and the port (statewalker/statewalker-fsm#474)", () => {
  it("takes an event and records the wait in one save, whatever saves run beside it", async () => {
    // A save beside the wait (another step's) must never write the event gone and the wait open.
    for (const steps of [0, 1, 3]) {
      const journal = memoryJournal();
      journal.send({ type: "go", payload: 1, timestamp: 0 });
      const p = memoryPort(journal);
      const save = p.store.save.bind(p.store);
      const torn: unknown[] = [];
      // What each save wrote, read as it is written (a later save replaces it).
      p.store.save = () => {
        const saving = save();
        const { events, records } = journal.saved;
        const wait = records["s:waitForEvent:1:w"];
        if (events.length === 0 && !wait?.done) torn.push(structuredClone(journal.saved));
        return saving;
      };
      await Promise.all([
        p.step.waitForEvent("w", { type: "go" }),
        ...Array.from({ length: steps }, (_, i) => p.step.do(`d${i}`, async () => i)),
      ]);
      expect(torn).toEqual([]);
    }
  });

  it("reads the host's clock again after an attempt, over a port across an isolate", async () => {
    // The attempt takes 5 s of the host's time: its retry's delay counts from its failure.
    const p = memoryPort(memoryJournal(), 0, undefined, { remote: true });
    const done = p.step.do(
      "slow",
      { retries: { limit: 1, delay: 1000, backoff: "constant" } },
      async (ctx) => {
        if (ctx.attempt === 1) {
          await p.advance(5000);
          throw new Error("down");
        }
        return ctx.attempt;
      },
    );
    const started = () => p.store.logged.filter((e) => e.type === "attempt_started").length;
    for (let i = 0; i < 100 && !p.store.logged.some((e) => e.type === "attempt_errored"); i++) {
      await p.settle();
    }
    expect(p.time).toBe(5000);
    await p.advance(999);
    expect(started()).toBe(1);
    await p.advance(1);
    expect(await done).toBe(2);
  });

  it("runs every conformance scenario the same over a port across an isolate", async () => {
    // Its take answers later, and its clock is the host's as of its last answer: `sync` must
    // come before the runtime reads the time after the code ran.
    const { scenarios } = await import("./scenarios.ts");
    const { failureOf } = await import("../../src/workflows/index.ts");
    const observe = async (s: (typeof scenarios)[number], remote: boolean) => {
      const p = memoryPort(memoryJournal(), 1_000, undefined, { remote });
      let end: unknown = { status: "running" };
      Promise.resolve()
        .then(() =>
          s.code.run(
            { payload: s.params ?? {}, timestamp: new Date(1_000), instanceId: "i1" },
            p.step,
          ),
        )
        .then(
          (output) => (end = { status: "complete", output }),
          (e) => (end = { status: "errored", error: failureOf(e) }),
        );
      await p.settle();
      await s.drive(p);
      await p.settle();
      return { end, steps: p.store.logged };
    };
    for (const s of scenarios) {
      const local = await observe(s, false);
      expect(await observe(s, true), s.name).toEqual(local);
    }
  });
});
