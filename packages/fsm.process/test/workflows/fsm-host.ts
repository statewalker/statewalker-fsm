// Workflow code inside an FSM state (statewalker/statewalker-root#884), test-only, on Node: the
// process of fsm-run.ts, built with Node's bundler. The handler is the test's own function, put in
// place of the bundle's (workflow code written in the test, closures and all); or, given a loader
// (`isolate`), it is the bundle's: the code is shipped as source and runs wherever the loader runs
// process code (statewalker/statewalker-fsm#474).
import {
  importLoader,
  type LoadedProcess,
  type ProcessLoader,
  type StateContext,
} from "../../src/core/index.ts";
import type { ProcessBundle } from "../../src/definitions/index.ts";
import { nodeBundler } from "../../src/node/index.ts";
import { failureOf, type WorkflowCode } from "../../src/workflows/index.ts";
import { type WorkflowEnd, workflowFiles, workflowHost, workSource } from "./fsm-run.ts";

export { endOf, type WorkflowEnd, workSource } from "./fsm-run.ts";

/** A process whose leaf `Work` runs `code` (its `params` are the run's parameters). */
export async function workflowProcess(
  code: WorkflowCode,
  options: {
    start: number;
    states?: NonNullable<Parameters<typeof workflowFiles>[1]>["states"];
    transitions?: [string, string, string][];
    files?: Record<string, string>;
    /** Runs the bundle's own handler, with `code` as its source, through this loader. */
    isolate?: (bundles: Map<string, ProcessBundle>) => ProcessLoader;
  },
) {
  const files = workflowFiles(
    options.isolate ? workSource(code) : "export async function Work(ctx: any) {}\n",
    options,
  );
  const handler = async (ctx: StateContext) => {
    let end: WorkflowEnd;
    try {
      const event = {
        payload: structuredClone(ctx.variables.params ?? {}),
        timestamp: new Date(ctx.now()),
        instanceId: "i1",
      };
      const output = await code.run(event, ctx.step);
      end = { status: "complete", output: structuredClone(output) ?? null };
    } catch (e) {
      // The visit exited (its steps were aborted): nothing to record.
      if (String((e as Error)?.message).startsWith("WorkflowAbortedError")) return;
      end = { status: "errored", error: failureOf(e) };
    }
    ctx.variables.workflow = end;
  };
  /** The bundle's processes, `Work`'s handler replaced by the test's own function. */
  const inProcess = (bundles: Map<string, ProcessBundle>): ProcessLoader => {
    const base = importLoader(async (hash) => bundles.get(hash));
    return {
      async load(hash: string): Promise<LoadedProcess> {
        const loaded = await base.load(hash);
        const main = { ...loaded.module.handlers.main, Work: handler };
        return {
          ...loaded,
          module: { ...loaded.module, handlers: { ...loaded.module.handlers, main } },
        };
      },
    };
  };
  return workflowHost(files, {
    start: options.start,
    bundler: nodeBundler(),
    loader: options.isolate ?? inProcess,
  });
}
