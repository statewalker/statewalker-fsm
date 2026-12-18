// The step API's conformance scenarios (test/workflows/scenarios.ts) in workerd, inside an FSM
// state whose handler runs in a Worker Loader's worker, with the step runtime beside it
// (statewalker/statewalker-fsm#474): each must observe what workerd's own Workflows engine does
// (workflows.js v1.20261207.1, hosted in Node, test/workflows/workerd/harness.ts).
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { scenarios } from "../workflows/scenarios.ts";
import { onReference } from "../workflows/workerd/harness.ts";
import { startWorkerd, type Workerd } from "./harness.ts";

const T0 = Date.UTC(2026, 0, 1);

let workerd: Workerd;
beforeAll(async () => {
  workerd = await startWorkerd();
});
afterAll(() => workerd?.dispose());

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(T0);
});
afterEach(() => {
  vi.useRealTimers();
});

describe("ctx.step in a Worker Loader's worker conforms to workerd's engine", () => {
  for (const s of scenarios) {
    it(s.name, async () => {
      const reference = await onReference(s);
      expect(reference.status).toMatch(/complete|errored/);
      const answer = await workerd.call<{ ok: boolean; result?: unknown; error?: string }>(
        "/scenario",
        { suite: "workflow", test: s.name },
      );
      expect(answer.error).toBeUndefined();
      expect(answer.result).toEqual(JSON.parse(JSON.stringify(reference)));
    });
  }
});
