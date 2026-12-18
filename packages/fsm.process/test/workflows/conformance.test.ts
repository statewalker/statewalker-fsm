// The same workflow code as a Workflow on CellB (cellb.dev 7ab9010, which runs workerd's
// Workflows engine since statewalker/cellb.dev#494) and on workerd's engine in-process
// (workflows.js v1.20261207.1), and on the FSM engine: its step runtime, and inside an FSM state
// with `ctx.step`. All observe the same steps and the same results (statewalker/statewalker-root#884).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { failureOf } from "../../src/workflows/index.ts";
import { onCellb } from "./cellb/harness.ts";
import { workflowProcess } from "./fsm-host.ts";
import { memoryJournal, memoryPort } from "./memory-port.ts";
import { type Observed, type Scenario, scenarios } from "./scenarios.ts";
import { onReference } from "./workerd/harness.ts";

const T0 = Date.UTC(2026, 0, 1);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(T0);
});
afterEach(() => {
  vi.useRealTimers();
});

/** The scenario on the step runtime, over a port in memory. */
async function onRuntime(s: Scenario): Promise<Observed> {
  const p = memoryPort(memoryJournal(), T0);
  let end: Pick<Observed, "status" | "output" | "error"> = { status: "running" };
  const event = { payload: s.params ?? {}, timestamp: new Date(T0), instanceId: "i1" };
  Promise.resolve()
    .then(() => s.code.run(event, p.step))
    .then(
      (output) => (end = { status: "complete", output: structuredClone(output) ?? null }),
      (e) => (end = { status: "errored", error: failureOf(e) }),
    );
  await p.settle();
  await s.drive(p);
  await p.settle();
  return { ...end, steps: p.store.logged };
}

/** The scenario inside an FSM state: its handler runs the code with `ctx.step`. */
async function inFsmState(s: Scenario): Promise<Observed> {
  const host = await workflowProcess(s.code, { start: T0 });
  const run = await host.engine.start({
    process: host.hash,
    actor: { kind: "person", id: "me" },
    parameters: { params: s.params ?? {} },
    runId: "r1",
  });
  await host.settle();
  await s.drive({
    advance: (ms) => host.advance(ms),
    send: async (type, payload) => {
      await run.sendEvent({ type, payload }, { actor: run.owner });
      await host.settle();
    },
  });
  await host.settle();
  const steps = await host.steps("r1");
  const end = await Promise.race([run.finished, host.settle().then(() => undefined)]);
  if (!end) throw new Error("the run did not end");
  const workflow = run.snapshot()[0]?.variables.workflow as Observed;
  return { ...workflow, steps };
}

describe("the step API conforms to workerd's engine", () => {
  for (const s of scenarios) {
    it(s.name, { timeout: 60_000 }, async () => {
      const reference = await onReference(s);
      expect(await onCellb(s, T0)).toEqual(reference);
      vi.setSystemTime(T0);
      const runtime = await onRuntime(s);
      expect(reference.status).toMatch(/complete|errored/);
      expect(runtime).toEqual(reference);
      vi.setSystemTime(T0);
      expect(await inFsmState(s)).toEqual(reference);
    });
  }
});
