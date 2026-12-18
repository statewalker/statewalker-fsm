// Workflow code inside an FSM state (statewalker/statewalker-root#884), test-only: a process `P`
// whose state `Work` runs the code with `ctx.step` and keeps its end in `variables.workflow`; its
// trigger then ends the run. The handler is the test's own function, put in place of the bundle's
// (workflow code written in the test, closures and all).
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import {
  createEngine,
  filesRunStore,
  importLoader,
  type LoadedProcess,
  loadStepJournal,
  manualClock,
  type StateContext,
  singleUserPolicy,
} from "../../src/core/index.ts";
import { buildLibrary, type ProcessBundle } from "../../src/definitions/index.ts";
import { nodeBundler } from "../../src/node/index.ts";
import { failureOf, type WorkflowCode } from "../../src/workflows/index.ts";
import { library, user } from "../helpers.ts";
import type { Observed } from "./scenarios.ts";

/** The end of the workflow code, as the state keeps it. */
export type WorkflowEnd = Pick<Observed, "status" | "output" | "error">;

/** A process whose leaf `Work` runs `code` (its `params` are the run's parameters). */
export async function workflowProcess(
  code: WorkflowCode,
  options: {
    start: number;
    states?: Parameters<typeof library>[0];
    transitions?: [string, string, string][];
    files?: Record<string, string>;
  },
) {
  const files = library(
    options.states ?? [
      {
        key: "Work",
        events: { done: "The workflow ended." },
        outputs: { variables: [{ name: "workflow", required: false }] },
      },
    ],
    options.transitions ?? [
      ["", "*", "Work"],
      ["Work", "done", ""],
    ],
    {
      "handlers/main/work.ts": "export async function Work(ctx: any) {}\n",
      "triggers/work.ts":
        'export const Work = { watch: ["var:workflow"], observe: (d: any) => (d.get("var:workflow") ? "done" : undefined) };\n',
      ...options.files,
    },
  );
  const built = await buildLibrary(files, { bundler: nodeBundler() });
  if (!built.valid) throw new Error(JSON.stringify(built.issues, null, 2));
  const bundles = new Map<string, ProcessBundle>(built.bundles.map((b) => [b.manifest.hash, b]));
  const base = importLoader(async (hash) => bundles.get(hash));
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
  const loader = {
    async load(hash: string): Promise<LoadedProcess> {
      const loaded = await base.load(hash);
      const main = { ...loaded.module.handlers.main, Work: handler };
      return {
        ...loaded,
        module: { ...loaded.module, handlers: { ...loaded.module.handlers, main } },
      };
    },
  };
  const runStore = filesRunStore(new MemFilesApi());
  const clock = manualClock(options.start);
  const make = () => createEngine({ runStore, clock, loader, policy: singleUserPolicy(user) });
  const settle = async () => {
    for (let i = 0; i < 20; i++) await new Promise((r) => setTimeout(r, 0));
  };
  return {
    engine: make(),
    make,
    hash: built.bundles[0].manifest.hash,
    clock,
    runStore,
    settle,
    /** Moves the engine's clock by `ms`, firing its alarm at each timer in between. */
    async advance(ms: number) {
      const end = clock.now() + ms;
      for (;;) {
        await settle();
        const at = clock.alarm;
        if (at === undefined || at > end) break;
        clock.set(Math.max(at, clock.now()));
      }
      clock.set(end);
      await settle();
    },
    /** The step events of a visit, from the instance's step journal. */
    async steps(run: string, state = "Work", visit = 1, instance = "root") {
      return (await loadStepJournal(runStore.files, run, instance)).log(state, visit);
    },
  };
}
