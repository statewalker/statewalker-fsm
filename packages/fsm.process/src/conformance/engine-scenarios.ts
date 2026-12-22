// Engine scenarios: a process library, the acts of a client and the results expected (history
// entries, run status). They run with a manual clock and the host's run store.

import { webrunVcs } from "../adapters/vcs/index.ts";
import {
  type AccessPolicy,
  type Actor,
  type AgentStates,
  type Clock,
  createEngine,
  type Engine,
  type EngineLimits,
  type FileCeilings,
  importLoader,
  type JobExecutor,
  manualClock,
  type Pacer,
  type ProcessLoader,
  type RunStore,
  singleUserPolicy,
  type UploadCheck,
} from "../core/index.ts";
import { buildLibrary, type ProcessBundle } from "../definitions/index.ts";
import {
  type ArchiveStore,
  createHistory,
  type History,
  type HistoryEntry,
} from "../history/index.ts";
import { createStateViews, type StateViews } from "../hitl/index.ts";
import { requestSurfaces } from "../views/index.ts";
import type { Scenario, ScenarioHost } from "./index.ts";
import { check, json } from "./util.ts";

const START = Date.UTC(2026, 0, 1);
export const user: Actor = { kind: "person", id: "author" };

export type Setup = {
  engine: Engine;
  history: History;
  /** The engine's state views (A2UI), when the setup asked for them. */
  views?: StateViews;
  clock: ReturnType<typeof manualClock>;
  runStore: RunStore;
  /** The definition hash of each process, by name. */
  hashes: Map<string, string>;
  /** Another engine with its own history over the same run store, clock and bundles. */
  another(overrides?: { jobs?: Record<string, JobExecutor> }): {
    engine: Engine;
    history: History;
    views?: StateViews;
  };
};

/** Builds `files`, and creates an engine over the host's run store with a manual clock. */
export async function setup(
  host: ScenarioHost,
  files: Record<string, string>,
  options: {
    limits?: EngineLimits;
    policy?: AccessPolicy;
    views?: boolean;
    agents?: AgentStates;
    uploadCheck?: UploadCheck;
    fileCeilings?: FileCeilings;
    /** The host's job executors, by kind. */
    jobs?: Record<string, JobExecutor>;
    /** Whether the engines hold only the hot set of a run (the engine's default: true). */
    hotSet?: boolean;
    /**
     * Wraps the run store each engine of the scenario sees (the replay's copies too), e.g. to make
     * some of its writes fail. The scenario's own `runStore` stays the host's.
     */
    store?: (store: RunStore) => RunStore;
    /** The loader over the built bundles, in place of the host's. */
    loader?: (bundles: Map<string, ProcessBundle>) => ProcessLoader;
    /** The archive store of every history of the scenario (`history.archive`). */
    archive?: ArchiveStore;
    /** The pacer of every engine of the scenario: their commits run in its slices. */
    pacer?: Pacer;
    /** Entries between two run commits of every history of the scenario (`commitEntries`). */
    commitEntries?: number;
  } = {},
): Promise<Setup> {
  const built = await buildLibrary(files, { bundler: host.bundler });
  check(built.valid, `the library must build: ${json(built.issues)}`);
  const byHash = new Map<string, ProcessBundle>(built.bundles.map((b) => [b.manifest.hash, b]));
  const hashes = new Map(built.bundles.map((b) => [b.manifest.name, b.manifest.hash]));
  const runStore = await host.runStore();
  const clock = manualClock(START);
  const loader =
    options.loader?.(byHash) ??
    host.loader?.(byHash) ??
    importLoader(async (hash) => byHash.get(hash));
  const engines = (
    given: RunStore,
    clock: Clock,
    jobs = options.jobs,
    wrap: (loader: ProcessLoader) => ProcessLoader = (l) => l,
  ) => {
    const runStore = options.store?.(given) ?? given;
    const history = createHistory(runStore, {
      vcs: webrunVcs({ reflog: false }),
      ...(options.archive ? { archive: options.archive } : {}),
      ...(options.commitEntries ? { commitEntries: options.commitEntries } : {}),
    });
    const views = options.views ? createStateViews({ surfaces: requestSurfaces }) : undefined;
    const engine = createEngine({
      runStore,
      clock,
      loader: wrap(loader),
      policy: options.policy ?? singleUserPolicy(user),
      extensions: [history.extension, ...(views ? [views.extension] : [])],
      ...(options.limits ? { limits: options.limits } : {}),
      ...(options.agents ? { agents: options.agents } : {}),
      ...(options.uploadCheck ? { uploadCheck: options.uploadCheck } : {}),
      ...(options.fileCeilings ? { fileCeilings: options.fileCeilings } : {}),
      ...(jobs ? { jobs } : {}),
      ...(options.hotSet !== undefined ? { hotSet: options.hotSet } : {}),
      ...(options.pacer ? { pacer: options.pacer } : {}),
    });
    return { engine, history, ...(views ? { views } : {}) };
  };
  // Every engine of the scenario is checked in the replay-everything mode when the host asks.
  const another = (overrides: { jobs?: Record<string, JobExecutor> } = {}) => {
    const made = engines(runStore, clock, overrides.jobs ?? options.jobs);
    host.replay?.attach(made.engine, {
      runStore,
      history: made.history,
      clock,
      copyStore: host.runStore,
      engines: (store, at, wrap) => engines(store, at, overrides.jobs ?? options.jobs, wrap),
    });
    return made;
  };
  return { ...another(), clock, runStore, hashes, another };
}

