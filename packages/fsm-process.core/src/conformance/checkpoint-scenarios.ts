// Checkpoint scenarios (statewalker-root#692): every leaf entry is a working checkpoint, and a run
// reloaded at any of them, by a new engine over the same run store, continues identically: the
// same steps, path, visits, variables and files as a run that was never stopped.
import type { Engine, RunControl } from "../core/index.ts";
import type { History } from "../history/index.ts";
import { type Setup, setup, user } from "./engine-scenarios.ts";
import type { Scenario, ScenarioHost } from "./index.ts";
import { check, json } from "./util.ts";

const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** The processes the identity check runs. `counter` is not idempotent: a negative control. */
export type CheckpointWorkload = "loop" | "expense" | "counter";

/** A one-process library `P`. */
function processOf(states: object[], transitions: string[][], code: string[]) {
  return {
    "P/process.json": file({ name: "P", version: 1, description: "A checkpointed process." }),
    "P/process.fsm.json": file({
      key: "P",
      description: "Run until `limit` leaf entries, then wait.",
      outcome: "Done.",
      transitions,
      states: states.map((s) => ({ description: "A state.", outcome: "Done.", ...s })),
    }),
    "P/triggers/p.ts": code.join("\n"),
  };
}

/** `Hold`: the last leaf, waiting for an approval no one gives. */
const HOLD = {
  key: "Hold",
  events: { go: "Approved." },
  asks: { go: { kind: "approval", message: "Go on?" } },
};
const HOLD_CODE = [
  `export async function Hold(ctx: any) {`,
  `  await ctx.ask("go");`,
  `  return "go";`,
  `}`,
];

/**
 * The library of a workload. `loop`: `Work` loops `limit` times, setting variables, writing
 * `out.txt` every third visit and the shared `seen.txt` every fourth. `expense`: `Collect` and
 * `Review` ask in turn until `limit` leaf entries. `counter`: `loop` whose handler appends to a
 * file (it reads what it wrote before), which a reload repeats.
 */
export function checkpointLibrary(workload: CheckpointWorkload): Record<string, string> {
  if (workload === "expense") {
    return processOf(
      [
        {
          key: "Collect",
          events: { collected: "Described." },
          asks: {
            details: {
              kind: "questions",
              message: "Describe it",
              schema: {
                type: "object",
                properties: { title: { type: "string" }, amount: { type: "number" } },
                required: ["title", "amount"],
              },
            },
          },
        },
        {
          key: "Review",
          events: { approve: "Approved.", enough: "Enough." },
          asks: { ok: { kind: "approval", message: "Approve?" } },
        },
        HOLD,
      ],
      [
        ["", "*", "Collect"],
        ["Collect", "collected", "Review"],
        ["Review", "approve", "Collect"],
        ["Review", "enough", "Hold"],
        ["Hold", "go", ""],
      ],
      [
        `export async function Collect(ctx: any) {`,
        `  const answer = await ctx.ask("details");`,
        `  ctx.variables.expense = answer.value;`,
        `  return "collected";`,
        `}`,
        `export async function Review(ctx: any) {`,
        `  const answer = await ctx.ask("ok");`,
        `  ctx.variables.decision = answer.value.decision;`,
        `  ctx.variables.reviewed = ctx.visit;`,
        `  return ctx.visit * 2 < ctx.variables.limit ? "approve" : "enough";`,
        `}`,
        ...HOLD_CODE,
        ``,
      ],
    );
  }
  const counting = workload === "counter";
  return processOf(
    [{ key: "Work", events: { again: "Again.", next: "Enough." } }, HOLD],
    [
      ["", "*", "Work"],
      ["Work", "again", "Work"],
      ["Work", "next", "Hold"],
      ["Hold", "go", ""],
    ],
    [
      `export async function Work(ctx: any) {`,
      counting
        ? `  const seen = (await ctx.files.read("seen.txt")) ?? "";\n  await ctx.files.write("seen.txt", seen + ctx.visit + ",");`
        : `  ctx.variables.count = ctx.visit;`,
      `  ctx.variables.note = "visit " + ctx.visit;`,
      `  if (ctx.visit % 3 === 0) await ctx.files.write("out.txt", "visit " + ctx.visit);`,
      `  if (ctx.visit % 4 === 0) {`,
      // Made so, idempotent: a shared write names the version it replaces.
      `    const now = await ctx.shared.read("seen.txt");`,
      `    const text = "visit " + ctx.visit;`,
      `    if (now?.content !== text) await ctx.shared.write("seen.txt", text, now ? { version: now.version } : {});`,
      `  }`,
      `  return ctx.visit < ctx.variables.limit ? "again" : "next";`,
      `}`,
      ...HOLD_CODE,
      ``,
    ],
  );
}

/**
 * Answers every request open in the run but `Hold`'s, as the scenarios' user; resolves once the
 * engine recorded each answer. Resolves whether it answered any.
 */
