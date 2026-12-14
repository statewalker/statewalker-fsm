// The isolated loader's pool (statewalker-fsm#115): a worker left idle is terminated after
// `idleMs`, and the next call starts another.
import { describe, expect, it, vi } from "vitest";
import { oneLeafProcess } from "../../src/conformance/util.ts";
import {
  type IsolateRuntime,
  isolatedLoader,
  LOAD_WALL_FLOOR_MS,
  StepBudgetError,
} from "../../src/core/index.ts";
import { buildLibrary } from "../../src/definitions/index.ts";
import { nodeBundler, workerThreadRuntime } from "../../src/node/index.ts";

/** Worker threads, counting the workers started and terminated. */
function counting() {
  const counts = { spawned: 0, terminated: 0 };
  const runtime: IsolateRuntime = {
    ...workerThreadRuntime,
    spawn() {
      counts.spawned++;
      const worker = workerThreadRuntime.spawn();
      return {
        ...worker,
        terminate: () => {
          counts.terminated++;
          return worker.terminate();
        },
      };
    },
    cpuMs: (worker) => workerThreadRuntime.cpuMs?.(worker) ?? Promise.resolve(0),
  };
  return { runtime, counts };
}

const input = { data: {}, now: 0 } as never;

describe("the isolated loader's pool", () => {
  it("terminates a worker idle for idleMs, and starts another for the next call", async () => {
    const built = await buildLibrary(oneLeafProcess("P"), { bundler: nodeBundler() });
    const bundle = built.bundles[0];
    const { runtime, counts } = counting();
    const loader = isolatedLoader(runtime, { source: async () => bundle, idleMs: 50 });
    const { module } = await loader.load(bundle.manifest.hash);
    await module.triggers.Work.evaluate(input);
    expect(counts).toEqual({ spawned: 1, terminated: 0 });
    await new Promise((r) => setTimeout(r, 200));
    expect(counts).toEqual({ spawned: 1, terminated: 1 });
    await module.triggers.Work.evaluate(input);
    expect(counts.spawned).toBe(2);
    await loader.close();
  });

  it("replaces a worker that died while idle, so later calls still run", async () => {
    const files = oneLeafProcess("P");
    // Each evaluation answers, then kills its worker (an uncaught error once it is idle).
    files["P/triggers/work.ts"] =
      'export const Work = { watch: [], observe: () => { setTimeout(() => { throw new Error("late"); }, 5); return "done"; } };\n';
    const built = await buildLibrary(files, { bundler: nodeBundler() });
    const bundle = built.bundles[0];
    const { runtime, counts } = counting();
    const loader = isolatedLoader(runtime, { source: async () => bundle, poolSize: 1 });
    const { module } = await loader.load(bundle.manifest.hash);
    for (let i = 0; i < 3; i++) {
      const answer = await Promise.race([
        module.triggers.Work.evaluate(input).then((r) => r.proposal),
        new Promise((r) => setTimeout(() => r("hung"), 3_000)),
      ]);
      expect(answer).toEqual({ event: "done" });
      await new Promise((r) => setTimeout(r, 100));
    }
    // Each dead worker was terminated (a browser's error event does not end its worker).
    expect(counts.terminated).toBeGreaterThanOrEqual(3);
    await loader.close();
  }, 20_000);

  it("loads a bundle in a worker slow to start, whatever the calls' wall budget", async () => {
    const built = await buildLibrary(oneLeafProcess("P"), { bundler: nodeBundler() });
    const bundle = built.bundles[0];
    // A cold worker on a busy machine: its `loaded` answer comes 400 ms late.
    const slow: IsolateRuntime = {
      ...workerThreadRuntime,
      spawn() {
        const worker = workerThreadRuntime.spawn();
        return {
          ...worker,
          onMessage(handler) {
            worker.onMessage((message) => {
              if ((message as { t?: string }).t === "loaded")
                setTimeout(() => handler(message), 400);
              else handler(message);
            });
          },
        };
      },
    };
    const loader = isolatedLoader(slow, { source: async () => bundle, budget: { wallMs: 200 } });
    const { module } = await loader.load(bundle.manifest.hash);
    expect((await module.triggers.Work.evaluate(input)).proposal).toBeDefined();
    await loader.close();
  });

  it("stops a load that never ends at the load floor, and terminates its worker", async () => {
    const built = await buildLibrary(oneLeafProcess("P"), { bundler: nodeBundler() });
    const bundle = built.bundles[0];
    let terminated = 0;
    let spawned!: () => void;
    const started = new Promise<void>((resolve) => {
      spawned = resolve;
    });
    // A module whose top-level code never ends: its `loaded` answer never comes.
    const stuck: IsolateRuntime = {
      ...workerThreadRuntime,
      spawn() {
        const worker = workerThreadRuntime.spawn();
        queueMicrotask(spawned);
        return {
          ...worker,
          onMessage(handler) {
            worker.onMessage((message) => {
              if ((message as { t?: string }).t !== "loaded") handler(message);
            });
          },
          terminate() {
            terminated++;
            return worker.terminate();
          },
        };
      },
    };
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const loader = isolatedLoader(stuck, { source: async () => bundle, budget: { wallMs: 200 } });
      const loading = loader.load(bundle.manifest.hash);
      const outcome = loading.then(
        () => undefined,
        (error: unknown) => error,
      );
      await started; // the load's timer is set once its worker is spawned
      await vi.advanceTimersByTimeAsync(LOAD_WALL_FLOOR_MS - 1);
      expect(terminated).toBe(0);
      await vi.advanceTimersByTimeAsync(2);
      const error = await outcome;
      expect(error).toBeInstanceOf(StepBudgetError);
      expect(error).toMatchObject({ resource: "wall", limitMs: LOAD_WALL_FLOOR_MS });
      expect(terminated).toBe(1);
      await loader.close();
    } finally {
      vi.useRealTimers();
    }
  });
});