/** The entries of an instance without their stamps, which depend on the clock. */
export async function readEntries(history: History, run: string, instance = "root") {
  const out: Array<Record<string, unknown>> = [];
  for await (const entry of history.entries(run, instance)) {
    const { stamp: _stamp, ...rest } = entry as HistoryEntry & Record<string, unknown>;
    out.push(rest);
  }
  return out;
}

/** A trigger record of a first visit entered at the start (core/trigger-records.ts). */
const record = (state: string, armed = false) => ({
  state,
  visit: 1,
  enteredAt: START,
  ...(armed ? { armed: true } : {}),
});

function checkEntries(actual: unknown[], expected: unknown[]) {
  check(
    json(actual) === json(expected),
    `history entries:\n${json(actual)}\nexpected:\n${json(expected)}`,
  );
}

const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** A linear process: Draft writes draft.md, Review proposes with facts. */
export function linearLibrary(): Record<string, string> {
  return {
    "Linear/process.json": file({ name: "Linear", version: 1, description: "Draft, then review." }),
    "Linear/process.fsm.json": file({
      key: "Linear",
      description: "Draft a text, then review it.",
      outcome: "A reviewed draft.",
      transitions: [
        ["", "*", "Draft"],
        ["Draft", "drafted", "Review"],
        ["Review", "reviewed", ""],
      ],
      states: [
        {
          key: "Draft",
          description: "Write the draft.",
          outcome: "draft.md is written.",
          outputs: { files: [{ path: "draft.md", description: "The draft." }] },
          events: { drafted: "The draft is written." },
        },
        {
          key: "Review",
          description: "Review the draft.",
          outcome: "The draft is reviewed.",
          inputs: { files: [{ path: "draft.md", required: true }] },
          events: { reviewed: "The draft was read." },
        },
      ],
    }),
    "Linear/handlers/actions/draft.ts": [
      `export async function Draft(ctx: any) {`,
      `  await ctx.files.write("draft.md", "# Draft\\n\\nfour words of text\\n");`,
      `}`,
      ``,
    ].join("\n"),
    "Linear/triggers/draft.ts": [
      `import { observe } from "@statewalker/fsm.process/triggers";`,
      `export const Draft = observe({ watch: ["file:/draft.md"] }, (d) =>`,
      `  d.get("file:/draft.md") !== undefined ? "drafted" : undefined,`,
      `);`,
      ``,
    ].join("\n"),
    "Linear/triggers/review.ts": [
      `import { observe } from "@statewalker/fsm.process/triggers";`,
      `export const Review = observe({ watch: ["file:/draft.md"] }, (d) => {`,
      `  const text = (d.get("file:/draft.md") as string | undefined) ?? "";`,
      `  return { event: "reviewed", facts: { lines: text.trim().split("\\n").length } };`,
      `});`,
      ``,
    ].join("\n"),
  };
}

