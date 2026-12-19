// `ctx.step` of a handler in the isolated pool's workers (statewalker/statewalker-fsm#474): the
// step runtime runs in the worker, over the engine's journal, clock and waits. A handler that
// only waits in its steps rests; a rest that outlasts the wall budget ends the call and its worker
// (statewalker-fsm#482): nothing the code does beside the wait goes on, the worker's place in the
// pool is free, and the handler runs again at the wake, its steps replayed from the journal. A
// call its worker took up is never run again by the pool (statewalker-fsm#467), so a step that
// started in it does not start twice.
import { describe, expect, it } from "vitest";
import { type IsolateRuntime, isolatedLoader } from "../../src/core/index.ts";
import { workerThreadLoader, workerThreadRuntime } from "../../src/node/index.ts";
import type { WorkflowStep } from "../../src/workflows/index.ts";
import { endOf, workflowProcess } from "../workflows/fsm-host.ts";

const T0 = Date.UTC(2026, 0, 1);
const HOUR = 60 * 60 * 1000;

/** Resolves once `check` holds, polling (a run waits for the pool's place up to a wall budget). */
async function until(check: () => boolean, ms = 1_500) {
  const end = Date.now() + ms;
  while (!check()) {
    if (Date.now() > end) throw new Error("timed out waiting");
    await new Promise((r) => setTimeout(r, 10));
  }
}

/** The worker-thread runtime, counting the workers it spawned and those alive at once. */
function counting() {
  const counts = { spawned: 0, alive: 0, maxAlive: 0 };
  const runtime: IsolateRuntime = {
    ...workerThreadRuntime,
    spawn() {
      counts.spawned++;
      counts.alive++;
      counts.maxAlive = Math.max(counts.maxAlive, counts.alive);
      const worker = workerThreadRuntime.spawn();
      let ended = false;
      const end = () => {
        if (!ended) counts.alive--;
        ended = true;
      };
      worker.onError(end);
      return {
        ...worker,
        terminate() {
          end();
          return worker.terminate();
        },
      };
    },
  };
  return { counts, runtime };
}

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
      // Both handlers sleep on the one worker's place: the first one's rest outlasts the wall
      // budget, its call ends, and the second gets the worker.
      await until(() => host.engine.rests("r1") && host.engine.rests("r2"));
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

