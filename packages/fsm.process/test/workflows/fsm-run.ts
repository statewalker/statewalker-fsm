// Workflow code inside an FSM state, on any runtime (statewalker/statewalker-root#884,
// statewalker/statewalker-fsm#474), test-only: a process `P` whose state `Work` runs the code with
// `ctx.step` and keeps its end in `variables.workflow`; its trigger then ends the run. Isomorphic:
// the Node tests (fsm-host.ts) and the workerd test worker (test/workerd/worker.ts) use it.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import {
  type Actor,
  createEngine,
  filesRunStore,
  loadStepJournal,
  manualClock,
  type ProcessLoader,
  type RunStore,
  singleUserPolicy,
} from "../../src/core/index.ts";
import { type Bundler, buildLibrary, type ProcessBundle } from "../../src/definitions/index.ts";
import { failureOf, type WorkflowCode } from "../../src/workflows/index.ts";
import type { Observed, Scenario } from "./scenarios.ts";

/** The end of the workflow code, as the state keeps it. */
export type WorkflowEnd = Pick<Observed, "status" | "output" | "error">;

export const user: Actor = { kind: "person", id: "me" };

type StateSpec = { key: string } & Record<string, unknown>;

/** The library of `P`: `Work`'s handler is `handler` (its source); `files` add or replace files. */
export function workflowFiles(
  handler: string,
  options: {
    states?: StateSpec[];
    transitions?: [string, string, string][];
    files?: Record<string, string>;
  } = {},
): Record<string, string> {
  const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
  const states = options.states ?? [
    {
      key: "Work",
      events: { done: "The workflow ended." },
      outputs: { variables: [{ name: "workflow", required: false }] },
    },
  ];
  const files: Record<string, string> = {
    "P/process.json": json({ name: "P", version: 1, description: "A test process." }),
    "P/process.fsm.json": json({
      key: "P",
      description: "The test process.",
      outcome: "Done.",
      transitions: options.transitions ?? [
        ["", "*", "Work"],
        ["Work", "done", ""],
      ],
      states: states.map((s) => ({ description: `${s.key}.`, outcome: "Done.", ...s })),
    }),
  };
  const code: Record<string, string> = {
    "handlers/main/work.ts": handler,
    "triggers/work.ts":
      'export const Work = { watch: ["var:workflow"], observe: (d: any) => (d.get("var:workflow") ? "done" : undefined) };\n',
    ...options.files,
  };
  for (const [path, text] of Object.entries(code)) files[`P/${path}`] = text;
  return files;
}

/**
 * An engine over the library `files` (built with `bundler`), its processes loaded by `loader`, its
 * clock manual from `start`; its run store in memory unless given.
 */
