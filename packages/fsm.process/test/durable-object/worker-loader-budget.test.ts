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

/** `P`'s bundle; `limits` go to its manifest. */
async function bundle(limits?: Record<string, unknown>): Promise<ProcessBundle> {
  const files = oneLeafProcess("P");
  if (limits) {
    const manifest = JSON.parse(files["P/process.json"]);
    files["P/process.json"] = JSON.stringify({ ...manifest, limits });
  }
  const built = await buildLibrary(files, { bundler: nodeBundler() });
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

  it("lowers the budget to the process's own (limits.stepCpuMs, limits.stepWallMs; statewalker-fsm#190)", async () => {
    const b = await bundle({ stepCpuMs: 20, stepWallMs: 30 });
    const { loader, loaded } = standIn(() => new Promise(() => {}));
    const processes = workerLoaderProcessLoader({
      loader,
      source: async () => b,
      budget: { cpuMs: 50, wallMs: 1_000 },
      runtimeLimits: true,
    });
    // The loader states the host's budget; each process's calls run under its own.
    expect(processes.budget).toEqual({ cpuMs: 50, wallMs: 1_000 });
    const { module } = await processes.load(b.manifest.hash);
    expect(loaded[0].code.limits).toEqual({ cpuMs: 20 });
    const stopped = await module.triggers.Work.evaluate(input).catch((e) => e);
    expect(stopped).toMatchObject({ name: "StepBudgetError", resource: "wall", limitMs: 30 });
  });

  it("never lets a process raise the host's budget, nor set one the host does not enforce", async () => {
    const raised = await bundle({ stepCpuMs: 5_000 });
    const { loader, loaded } = standIn(async () => ({}));
    const enforced = workerLoaderProcessLoader({
      loader,
      source: async () => raised,
      budget: { cpuMs: 50 },
      runtimeLimits: true,
    });
    await enforced.load(raised.manifest.hash);
    expect(loaded[0].code.limits).toEqual({ cpuMs: 50 });
    // Local workerd enforces nothing: a process's own budget is not refused, and not enforced.
    const local = standIn(async () => ({}));
    const unenforced = workerLoaderProcessLoader({
      loader: local.loader,
      source: async () => raised,
    });
    await unenforced.load(raised.manifest.hash);
    expect(local.loaded[0].code.limits).toBeUndefined();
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

  /** A handler's step host whose rests the test sets, over a visit's abort signal. */
  const restsOf = () => {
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
      signal: new AbortController().signal,
    } as Partial<StepHost> as StepHost;
    return { rest, stepHost, listeners };
  };
  const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
  /** A Worker Loader whose handler `Work` is `run`. */
  const handlerLoader = (
    run: (host: { call(...a: unknown[]): Promise<unknown> }) => Promise<unknown>,
  ): WorkerLoaderLike => ({
    get: () => ({
      getEntrypoint: () => ({
        describe: async () => ({ triggers: {}, handlers: { main: ["Work"] } }),
        run: (_kind: string, _layer: string, _key: string, _d: unknown, host: never) => run(host),
      }),
    }),
  });
  const contextOf = (stepHost: StepHost, log: (m: string) => void = () => {}) =>
    ({
      state: { key: "Work" },
      visit: 1,
      variables: {},
      now: () => 0,
      log,
      [STEP_HOST]: stepHost,
    }) as unknown as StateContext;

  it("gives each stretch of work after a rest the whole wall budget (statewalker-fsm#474)", async () => {
    const b = await bundle();
    const { rest, stepHost, listeners } = restsOf();
    const symbols: number[] = [];
    let runs = 0;
    // The handler works 40 ms, rests 50 ms, works 80 ms: more than its 100 ms of wall in all.
    const loader = handlerLoader(async (host) => {
      runs++;
      symbols.push(Object.getOwnPropertySymbols(host).length);
      await pause(40);
      rest(true);
      await pause(50);
      rest(false);
      await pause(80);
      return {};
    });
    const processes = workerLoaderProcessLoader({
      loader,
      source: async () => b,
      budget: { wallMs: 100 },
      runtimeLimits: true,
    });
    const { module } = await processes.load(b.manifest.hash);
    await expect(module.handlers.main.Work(contextOf(stepHost))).resolves.toBeUndefined();
    expect(runs).toBe(1);
    // What marks a call's rests stays on the engine's side of RPC.
    expect(symbols).toEqual([0]);
    expect(listeners.size).toBe(0);
  });

  it("ends a call that rests past its wall budget, and runs it again at the wake (statewalker-fsm#482)", async () => {
    const b = await bundle();
    const { rest, stepHost, listeners } = restsOf();
    const logged: string[] = [];
    const late: unknown[] = [];
    let runs = 0;
    // The first call rests, and its code goes on beside the wait: past the wall budget, the call
    // ends, and what its code calls afterwards is refused. The wake runs the handler again.
    const loader = handlerLoader(async (host) => {
      runs++;
      if (runs > 1) return {};
      rest(true);
      await pause(150);
      late.push(await host.call(undefined, "log", "late"));
      return new Promise(() => {});
    });
    const processes = workerLoaderProcessLoader({
      loader,
      source: async () => b,
      budget: { wallMs: 100 },
      runtimeLimits: true,
    });
    const { module } = await processes.load(b.manifest.hash);
    const done = module.handlers.main.Work(contextOf(stepHost, (m) => logged.push(m)));
    await pause(200);
    expect(runs).toBe(1);
    expect(late).toEqual([{ error: expect.objectContaining({ message: expect.any(String) }) }]);
    expect(logged).toEqual([]);
    rest(false);
    await expect(done).resolves.toBeUndefined();
    expect(runs).toBe(2);
    expect(listeners.size).toBe(0);
  });
});