describe("a rest past the wall budget ends the isolated call (statewalker-fsm#482)", () => {
  it("drops work beside an unawaited wait; the handler runs again at the wake", async () => {
    // The handler leaves a sleep pending and works beside it on a timer, past its wall budget.
    const handler = `export async function Work(ctx: any) {
  ctx.variables.runs = (ctx.variables.runs ?? 0) + 1;
  const nap = ctx.step.sleep("nap", "1 hour");
  nap.catch(() => {});
  const side = new Promise((r) => setTimeout(r, 800)).then(() => {
    ctx.variables.side = "escaped";
    return ctx.log("escaped");
  });
  side.catch(() => {});
  await Promise.race([nap, side]);
  ctx.variables.workflow = { status: "complete", output: "woke" };
}
`;
    const { counts, runtime } = counting();
    const host = await workflowProcess(
      { run: async () => undefined },
      {
        start: T0,
        files: { "handlers/main/work.ts": handler },
        isolate: (bundles) =>
          isolatedLoader(runtime, {
            source: async (hash) => bundles.get(hash),
            budget: { wallMs: 300 },
            poolSize: 1,
            idleMs: 500,
          }),
      },
    );
    try {
      const actor = { kind: "person", id: "me" } as const;
      const run = await host.engine.start({ process: host.hash, actor, runId: "r1" });
      await host.quiet("r1");
      // Past the side work's timer: it ended with its worker, and the handler still rests.
      await new Promise((r) => setTimeout(r, 1_000));
      expect(host.engine.rests("r1")).toBe(true);
      expect(counts.alive).toBe(0);
      expect(run.snapshot()[0].variables.side).toBeUndefined();
      expect(run.snapshot()[0].variables.workflow).toBeUndefined();
      await host.advance(HOUR, () => host.quiet("r1"));
      expect(await run.finished).toEqual({ status: "completed", event: "done" });
      const variables = run.snapshot()[0].variables;
      expect(variables.workflow).toEqual({ status: "complete", output: "woke" });
      expect(variables.side).toBeUndefined();
      // The code before the wait ran again at the wake.
      expect(variables.runs).toBe(2);
    } finally {
      await host.close();
    }
  });

  it("takes an event sent while its call was ended, once it runs again", async () => {
    const code = {
      run: async (_event: unknown, step: WorkflowStep) =>
        (await step.waitForEvent("go", { type: "go" })).payload,
    };
    const { counts, runtime } = counting();
    const host = await workflowProcess(code, {
      start: T0,
      isolate: (bundles) =>
        isolatedLoader(runtime, {
          source: async (hash) => bundles.get(hash),
          budget: { wallMs: 200 },
          poolSize: 1,
          idleMs: 500,
        }),
    });
    try {
      const actor = { kind: "person", id: "me" } as const;
      const run = await host.engine.start({ process: host.hash, actor, runId: "r1" });
      await host.quiet("r1");
      await until(() => counts.spawned === 1 && counts.alive === 0);
      expect(host.engine.rests("r1")).toBe(true);
      await run.sendEvent({ type: "go", payload: "while ended" }, { actor });
      await host.quiet("r1");
      expect(await run.finished).toEqual({ status: "completed", event: "done" });
      expect(endOf(run.snapshot()[0].variables.workflow)).toEqual({
        status: "complete",
        output: "while ended",
      });
      expect((await host.steps("r1")).map((e) => e.type)).toEqual([
        "wait_started",
        "wait_completed",
      ]);
    } finally {
      await host.close();
    }
  });

  it("ends a suspended handler once its visit exits, without running it again", async () => {
    // Its call ended in the wait; the state's `after` timer exits the visit before any wake.
    const handler = `export async function Work(ctx: any) {
  ctx.variables.runs = (ctx.variables.runs ?? 0) + 1;
  await ctx.step.waitForEvent("go", { type: "go" });
  ctx.variables.workflow = { status: "complete", output: "woke" };
}
`;
    const { counts, runtime } = counting();
    const host = await workflowProcess(
      { run: async () => undefined },
      {
        start: T0,
        files: { "handlers/main/work.ts": handler },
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
            budget: { wallMs: 200 },
            poolSize: 1,
            idleMs: 500,
          }),
      },
    );
    try {
      const actor = { kind: "person", id: "me" } as const;
      const run = await host.engine.start({ process: host.hash, actor, runId: "r1" });
      await host.quiet("r1");
      await until(() => counts.spawned === 1 && counts.alive === 0);
      await host.advance(10_000, () => host.quiet("r1"));
      expect(await run.finished).toEqual({ status: "completed", event: "late" });
      expect(run.snapshot()[0].variables.runs).toBe(1);
      expect(run.snapshot()[0].variables.workflow).toBeUndefined();
      expect(counts.spawned).toBe(1);
    } finally {
      await host.close();
    }
  });

  it("fails a handler that throws a CallSuspendedError of its own: only its loader suspends it", async () => {
    // Process code names its errors as it likes: a forged suspension must not run it again.
    const handler = `export async function Work(ctx: any) {
  ctx.variables.runs = (ctx.variables.runs ?? 0) + 1;
  await ctx.log("run");
  const forged = new Error("forged");
  forged.name = "CallSuspendedError";
  throw forged;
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
            budget: { wallMs: 300 },
            poolSize: 1,
            idleMs: 500,
          }),
      },
    );
    try {
      const actor = { kind: "person", id: "me" } as const;
      const run = await host.engine.start({ process: host.hash, actor, runId: "r1" });
      const ended = await Promise.race([
        run.finished,
        new Promise((r) => setTimeout(() => r("still running"), 1_000)),
      ]);
      expect(ended).toMatchObject({ status: "failed" });
      expect(run.snapshot()[0].variables.runs).toBe(1);
    } finally {
      await host.close();
    }
  });

  it("keeps a rest within the wall budget in its call and its worker", async () => {
    const handler = `export async function Work(ctx: any) {
  ctx.variables.runs = (ctx.variables.runs ?? 0) + 1;
  await ctx.step.sleep("short", "1 second");
  ctx.variables.workflow = { status: "complete", output: "short" };
}
`;
    const { counts, runtime } = counting();
    const host = await workflowProcess(
      { run: async () => undefined },
      {
        start: T0,
        files: { "handlers/main/work.ts": handler },
        isolate: (bundles) =>
          isolatedLoader(runtime, {
            source: async (hash) => bundles.get(hash),
            budget: { wallMs: 1_000 },
            poolSize: 1,
            idleMs: 500,
          }),
      },
    );
    try {
      const actor = { kind: "person", id: "me" } as const;
      const run = await host.engine.start({ process: host.hash, actor, runId: "r1" });
      await host.quiet("r1");
      expect(host.engine.rests("r1")).toBe(true);
      await host.advance(1_000, () => host.quiet("r1"));
      expect(await run.finished).toEqual({ status: "completed", event: "done" });
      expect(run.snapshot()[0].variables.runs).toBe(1);
      expect(counts.spawned).toBe(1);
    } finally {
      await host.close();
    }
  });

  it("never runs more workers than the pool's size while handlers sleep", async () => {
    const code = {
      run: async (_event: unknown, step: WorkflowStep) => {
        await step.sleep("nap", "1 hour");
        return step.do("after", async () => "rested");
      },
    };
    const { counts, runtime } = counting();
    const host = await workflowProcess(code, {
      start: T0,
      isolate: (bundles) =>
        isolatedLoader(runtime, {
          source: async (hash) => bundles.get(hash),
          budget: { wallMs: 200 },
          poolSize: 1,
          idleMs: 500,
        }),
    });
    try {
      const actor = { kind: "person", id: "me" } as const;
      const runs = [];
      for (const runId of ["r1", "r2", "r3"]) {
        runs.push(await host.engine.start({ process: host.hash, actor, runId }));
      }
      // Each one's rest outlasts the wall budget in turn, giving the one worker's place on.
      await until(() => ["r1", "r2", "r3"].every((runId) => host.engine.rests(runId)));
      await host.advance(HOUR, async () => {
        for (const runId of ["r1", "r2", "r3"]) await host.quiet(runId);
      });
      for (const run of runs) {
        expect(await run.finished).toEqual({ status: "completed", event: "done" });
        expect(endOf(run.snapshot()[0].variables.workflow)).toEqual({
          status: "complete",
          output: "rested",
        });
      }
      expect(counts.maxAlive).toBe(1);
    } finally {
      await host.close();
    }
  });
});