/** A branching process: Decide approves or rejects by the `amount` parameter. */
function branchingLibrary(): Record<string, string> {
  return {
    "Branch/process.json": file({
      name: "Branch",
      version: 1,
      description: "Approve small amounts, reject large ones.",
      parameters: {
        type: "object",
        properties: { amount: { type: "number" } },
        required: ["amount"],
      },
    }),
    "Branch/process.fsm.json": file({
      key: "Branch",
      description: "Decide on an amount.",
      outcome: "The amount is approved or rejected.",
      transitions: [
        ["", "*", "Decide"],
        ["Decide", "approve", "Approved"],
        ["Decide", "reject", "Rejected"],
        ["Approved", "done", ""],
        ["Rejected", "done", ""],
      ],
      states: [
        {
          key: "Decide",
          description: "Compare the amount with the limit.",
          outcome: "A decision.",
          inputs: { variables: [{ name: "amount", required: true }] },
          events: { approve: "The amount is within the limit.", reject: "The amount is over it." },
        },
        {
          key: "Approved",
          description: "The amount is approved.",
          outcome: "Done.",
          events: { done: "Recorded." },
        },
        {
          key: "Rejected",
          description: "The amount is rejected.",
          outcome: "Done.",
          events: { done: "Recorded." },
        },
      ],
    }),
    "Branch/triggers/decide.ts": [
      `import { observe } from "@statewalker/fsm.process/triggers";`,
      `export const Decide = observe({ watch: ["var:amount"] }, (d) => {`,
      `  const amount = d.get("var:amount") as number;`,
      `  return amount <= 100 ? { event: "approve", facts: { amount } } : { event: "reject", facts: { amount } };`,
      `});`,
      `export const Approved = observe({ watch: [] }, () => "done");`,
      `export const Rejected = observe({ watch: [] }, () => "done");`,
      ``,
    ].join("\n"),
  };
}

/**
 * A process whose Work leaf proposes an event it does not declare; the failed step check is
 * routed by the chart to its Failed state, which ends the instance as failed.
 */
function failingLibrary(): Record<string, string> {
  return {
    "Failing/process.json": file({ name: "Failing", version: 1, description: "Fails a check." }),
    "Failing/process.fsm.json": file({
      key: "Failing",
      description: "Work, and fail on a bad proposal.",
      outcome: "The work is done, or the failure is recorded.",
      transitions: [
        ["", "*", "Work"],
        ["Work", "done", ""],
        ["*", "failed", "Failed"],
        ["Failed", "failed", ""],
      ],
      states: [
        {
          key: "Work",
          description: "Do the work.",
          outcome: "The work is done.",
          events: { done: "The work is done." },
        },
        {
          key: "Failed",
          description: "Record the failure.",
          outcome: "The failure is recorded.",
          outputs: { variables: [{ name: "failure", description: "What failed." }] },
          events: { failed: "The failure is recorded." },
        },
      ],
    }),
    "Failing/triggers/work.ts": [
      `import { observe } from "@statewalker/fsm.process/triggers";`,
      `// "finished" is not declared: P2 cannot see it, the step check at commit does.`,
      `export const Work = observe({ watch: [] }, () => ["fin", "ished"].join(""));`,
      `export const Failed = observe({ watch: [] }, () => ({`,
      `  event: "failed",`,
      `  assign: { failure: { state: "Work" } },`,
      `}));`,
      ``,
    ].join("\n"),
  };
}

