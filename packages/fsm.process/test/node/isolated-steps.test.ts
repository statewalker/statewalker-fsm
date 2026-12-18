// `ctx.step` of a handler in the isolated pool's workers (statewalker/statewalker-fsm#474): the
// step runtime runs in the worker, over the engine's journal, clock and waits. A handler that
// only waits in its steps rests: its wait counts against no budget, and its worker does not hold
// a place in the pool. A call its worker took up is never run again (statewalker-fsm#467), so a
// step that started in it does not start twice.
import { describe, expect, it } from "vitest";
import { type IsolateRuntime, isolatedLoader } from "../../src/core/index.ts";
import { workerThreadLoader, workerThreadRuntime } from "../../src/node/index.ts";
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

  it("stops code that works on while a step wait it did not await is pending", async () => {
    // The handler leaves a sleep pending and works: it does not rest, its CPU is counted.
    const handler = `export async function Work(ctx: any) {
  ctx.step.sleep("nap", "1 hour").catch(() => {});
  await new Promise((r) => setTimeout(r, 50));
  const start = Date.now();
  while (Date.now() - start < 1000) {}
  ctx.variables.workflow = { status: "complete", output: "escaped" };
}
`;
    const host = await workflowProcess(
      { run: async () => undefined },
      {
        start: T0,
        files: { "handlers/main/work.ts": handler },
        isolate: (bundles) =>
          workerThreadLoader({
            source: async (hash) => bundles.get(hash),
            budget: { wallMs: 300, cpuMs: 300 },
            poolSize: 1,
            idleMs: 500,
          }),
      },
    );
    try {
      const actor = { kind: "person", id: "me" } as const;
      const run = await host.engine.start({ process: host.hash, actor, runId: "r1" });
      // Past the loop's end: had it escaped its budget, it would have ended the run by now.
      const ended = await Promise.race([
        run.finished,
        new Promise((r) => setTimeout(() => r("still running"), 1_300)),
      ]);
      expect(ended).not.toEqual({ status: "completed", event: "done" });
      expect(run.snapshot()?.[0]?.variables.workflow).toBeUndefined();
    } finally {
      await host.close();
    }
  });

  it("ends a waiting handler's call once its visit exits, giving its worker back", async () => {
    // A waiting handler whose state is left (its `after` timer) throws WorkflowAbortedError in
    // its worker, and its call ends: the pool's one worker serves the next run.
    const counts = { spawned: 0 };
    const runtime: IsolateRuntime = {
      ...workerThreadRuntime,
      spawn() {
        counts.spawned++;
        return workerThreadRuntime.spawn();
      },
    };
    const code = {
      run: async (_event: unknown, step: WorkflowStep) =>
        (await step.waitForEvent("go", { type: "go" })).payload,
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
      isolate: (bundles) =>
        isolatedLoader(runtime, {
          source: async (hash) => bundles.get(hash),
          poolSize: 1,
          idleMs: 5_000,
        }),
    });
    try {
      const actor = { kind: "person", id: "me" } as const;
      const late = await host.engine.start({ process: host.hash, actor, runId: "r1" });
      await host.quiet("r1");
      expect(host.engine.rests("r1")).toBe(true);
      await host.advance(10_000, () => host.quiet("r1"));
      expect(await late.finished).toEqual({ status: "completed", event: "late" });
      expect((await host.steps("r1")).map((e) => e.type)).toEqual(["wait_started"]);
      const next = await host.engine.start({ process: host.hash, actor, runId: "r2" });
      await host.quiet("r2");
      await next.sendEvent({ type: "go", payload: "on time" }, { actor });
      await host.quiet("r2");
      expect(await next.finished).toEqual({ status: "completed", event: "done" });
      expect(endOf(next.snapshot()[0].variables.workflow)).toEqual({
        status: "complete",
        output: "on time",
      });
      // The first run's call ended: its worker served the second.
      expect(counts.spawned).toBe(1);
    } finally {
      await host.close();
    }
  });
});
