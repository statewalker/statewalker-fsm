// Step budget scenarios (statewalker-fsm#115): a call of process code that exceeds its step budget
// is stopped, and its visit fails its `budget` check, recorded with the run. They run through the
// host's isolating loader (`ScenarioHost.budgetLoader`). A runtime that cannot enforce a resource
// says so: its loader refuses that budget with a `StepBudgetUnsupportedError`, and the scenario
// checks the refusal instead of the stop.
import {
  type BudgetRecord,
  type ProcessLoader,
  readBudgetRecord,
  type StepBudget,
  StepBudgetUnsupportedError,
} from "../core/index.ts";
import type { ProcessBundle } from "../definitions/index.ts";
import { readEntries, setup, user } from "./engine-scenarios.ts";
import type { Scenario, ScenarioHost } from "./index.ts";
import { check, json } from "./util.ts";

const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** A spin no budget-less runtime ends: the call never returns. */
const SPIN = "  for (;;) {}";

/**
 * `P`: one leaf `Work`, whose run ends on `done` or fails on `failed`. `handler` and `trigger` are
 * the bodies of Work's handler and of its trigger's observation (given `d`); `limits` go to its
 * manifest.
 */
function budgetLibrary(
  handler: string,
  trigger: string,
  limits?: Record<string, unknown>,
): Record<string, string> {
  return {
    "P/process.json": file({
      name: "P",
      version: 1,
      description: "A budgeted process.",
      ...(limits ? { limits } : {}),
    }),
    "P/process.fsm.json": file({
      key: "P",
      description: "A budgeted process.",
      outcome: "Done.",
      transitions: [
        ["", "*", "Work"],
        ["Work", "done", ""],
        ["*", "failed", ""],
      ],
      states: [
        {
          key: "Work",
          description: "Work.",
          outcome: "Worked.",
          events: { done: "Done." },
          outputs: { variables: [{ name: "worked", description: "Whether it worked." }] },
        },
      ],
    }),
    "P/handlers/main/work.ts": [`export async function Work(ctx: any) {`, handler, `}`, ``].join(
      "\n",
    ),
    "P/triggers/work.ts": [
      `export const Work = {`,
      `  watch: ["var:worked"],`,
      `  observe(d: any) {`,
      trigger,
      `  },`,
      `};`,
      ``,
    ].join("\n"),
  };
}

const WORK = `  ctx.variables.worked = true;`;
const DONE = `    return d.get("var:worked") ? "done" : undefined;`;

/**
 * The host's loader for `budget`, or undefined when its runtime refuses the budget's `resource`
 * (checked to be said explicitly, by a `StepBudgetUnsupportedError`).
 */
function budgetLoader(
  host: ScenarioHost,
  budget: StepBudget,
  resource: "cpu" | "wall",
): ((bundles: Map<string, ProcessBundle>) => ProcessLoader) | undefined {
  const make = host.budgetLoader;
  check(make, "the host gives no isolating loader (ScenarioHost.budgetLoader)");
  try {
    make(new Map(), budget);
  } catch (error) {
    if (
      error instanceof StepBudgetUnsupportedError ||
      (error as Error)?.name === "StepBudgetUnsupportedError"
    ) {
      check(
        (error as StepBudgetUnsupportedError).resource === resource,
        `the loader refused another resource than ${resource}: ${(error as Error).message}`,
      );
      return undefined;
    }
    throw error;
  }
  return (bundles) => make(bundles, budget);
}

/**
 * What a scenario checks on a runtime that refused its budget: the same process, its code within
 * any budget, runs to its end on the host's own loader (and the replay-everything mode checks it).
 */
async function refused(host: ScenarioHost) {
  const s = await setup(host, budgetLibrary(WORK, DONE));
  const run = await s.engine.start({
    process: s.hashes.get("P") as string,
    actor: user,
    runId: "r1",
  });
  const end = await run.finished;
  await s.history.settled("r1");
  check(end.status === "completed", `the run must end: ${json(end)}`);
}

/** Runs `files` with the host's loader for `budget`; the budget record of its failed step. */
async function runOver(
  host: ScenarioHost,
  files: Record<string, string>,
  loader: (bundles: Map<string, ProcessBundle>) => ProcessLoader,
) {
  const s = await setup(host, files, { loader });
  const started = Date.now();
  const run = await s.engine.start({
    process: s.hashes.get("P") as string,
    actor: user,
    runId: "r1",
  });
  const end = await run.finished;
  const elapsed = Date.now() - started;
  await s.history.settled("r1");
  const steps = (await readEntries(s.history, "r1")).filter((e) => e.type === "step");
  return { end, elapsed, steps };
}

/** Checks the run failed its `budget` check with `expected`, within `bound` ms of wall time. */
function checkStopped(
  outcome: Awaited<ReturnType<typeof runOver>>,
  expected: BudgetRecord,
  bound: number,
) {
  const { end, elapsed, steps } = outcome;
  check(end.status === "failed", `the run must fail: ${json(end)}`);
  const failed = steps.find((s) => s.event === "failed");
  const record = readBudgetRecord(failed?.facts);
  check(
    failed?.source === "check" && json(record) === json(expected),
    `a failed budget check ${json(expected)}: ${json(steps)}`,
  );
  check(elapsed < bound, `stopped within ${bound} ms, took ${elapsed} ms`);
}

/**
 * The bound on a stopped run's wall time: the budget, then the replay-everything mode's reloads
 * (each runs the code again, to its budget), with room for a slow runtime.
 */
const BOUND = 20_000;