export const engineScenarios: Scenario[] = [
  {
    name: "engine: a linear process runs to its end, every step a history entry",
    replay: true,
    async run(host) {
      const { engine, history, hashes } = await setup(host, linearLibrary());
      const hash = hashes.get("Linear") as string;
      const run = await engine.start({ process: hash, actor: user });
      const end = await run.finished;
      check(end.status === "completed", `the run must complete: ${json(end)}`);
      checkEntries(await readEntries(history, run.id), [
        {
          type: "start",
          instance: "root",
          process: "Linear",
          hash,
          variables: {},
          actor: user,
        },
        {
          type: "step",
          instance: "root",
          step: 0,
          event: "",
          visits: { Linear: 1, Draft: 1 },
          source: "start",
          from: [],
          to: ["Linear", "Draft"],
          triggers: [record("Linear"), record("Draft", true)],
        },
        {
          type: "outputs",
          instance: "root",
          state: "Draft",
          visit: 1,
          entry: { "file:draft.md": null },
        },
        {
          type: "write",
          instance: "root",
          path: "draft.md",
          content: "# Draft\n\nfour words of text\n",
        },
        {
          type: "step",
          instance: "root",
          step: 1,
          event: "drafted",
          visits: { Review: 1 },
          source: "trigger",
          from: ["Linear", "Draft"],
          to: ["Linear", "Review"],
          triggers: [record("Linear"), record("Review", true)],
        },
        {
          type: "step",
          instance: "root",
          step: 2,
          event: "reviewed",
          visits: {},
          facts: { lines: 3 },
          source: "trigger",
          from: ["Linear", "Review"],
          to: [],
          triggers: [],
        },
        { type: "end", instance: "root", status: "completed", event: "reviewed" },
      ]);
    },
  },
  {
    name: "engine: a branching process takes the branch its trigger chooses",
    replay: true,
    async run(host) {
      const { engine, history, hashes } = await setup(host, branchingLibrary());
      const hash = hashes.get("Branch") as string;
      for (const [amount, branch] of [
        [50, "Approved"],
        [500, "Rejected"],
      ] as const) {
        const run = await engine.start({ process: hash, actor: user, parameters: { amount } });
        const end = await run.finished;
        check(end.status === "completed", `amount ${amount}: the run must complete`);
        const steps = (await readEntries(history, run.id)).filter((e) => e.type === "step");
        checkEntries(
          steps.map((e) => [e.event, e.to]),
          [
            ["", ["Branch", "Decide"]],
            [branch === "Approved" ? "approve" : "reject", ["Branch", branch]],
            ["done", []],
          ],
        );
        check(
          json(steps[1].facts) === json({ amount }),
          `the facts are recorded: ${json(steps[1])}`,
        );
      }
    },
  },
  {
    name: "engine: a failed step check is routed to the failure state and the run ends failed",
    replay: true,
    async run(host) {
      const { engine, history, hashes } = await setup(host, failingLibrary());
      const run = await engine.start({ process: hashes.get("Failing") as string, actor: user });
      const end = await run.finished;
      check(end.status === "failed", `the run must end failed: ${json(end)}`);
      const entries = await readEntries(history, run.id);
      checkEntries(entries.slice(1), [
        {
          type: "step",
          instance: "root",
          step: 0,
          event: "",
          visits: { Failing: 1, Work: 1 },
          source: "start",
          from: [],
          to: ["Failing", "Work"],
          triggers: [record("Failing"), record("Work", true)],
        },
        {
          type: "step",
          instance: "root",
          step: 1,
          event: "failed",
          visits: { Failed: 1 },
          facts: {
            check: "events",
            message: '"finished" is not declared by Work or its ancestors',
            proposed: "finished",
          },
          source: "check",
          from: ["Failing", "Work"],
          to: ["Failing", "Failed"],
          triggers: [record("Failing"), record("Failed", true)],
        },
        {
          type: "outputs",
          instance: "root",
          state: "Failed",
          visit: 1,
          entry: { "variable:failure": null },
        },
        {
          type: "step",
          instance: "root",
          step: 2,
          event: "failed",
          visits: {},
          source: "trigger",
          from: ["Failing", "Failed"],
          to: [],
          triggers: [],
          variables: { set: { failure: { state: "Work" } } },
        },
        { type: "end", instance: "root", status: "failed", event: "failed" },
      ]);
    },
  },
];
