// The same workflow code on workerd's Workflows engine (workflows.js v1.20261207.1, the
// reference) and on the FSM engine's step runtime: the same steps and the same results
// (statewalker/statewalker-root#884).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { failureOf } from "../../src/workflows/index.ts";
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

describe("the step API conforms to workerd's engine", () => {
  for (const s of scenarios) {
    it(s.name, async () => {
      const reference = await onReference(s);
      vi.setSystemTime(T0);
      const runtime = await onRuntime(s);
      expect(reference.status).toMatch(/complete|errored/);
      expect(runtime).toEqual(reference);
    });
  }
});
