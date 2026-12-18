// `ctx.step` of a handler in the isolated pool's workers (statewalker/statewalker-fsm#474): the
// step runtime runs in the worker, over the engine's journal, clock and waits. A handler that
// only waits in its steps rests: its wait counts against no budget, and its worker does not hold
// a place in the pool. A call its worker took up is never run again (statewalker-fsm#467), so a
// step that started in it does not start twice.
import { describe, expect, it } from "vitest";
import { workerThreadLoader } from "../../src/node/index.ts";
import type { WorkflowStep } from "../../src/workflows/index.ts";
import { endOf, workflowProcess } from "../workflows/fsm-host.ts";

const T0 = Date.UTC(2026, 0, 1);
const HOUR = 60 * 60 * 1000;

describe("ctx.step in the isolated pool", () => {
  it("rests in a sleep past its wall budget, holding no worker of the pool", async () => {
    const code = {
      run: async (_event: unknown, step: WorkflowStep) => {
        await step.sleep("nap", "1 hour");
        return step.do("after", async () => "rested");
      },
    };
    const host = await workflowProcess(code, {
      start: T0,
      // One worker, and a wall budget the sleep outlasts.
      isolate: (bundles) =>
        workerThreadLoader({
          source: async (hash) => bundles.get(hash),
          budget: { wallMs: 300 },
          poolSize: 1,
          idleMs: 500,
        }),
    });
    try {
      const actor = { kind: "person", id: "me" } as const;
      const runs = [];
      for (const runId of ["r1", "r2"]) {
        runs.push(await host.engine.start({ process: host.hash, actor, runId }));
        await host.quiet(runId);
      }
      // Both handlers sleep at once on the one worker's place: each rests.
      expect(host.engine.rests("r1")).toBe(true);
      expect(host.engine.rests("r2")).toBe(true);
      await new Promise((r) => setTimeout(r, 400));
      await host.advance(HOUR, () => host.quiet("r1").then(() => host.quiet("r2")));
      for (const run of runs) {
        expect(await run.finished).toEqual({ status: "completed", event: "done" });
        expect(endOf(run.snapshot()[0].variables.workflow)).toEqual({
          status: "complete",
          output: "rested",
        });
      }
    } finally {
      await host.close();
    }
  });

  it("never starts a step again once its worker died in it", async () => {
    // The step's callback kills its worker: the call was taken up, so it is not run again.
    const code = {
      run: async (_event: unknown, step: WorkflowStep) =>
        step.do("charge", { retries: { limit: 3, delay: 0 } }, async () => {
          (globalThis as unknown as { process: { exit(code: number): never } }).process.exit(3);
        }),
    };
    const host = await workflowProcess(code, {
      start: T0,
      isolate: (bundles) =>
        workerThreadLoader({ source: async (hash) => bundles.get(hash), idleMs: 500 }),
    });
    try {
      const actor = { kind: "person", id: "me" } as const;
      const run = await host.engine.start({ process: host.hash, actor, runId: "r1" });
      await host.quiet("r1");
      expect((await host.steps("r1")).map((e) => `${e.type} ${e.stepName}`)).toEqual([
        "step_started charge-1",
        "attempt_started charge-1",
      ]);
      expect(run.snapshot()[0]?.variables.workflow).toBeUndefined();
    } finally {
      await host.close();
    }
  });
});