export const budgetScenarios: Scenario[] = [
  {
    name: "budgets: a CPU-bound handler is stopped by its CPU budget, and the run records it",
    replay: true,
    async run(host) {
      const loader = budgetLoader(host, { cpuMs: 100, wallMs: 10_000 }, "cpu");
      if (!loader) return refused(host);
      const outcome = await runOver(host, budgetLibrary(SPIN, DONE), loader);
      const expected = { call: "handler", state: "Work", resource: "cpu", limitMs: 100 } as const;
      checkStopped(outcome, expected, BOUND);
    },
  },
  {
    name: "budgets: a CPU-bound trigger is stopped by its CPU budget, and the run records it",
    replay: true,
    async run(host) {
      const loader = budgetLoader(host, { cpuMs: 100, wallMs: 10_000 }, "cpu");
      if (!loader) return refused(host);
      const outcome = await runOver(host, budgetLibrary(WORK, SPIN), loader);
      const expected = { call: "trigger", state: "Work", resource: "cpu", limitMs: 100 } as const;
      checkStopped(outcome, expected, BOUND);
    },
  },
  {
    name: "budgets: a CPU-bound handler is stopped by its wall-time budget",
    replay: true,
    async run(host) {
      const loader = budgetLoader(host, { wallMs: 200 }, "wall");
      if (!loader) return refused(host);
      const outcome = await runOver(host, budgetLibrary(SPIN, DONE), loader);
      const expected = { call: "handler", state: "Work", resource: "wall", limitMs: 200 } as const;
      checkStopped(outcome, expected, BOUND);
    },
  },
  {
    name: "budgets: a CPU-bound trigger is stopped by its wall-time budget",
    replay: true,
    async run(host) {
      const loader = budgetLoader(host, { wallMs: 200 }, "wall");
      if (!loader) return refused(host);
      const outcome = await runOver(host, budgetLibrary(WORK, SPIN), loader);
      const expected = { call: "trigger", state: "Work", resource: "wall", limitMs: 200 } as const;
      checkStopped(outcome, expected, BOUND);
    },
  },
  {
    name: "budgets: a handler that waits past its CPU budget, within its wall time, ends",
    replay: true,
    async run(host) {
      const loader = budgetLoader(host, { cpuMs: 50, wallMs: 10_000 }, "cpu");
      if (!loader) return refused(host);
      // It waits 300 ms (a pending timer) and uses almost no CPU.
      const wait = `  await new Promise((r) => setTimeout(r, 300));\n${WORK}`;
      const { end, steps } = await runOver(host, budgetLibrary(wait, DONE), loader);
      check(end.status === "completed", `the run must end: ${json({ end, steps })}`);
    },
  },
  {
    name: "budgets: a process's manifest lowers the wall-time budget of its calls (statewalker-fsm#190)",
    replay: true,
    async run(host) {
      const loader = budgetLoader(host, { wallMs: 10_000 }, "wall");
      if (!loader) return refused(host);
      const files = budgetLibrary(SPIN, DONE, { stepWallMs: 200 });
      const outcome = await runOver(host, files, loader);
      const expected = { call: "handler", state: "Work", resource: "wall", limitMs: 200 } as const;
      checkStopped(outcome, expected, BOUND);
    },
  },
  {
    name: "budgets: a process's manifest lowers the CPU budget of its calls (statewalker-fsm#190)",
    replay: true,
    async run(host) {
      const loader = budgetLoader(host, { cpuMs: 5_000, wallMs: 10_000 }, "cpu");
      if (!loader) return refused(host);
      const outcome = await runOver(host, budgetLibrary(WORK, SPIN, { stepCpuMs: 100 }), loader);
      const expected = { call: "trigger", state: "Work", resource: "cpu", limitMs: 100 } as const;
      checkStopped(outcome, expected, BOUND);
    },
  },
  {
    name: "budgets: a process's manifest never raises the host's budget (statewalker-fsm#190)",
    replay: true,
    async run(host) {
      const loader = budgetLoader(host, { wallMs: 200 }, "wall");
      if (!loader) return refused(host);
      const files = budgetLibrary(SPIN, DONE, { stepWallMs: 10_000 });
      const outcome = await runOver(host, files, loader);
      const expected = { call: "handler", state: "Work", resource: "wall", limitMs: 200 } as const;
      checkStopped(outcome, expected, BOUND);
    },
  },
  {
    name: "budgets: a process's CPU budget, where the host enforces none, does not stop its run (statewalker-fsm#190)",
    replay: true,
    async run(host) {
      const loader = budgetLoader(host, { wallMs: 10_000 }, "wall");
      if (!loader) return refused(host);
      // Its code is within any budget: the run ends on every runtime, whether or not it measures
      // CPU time; one that does not, ignores the manifest's CPU budget rather than refuse the process.
      const files = budgetLibrary(WORK, DONE, { stepCpuMs: 1_000 });
      const { end, steps } = await runOver(host, files, loader);
      check(end.status === "completed", `the run must end: ${json({ end, steps })}`);
    },
  },
  {
    name: "budgets: an isolating loader states the budget it enforces",
    replay: false, // it starts no run
    async run(host) {
      const make = host.budgetLoader;
      check(make, "the host gives no isolating loader (ScenarioHost.budgetLoader)");
      for (const budget of [{ wallMs: 200 }, { cpuMs: 100, wallMs: 300 }] as StepBudget[]) {
        let loader: ProcessLoader;
        try {
          loader = make(new Map(), budget);
        } catch (error) {
          check((error as Error)?.name === "StepBudgetUnsupportedError", String(error));
          continue;
        }
        // What the host leaves out is the default (DEFAULT_STEP_BUDGET), where the runtime measures it.
        const stated = loader.budget as Record<string, number> | undefined;
        check(
          Object.entries(budget).every(([k, v]) => stated?.[k] === v),
          `the loader states ${json(loader.budget)}, given ${json(budget)}`,
        );
      }
    },
  },
];
