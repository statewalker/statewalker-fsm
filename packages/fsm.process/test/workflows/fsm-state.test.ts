// The step API inside FSM states (statewalker/statewalker-root#884): its records are the visit's,
// in the instance's step journal; a run resumed elsewhere replays them; waits are the engine's
// timers, and a handler that only waits in them rests.
import { describe, expect, it } from "vitest";
import type { WorkflowStep } from "../../src/workflows/index.ts";
import { user } from "../helpers.ts";
import { workflowProcess } from "./fsm-host.ts";

const T0 = Date.UTC(2026, 0, 1);
const HOUR = 60 * 60 * 1000;

describe("ctx.step in a state", () => {
  it("rests while it sleeps; a run released and resumed elsewhere replays its steps", async () => {
    let calls = 0;
    const code = {
      async run(_e: unknown, step: WorkflowStep) {
        const a = await step.do("a", async () => ++calls);
        await step.sleep("nap", "1 hour");
        return step.do("b", async () => ({ a, b: "after the nap" }));
      },
    };
    const host = await workflowProcess(code, { start: T0 });
    const run = await host.engine.start({ process: host.hash, actor: user, runId: "r1" });
    await host.settle();
    expect(calls).toBe(1);
    // The handler only waits in its sleep: the run rests, nothing is at work.
    expect(host.engine.rests("r1")).toBe(true);
    expect(host.engine.working("r1")).toEqual([]);
    expect(host.clock.alarm).toBe(T0 + HOUR);
    await host.advance(HOUR / 2);
    const snapshot = run.snapshot();
    expect(host.engine.release("r1")).toBe(true);

    // Another engine resumes the run: its handler runs again, from the top.
    const second = host.make();
    const resumed = await second.resume({ run: "r1", owner: user, snapshot });
    await host.settle();
    expect(calls).toBe(1);
    await host.advance(HOUR / 2 - 1);
    expect(second.snapshot("r1")?.[0].variables.workflow).toBeUndefined();
    await host.advance(1);
    expect(await resumed.finished).toEqual({ status: "completed", event: "done" });
    expect(resumed.snapshot()[0].variables.workflow).toEqual({
      status: "complete",
      output: { a: 1, b: "after the nap" },
    });
    expect((await host.steps("r1")).map((e) => `${e.type} ${e.stepName}`)).toEqual([
      "step_started a-1",
      "attempt_started a-1",
      "attempt_completed a-1",
      "step_completed a-1",
      "sleep_started nap-1",
      "sleep_completed nap-1",
      "step_started b-1",
      "attempt_started b-1",
      "attempt_completed b-1",
      "step_completed b-1",
    ]);
  });

  it("works while any step call runs beside a wait; rests once every call only waits", async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => {
      release = r;
    });
    const code = {
      async run(_e: unknown, step: WorkflowStep) {
        // A step's callback at work beside a sleep: the handler is not resting.
        const [, v] = await Promise.all([
          step.sleep("nap", "1 hour"),
          step.do("work", async () => {
            await gate;
            return 1;
          }),
        ]);
        // Two waits and nothing else: it rests.
        await Promise.all([step.sleep("a", "1 hour"), step.sleep("b", "2 hours")]);
        return v;
      },
    };
    const host = await workflowProcess(code, { start: T0 });
    await host.engine.start({ process: host.hash, actor: user, runId: "r1" });
    await host.settle();
    expect(host.engine.rests("r1")).toBe(false);
    expect(host.engine.working("r1")).toEqual(["root"]);
    release();
    await host.settle();
    // The work is done; only the sleep is left.
    expect(host.engine.rests("r1")).toBe(true);
    await host.advance(HOUR);
    expect(host.engine.rests("r1")).toBe(true);
    expect(host.engine.working("r1")).toEqual([]);
    await host.advance(2 * HOUR);
    expect(host.engine.snapshot("r1")).toBeUndefined();
  });

  it("ends the steps of a visit that exits: they throw WorkflowAbortedError", async () => {
    let thrown: unknown;
    const code = {
      async run(_e: unknown, step: WorkflowStep) {
        try {
          await step.waitForEvent("reply", { type: "reply" });
        } catch (e) {
          thrown = e;
          throw e;
        }
      },
    };
    const host = await workflowProcess(code, {
      start: T0,
      states: [
        {
          key: "Work",
          events: { done: "Ended.", late: "Too late." },
          after: { "10s": "late" },
          outputs: { variables: [{ name: "workflow", required: false }] },
        },
      ],
      transitions: [
        ["", "*", "Work"],
        ["Work", "done", ""],
        ["Work", "late", ""],
      ],
    });
    const run = await host.engine.start({ process: host.hash, actor: user, runId: "r1" });
    await host.advance(10_000);
    expect(await run.finished).toEqual({ status: "completed", event: "late" });
    expect(thrown).toMatchObject({
      name: "Error",
      message: "WorkflowAbortedError: This run of the instance has ended",
    });
  });

  it("a new visit of a state runs its code afresh; events go to the run's waits", async () => {
    const seen: unknown[] = [];
    const code = {
      async run(_e: unknown, step: WorkflowStep) {
        const e = await step.waitForEvent<number>("next", { type: "next" });
        seen.push(e.payload);
        return e.payload;
      },
    };
    const host = await workflowProcess(code, {
      start: T0,
      files: {
        "triggers/work.ts":
          'export const Work = { watch: ["var:workflow"], observe: (d: any) => { const w = d.get("var:workflow"); return w ? (w.output < 2 ? "again" : "done") : undefined; } };\n',
        "handlers/main/work.ts":
          "export async function Work(ctx: any) {\n  delete ctx.variables.workflow;\n}\n",
      },
      states: [
        {
          key: "Work",
          events: { done: "Ended.", again: "Once more." },
          outputs: { variables: [{ name: "workflow", required: false }] },
        },
      ],
      transitions: [
        ["", "*", "Work"],
        ["Work", "again", "Work"],
        ["Work", "done", ""],
      ],
    });
    const run = await host.engine.start({ process: host.hash, actor: user, runId: "r1" });
    await host.settle();
    await run.sendEvent({ type: "next", payload: 1 }, { actor: user });
    await host.settle();
    await run.sendEvent({ type: "next", payload: 2 }, { actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
    expect(seen).toEqual([1, 2]);
    expect(await host.steps("r1", "Work", 2)).toEqual([
      { type: "wait_started", stepName: "next-1", eventType: "next" },
      { type: "wait_completed", stepName: "next-1" },
    ]);
  });
});
