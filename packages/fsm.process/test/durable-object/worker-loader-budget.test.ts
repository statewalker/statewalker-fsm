// The Worker Loader's step budget (statewalker-fsm#115), against a stand-in of a runtime that
// enforces a loaded worker's `limits` (Cloudflare's): local workerd enforces none, so the budget
// is refused there; with `runtimeLimits` the CPU budget goes to the worker's `limits`, the
// runtime's CPU error becomes a StepBudgetError, the wall budget is a race, and a stopped call
// leaves its worker behind.
import { describe, expect, it } from "vitest";
import { oneLeafProcess } from "../../src/conformance/util.ts";
import {
  STEP_HOST,
  type StateContext,
  StepBudgetError,
  StepBudgetUnsupportedError,
  type StepHost,
} from "../../src/core/index.ts";
import { buildLibrary, type ProcessBundle } from "../../src/definitions/index.ts";
import {
  type WorkerCodeLike,
  type WorkerLoaderLike,
  workerLoaderProcessLoader,
} from "../../src/durable-object/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

async function bundle(): Promise<ProcessBundle> {
  const built = await buildLibrary(oneLeafProcess("P"), { bundler: nodeBundler() });
  return built.bundles[0];
}

/** A Worker Loader whose workers answer `evaluate` with `answer` (by the worker's id). */
function standIn(answer: (id: string) => Promise<unknown>) {
  const loaded: Array<{ id: string; code: WorkerCodeLike }> = [];
  const loader: WorkerLoaderLike = {
    get(id, getCode) {
      return {
        getEntrypoint: () => ({
          async describe() {
            loaded.push({ id, code: await getCode() });
            return { triggers: { Work: { watch: [], kind: "observe" } }, handlers: {} };
          },
          evaluate: () => answer(id),
        }),
      };
    },
  };
  return { loader, loaded };
}

const input = { data: {}, now: 0 } as never;

describe("workerLoaderProcessLoader's step budget", () => {
  it("is refused where the runtime enforces no limits (local workerd)", () => {
    const { loader } = standIn(async () => ({}));
    const make = (budget: object) =>
      workerLoaderProcessLoader({ loader, source: async () => undefined, budget });
    expect(() => make({ cpuMs: 10 })).toThrow(StepBudgetUnsupportedError);
    expect(() => make({ wallMs: 10 })).toThrow(StepBudgetUnsupportedError);
    expect(workerLoaderProcessLoader({ loader, source: async () => undefined }).budget).toBe(
      undefined,
    );
  });

  it("gives the CPU budget to the worker's limits, and stops a call over it", async () => {
    const b = await bundle();
    const { loader, loaded } = standIn(async (id) => {
      if (id.endsWith(":1")) return { proposal: undefined };
      throw new Error("Worker exceeded CPU time limit.");
    });
    const processes = workerLoaderProcessLoader({
      loader,
      source: async () => b,
      budget: { cpuMs: 50, wallMs: 1_000 },
      runtimeLimits: true,
    });
    expect(processes.budget).toEqual({ cpuMs: 50, wallMs: 1_000 });
    const { module } = await processes.load(b.manifest.hash);
    expect(loaded[0].code.limits).toEqual({ cpuMs: 50 });
    const stopped = await module.triggers.Work.evaluate(input).catch((e) => e);
    expect(stopped).toBeInstanceOf(StepBudgetError);
    expect(stopped).toMatchObject({ resource: "cpu", limitMs: 50 });
    // The next call goes to a new worker.
    await expect(module.triggers.Work.evaluate(input)).resolves.toEqual({ proposal: undefined });
  });

  it("stops a call over its wall budget", async () => {
    const b = await bundle();
    const { loader } = standIn(() => new Promise(() => {}));
    const processes = workerLoaderProcessLoader({
      loader,
      source: async () => b,
      budget: { wallMs: 30 },
      runtimeLimits: true,
    });
    const { module } = await processes.load(b.manifest.hash);
    const stopped = await module.triggers.Work.evaluate(input).catch((e) => e);
    expect(stopped).toMatchObject({ name: "StepBudgetError", resource: "wall", limitMs: 30 });
  });

  it("passes another error through", async () => {
    const b = await bundle();
    const { loader } = standIn(async () => {
      throw new Error("boom");
    });
    const processes = workerLoaderProcessLoader({
      loader,
      source: async () => b,
      budget: { cpuMs: 50 },
      runtimeLimits: true,
    });
    const { module } = await processes.load(b.manifest.hash);
    await expect(module.triggers.Work.evaluate(input)).rejects.toThrow("boom");
  });

  it("does not run the wall budget while a handler rests in its steps (statewalker-fsm#474)", async () => {
    const b = await bundle();
    const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
    // The handler's step host: the test says when its handler rests.
    let resting = false;
    const listeners = new Set<(resting: boolean) => void>();
    const rest = (now: boolean) => {
      resting = now;
      for (const listener of listeners) listener(now);
    };
    const stepHost = {
      resting: () => resting,
      onRest: (listener: (resting: boolean) => void) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    } as Partial<StepHost> as StepHost;
    const symbols: number[] = [];
    // The handler works 40 ms, rests 200 ms, works 40 ms: more than its 100 ms of wall in all.
    const loader: WorkerLoaderLike = {
      get: () => ({
        getEntrypoint: () => ({
          describe: async () => ({ triggers: {}, handlers: { main: ["Work"] } }),
          async run(_kind: string, _layer: string, _key: string, _d: unknown, host: object) {
            symbols.push(Object.getOwnPropertySymbols(host).length);
            await pause(40);
            rest(true);
            await pause(200);
            rest(false);
            await pause(40);
            return {};
          },
        }),
      }),
    };
    const processes = workerLoaderProcessLoader({
      loader,
      source: async () => b,
      budget: { wallMs: 100 },
      runtimeLimits: true,
    });
    const { module } = await processes.load(b.manifest.hash);
    const ctx = {
      state: { key: "Work" },
      visit: 1,
      variables: {},
      now: () => 0,
      [STEP_HOST]: stepHost,
    } as unknown as StateContext;
    await expect(module.handlers.main.Work(ctx)).resolves.toBeUndefined();
    // What marks a call's rests stays on the engine's side of RPC.
    expect(symbols).toEqual([0]);
    expect(listeners.size).toBe(0);
  });
});