export async function workflowHost(
  files: Record<string, string>,
  options: {
    start: number;
    bundler: Bundler;
    loader: (bundles: Map<string, ProcessBundle>) => ProcessLoader;
    runStore?: RunStore;
  },
) {
  const built = await buildLibrary(files, { bundler: options.bundler });
  if (!built.valid) throw new Error(JSON.stringify(built.issues, null, 2));
  const bundles = new Map<string, ProcessBundle>(built.bundles.map((b) => [b.manifest.hash, b]));
  const loader = options.loader(bundles);
  const runStore = options.runStore ?? filesRunStore(new MemFilesApi());
  const clock = manualClock(options.start);
  const make = () => createEngine({ runStore, clock, loader, policy: singleUserPolicy(user) });
  const settle = async () => {
    for (let i = 0; i < 20; i++) await new Promise((r) => setTimeout(r, 0));
  };
  const first = make();
  return {
    engine: first,
    make,
    hash: built.bundles[0].manifest.hash,
    clock,
    runStore,
    settle,
    /**
     * Moves the engine's clock by `ms`, firing its alarm at each timer in between, letting the
     * engine settle (`until`, by default a few turns of the event loop) before each.
     */
    async advance(ms: number, until: () => Promise<void> = settle) {
      const end = clock.now() + ms;
      for (;;) {
        await until();
        const at = clock.alarm;
        if (at === undefined || at > end) break;
        clock.set(Math.max(at, clock.now()));
      }
      clock.set(end);
      await until();
    },
    /** Closes the loader, if it has workers to close. */
    async close() {
      await (loader as { close?: () => Promise<void> }).close?.();
    },
    /**
     * Waits until the run is quiet: nothing changes for a few polls in a row (whether it ended or
     * rests, its alarm, its step log), more of them while it neither ended nor rests (a worker
     * starting, a callback at work). Code in another isolate answers in its own time.
     */
    async quiet(run: string, engine: ReturnType<typeof make> = first) {
      let last = "";
      let still = 0;
      let settled = false;
      for (let i = 0; i < 2_000 && still < (settled ? 8 : 50); i++) {
        await new Promise((r) => setTimeout(r, 2));
        const ended = !engine.snapshot(run);
        settled = ended || engine.rests(run);
        const log = ended ? 0 : (await loadStepJournal(runStore.files, run, "root")).log("Work", 1);
        const now = JSON.stringify([settled, clock.alarm, log]);
        still = now === last ? still + 1 : 0;
        last = now;
      }
    },
    /** The step events of a visit, from the instance's step journal. */
    async steps(run: string, state = "Work", visit = 1, instance = "root") {
      return (await loadStepJournal(runStore.files, run, instance)).log(state, visit);
    },
  };
}

/**
 * The scenario run in `host`: the run's end and the step events of its handler, as observed
 * (`Observed`). The engine is told the time and the events the scenario drives.
 */
export async function observeIn(
  host: Awaited<ReturnType<typeof workflowHost>>,
  s: Scenario,
): Promise<Observed> {
  const run = await host.engine.start({
    process: host.hash,
    actor: user,
    parameters: { params: s.params ?? {} },
    runId: "r1",
  });
  const quiet = () => host.quiet("r1");
  try {
    await quiet();
    await s.drive({
      advance: (ms) => host.advance(ms, quiet),
      send: async (type, payload) => {
        await run.sendEvent({ type, payload }, { actor: run.owner });
        await quiet();
      },
    });
    await quiet();
    const steps = await host.steps("r1");
    const end = await Promise.race([run.finished, quiet().then(() => undefined)]);
    if (!end) throw new Error("the run did not end");
    return { ...endOf(run.snapshot()[0]?.variables.workflow), steps };
  } finally {
    await host.close();
  }
}

/**
 * The handler `Work` as process code: it runs `code` (its source) with `ctx.step` and keeps its
 * end in `variables.workflow`, an error as thrown (`thrown`, which `endOf` reads).
 */
export function workSource(code: WorkflowCode): string {
  const source = code.run.toString();
  const run = /^(async\s+)?run\s*\(/.test(source) ? `({ ${source} }).run` : source;
  return `const run = ${run};
export async function Work(ctx: any) {
  let end;
  try {
    const event = {
      payload: structuredClone(ctx.variables.params ?? {}),
      timestamp: new Date(ctx.now()),
      instanceId: "i1",
    };
    const output = await run(event, ctx.step);
    end = { status: "complete", output: structuredClone(output) ?? null };
  } catch (e: any) {
    // The visit exited (its steps were aborted): nothing to record.
    if (String(e?.message).startsWith("WorkflowAbortedError")) return;
    end = { status: "errored", thrown: { name: e?.name, message: e?.message } };
  }
  ctx.variables.workflow = end;
}
`;
}

/** The end the state kept: `workSource`'s error as the instance's (`failureOf`). */
export function endOf(kept: unknown): WorkflowEnd {
  const { thrown, ...end } = kept as WorkflowEnd & { thrown?: { name: string; message: string } };
  return thrown
    ? { ...end, error: failureOf(Object.assign(new Error(thrown.message), thrown)) }
    : end;
}
