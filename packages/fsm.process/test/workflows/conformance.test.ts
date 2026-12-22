// The same workflow code as a Workflow on CellB (cellb.dev 7ab9010, which runs workerd's
// Workflows engine since statewalker/cellb.dev#494) and on workerd's engine in-process
// (workflows.js v1.20261207.1), and on the FSM engine: its step runtime, and inside an FSM state
// with `ctx.step`, in the engine's isolate and in the isolates that run process code: the isolated
// pool's worker threads here, a Worker Loader's worker in test/workerd/workflows.workerd.test.ts
// (statewalker/statewalker-fsm#474). All observe the same steps and the same results
// (statewalker/statewalker-root#884).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { workerThreadLoader } from "../../src/node/index.ts";
import { failureOf } from "../../src/workflows/index.ts";
import { onCellb } from "./cellb/harness.ts";
import { workflowProcess } from "./fsm-host.ts";
import { observeIn } from "./fsm-run.ts";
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

/**
 * The scenario inside an FSM state: its handler runs the code with `ctx.step`, in the engine's
 * isolate, or as the bundle's source in the isolated pool's worker threads (`pool`).
 */
async function inFsmState(s: Scenario, options: { pool?: boolean } = {}): Promise<Observed> {
  const host = await workflowProcess(s.code, {
    start: T0,
    ...(options.pool
      ? {
          isolate: (bundles) =>
            workerThreadLoader({ source: async (hash) => bundles.get(hash), idleMs: 500 }),
        }
      : {}),
  });
  return observeIn(host, s);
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
      vi.setSystemTime(T0);
      expect(await inFsmState(s, { pool: true })).toEqual(reference);
    });
  }
});