async function answerOpen(engine: Engine, run: string): Promise<boolean> {
  let answered = false;
  for (const { instance, record } of engine.data(run)?.list() ?? []) {
    if (record.type !== "request" || record.request.status !== "open") continue;
    if (record.state === "Hold") continue;
    const value =
      record.key === "details"
        ? { title: `taxi ${record.visit}`, amount: 12 }
        : { decision: "approve" };
    const recorded = new Promise<void>((resolve) => {
      const off = engine.bus.on("state.data", (e) => {
        if (e.run !== run || e.change !== "answered" || e.record.key !== record.key) return;
        off();
        resolve();
      });
    });
    const address = { instance, state: record.state, key: record.key };
    const outcome = await engine.data(run)?.answer(address, { action: "accept", value }, user);
    check(outcome?.accepted, `the answer to ${record.key} is taken: ${json(outcome)}`);
    await recorded;
    answered = true;
  }
  return answered;
}

/** Resolves once a proposal of the paused run waits to commit. */
function heldProposal(control: RunControl): Promise<void> {
  return new Promise((resolve) => {
    if (control.held.length) return resolve();
    const off = control.onHeld(() => {
      if (!control.held.length) return;
      off();
      resolve();
    });
  });
}

/** Drives a run until it waits in `Hold`: each time it rests, its open requests are answered. */
async function toHold(engine: Engine, history: History, run: string) {
  for (let i = 0; i < 10_000; i++) {
    await history.settled(run);
    if (await answerOpen(engine, run)) continue;
    const path = engine.handle(run)?.activePath() ?? [];
    if (path.includes("Hold")) return;
    const states = (engine.snapshot(run) ?? []).map((s) => [s.instance, s.status, s.machine]);
    throw new Error(`run ${run} rests outside Hold: ${json(path)} ${json(states)}`);
  }
}

/** What a run did, comparable between an unstopped run and a reloaded one. */
async function outcome(history: History, run: string) {
  const steps: unknown[] = [];
  for await (const e of history.entries(run, "root")) {
    if (e.type === "step") steps.push([e.step, e.event ?? null, e.to, e.visits]);
  }
  const state = await history.restore(run);
  const root = state.instances[0];
  return {
    steps,
    path: root.machine.path,
    visits: root.visits,
    variables: root.variables,
    out: (await state.read("root", "out.txt")) ?? null,
    seen: (await state.read("root", "seen.txt")) ?? null,
    shared: (await state.readShared("seen.txt")) ?? null,
  };
}

/** Where two JSON texts first differ. */
function difference(a: string, b: string) {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return `expected …${a.slice(Math.max(0, i - 80), i + 80)}… got …${b.slice(Math.max(0, i - 80), i + 80)}…`;
}

/**
 * The identity check: a reference run goes to `Hold` unstopped. Then, for every leaf entry k of
 * it, a run started paused is stepped to leaf entry k and dropped there (the engine that ran it
 * advances nothing more: its proposal stays held, its open requests unanswered); a new engine and
 * history over the same run store resume it from what the store holds, and take it to `Hold`. Its
 * outcome must equal the reference's. Resolves the mismatches, one per leaf entry that differs.
 */
export async function checkIdentical(
  host: ScenarioHost,
  workload: CheckpointWorkload,
  leaves: number,
): Promise<{ checked: number; mismatches: string[] }> {
  const files = checkpointLibrary(workload);
  const parameters = { limit: leaves };
  const reference = await setup(host, files);
  await reference.engine.start({
    process: reference.hashes.get("P") as string,
    actor: user,
    runId: "r1",
    parameters,
  });
  await toHold(reference.engine, reference.history, "r1");
  const expected = json(await outcome(reference.history, "r1"));
  const mismatches: string[] = [];
  let checked = 0;
  for (let k = 1; k <= leaves; k++) {
    const first: Setup = await setup(host, files);
    const run = await first.engine.start({
      process: first.hashes.get("P") as string,
      actor: user,
      runId: "r1",
      parameters,
      paused: true,
    });
    // Step 0 entered leaf entry 1; each committed proposal enters the next.
    for (let leaf = 1; leaf < k; leaf++) {
      await first.history.settled("r1");
      await answerOpen(first.engine, "r1");
      await heldProposal(run.control);
      check(await run.control.step(), `leaf entry ${leaf + 1} of ${k} is entered`);
    }
    await first.history.settled("r1");
    // Dropped at leaf entry k: everything the run needs must be in the store.
    const second = first.another();
    await second.history.resume("r1");
    await toHold(second.engine, second.history, "r1");
    const got = json(await outcome(second.history, "r1"));
    checked++;
    if (got !== expected) mismatches.push(`from leaf entry ${k}: ${difference(expected, got)}`);
  }
  return { checked, mismatches };
}

export const checkpointScenarios: Scenario[] = (["loop", "expense"] as const).map((workload) => ({
  name: `checkpoint: a ${workload} run reloaded at any leaf entry continues identically`,
  replay: true,
  async run(host) {
    const leaves = Math.max(4, Math.round(10 * (host.scale ?? 1)));
    const { checked, mismatches } = await checkIdentical(host, workload, leaves);
    check(checked === leaves, `checked ${checked} leaf entries of ${leaves}`);
    check(mismatches.length === 0, mismatches.join("\n"));
  },
}));
