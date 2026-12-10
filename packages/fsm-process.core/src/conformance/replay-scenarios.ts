// The replay-everything mode's own scenarios (statewalker-root#698): a process that follows the
// authoring rules passes in it, and each negative control, process code that is not idempotent,
// fails in it with a NonIdempotentError while it passes without it. They run on every runtime.
import { setup, user } from "./engine-scenarios.ts";
import type { Scenario, ScenarioHost } from "./index.ts";
import { NonIdempotentError, replayEverything } from "./replay.ts";
import { check, json } from "./util.ts";

const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** Process code beside `Work`'s handler lines: its trigger, its exit handler, its cleanup kinds. */
export type ReplayCode = {
  /** The lines of the module `triggers/p.ts` (default: `Work` waits for its form `go`). */
  trigger?: string[];
  /** The lines of the module `exits/p.ts`. */
  exits?: string[];
  /** The lines of the module `cleanups/p.ts`. */
  cleanups?: string[];
};

/**
 * `Work`'s trigger when it waits for its form: it proposes `go` once the form is answered. Each
 * variant imports `observe`, which `Done`'s trigger uses too.
 */
const WAIT_FOR_GO = [
  `import { observe } from "@statewalker/fsm-process.core/triggers";`,
  `export const Work = observe({ watch: ["form:go"] }, (d) =>`,
  `  (d.get("form:go") as { status?: string } | undefined)?.status === "answered" ? "go" : undefined,`,
  `);`,
];

/** `Work`'s trigger when it leaves at once: its exit runs as soon as its handler finished. */
export const LEAVE_AT_ONCE = [
  `import { observe } from "@statewalker/fsm-process.core/triggers";`,
  `export const Work = observe({ watch: [] }, () => "go");`,
];

/**
 * A one-process library `P`: `Work` runs `work` (handler lines) and opens its form `go`; its
 * trigger (by default) proposes `go` once the form is answered, which no one does. `Done` opens
 * its form `end` and waits. So the run rests in `Work`, or in `Done` with a trigger that leaves.
 */
export function replayLibrary(work: string[], code: ReplayCode = {}): Record<string, string> {
  const module = (lines: string[]) => [...lines, ``].join("\n");
  return {
    "P/process.json": file({ name: "P", version: 1, description: "A replayed process." }),
    "P/process.fsm.json": file({
      key: "P",
      description: "Work, then wait.",
      outcome: "Done.",
      transitions: [
        ["", "*", "Work"],
        ["Work", "go", "Done"],
        ["Done", "end", ""],
      ],
      states: [
        {
          key: "Work",
          description: "Work, then wait for an approval.",
          outcome: "Approved.",
          // Its handler does work (rule P4); what it writes is not checked as an output.
          outputs: { variables: [{ name: "entries", required: false }] },
          events: { go: "Approved." },
          asks: { go: { kind: "approval", message: "Go on?" } },
        },
        {
          key: "Done",
          description: "Wait for the end.",
          outcome: "Ended.",
          outputs: { variables: [{ name: "ended", required: false }] },
          events: { end: "Ended." },
          asks: { end: { kind: "approval", message: "End?" } },
        },
      ],
    }),
    "P/handlers/main/p.ts": module([
      `export async function Work(ctx: any) {`,
      ...work.map((line) => `  ${line}`),
      `  ctx.form("go");`,
      `}`,
      `export async function Done(ctx: any) {`,
      `  ctx.form("end");`,
      `}`,
    ]),
    // Every trigger module imports `observe`; `Done` waits for its form.
    "P/triggers/p.ts": module([
      ...(code.trigger ?? WAIT_FOR_GO),
      `export const Done = observe({ watch: ["form:end"] }, (d) =>`,
      `  (d.get("form:end") as { status?: string } | undefined)?.status === "answered" ? "end" : undefined,`,
      `);`,
    ]),
    ...(code.exits ? { "P/exits/p.ts": module(code.exits) } : {}),
    ...(code.cleanups ? { "P/cleanups/p.ts": module(code.cleanups) } : {}),
  };
}

/** Starts `P` of `files` and waits until it rests; resolves the replay mode's checks. */
async function runOnce(host: ScenarioHost, files: Record<string, string>) {
  const s = await setup(host, files);
  await s.engine.start({ process: s.hashes.get("P") as string, actor: user, runId: "r1" });
  await s.history.settled("r1");
  return s;
}

/** A negative control: `Work`'s handler lines and the process's other code. */
export type ReplayControl = {
  work: string[];
  /**
   * A file of `root` whose absence after the run without the mode means the runtime refused the
   * effect itself (workerd's isolates refuse writes through a context kept past its handler): the
   * control then passes, there being nothing for the mode to catch.
   */
  refusedUnless?: string;
} & ReplayCode;

/** The negative controls: process code that is not idempotent, by what it does. */
export const replayControls: Record<string, ReplayControl> = {
  "a handler that counts its runs": {
    work: [`ctx.variables.entries = ((ctx.variables.entries as number) ?? 0) + 1;`],
  },
  "a handler that appends to a file": {
    work: [
      `const log = (await ctx.files.read("log.txt")) ?? "";`,
      `await ctx.files.write("log.txt", log + "entered\\n");`,
    ],
  },
  "a handler that appends to a shared file": {
    work: [
      `const now = await ctx.shared.read("log.txt");`,
      `await ctx.shared.write("log.txt", (now?.content ?? "") + "entered\\n", now ? { version: now.version } : {});`,
    ],
  },
  "a trigger with hidden memory": {
    work: [],
    trigger: [
      `import { observe } from "@statewalker/fsm-process.core/triggers";`,
      `let evaluations = 0;`,
      `export const Work = observe({ watch: ["form:go"] }, () =>`,
      `  ++evaluations % 2 === 0 ? "go" : undefined,`,
      `);`,
    ],
  },
  "a trigger that writes": {
    // It keeps the handler's context and writes through it each time it is evaluated.
    refusedUnless: "seen.txt",
    work: [`(globalThis as any).__replayWriter = ctx;`],
    trigger: [
      `import { observe } from "@statewalker/fsm-process.core/triggers";`,
      `export const Work = observe({ watch: ["form:go"] }, () => {`,
      `  const ctx = (globalThis as any).__replayWriter;`,
      `  if (ctx) void ctx.files.read("seen.txt").then((t: string | undefined) => ctx.files.write("seen.txt", (t ?? "") + "x")).catch(() => {});`,
      `  return undefined;`,
      `});`,
    ],
  },
  "an exit handler that counts its runs": {
    work: [],
    trigger: LEAVE_AT_ONCE,
    exits: [
      `export function Work(ctx: any) {`,
      `  ctx.variables.exits = ((ctx.variables.exits as number) ?? 0) + 1;`,
      `}`,
    ],
  },
  "a cleanup that appends to a file": {
    work: [`ctx.onExit("note", "note", {});`],
    trigger: LEAVE_AT_ONCE,
    cleanups: [
      `export async function note(_params: unknown, ctx: any) {`,
      `  const notes = (await ctx.files.read("notes.txt")) ?? "";`,
      `  await ctx.files.write("notes.txt", notes + "cleaned\\n");`,
      `}`,
    ],
  },
};

export const replayScenarios: Scenario[] = [
  {
    name: "replay: idempotent process code passes in the replay-everything mode",
    // Not marked: the mode's own scenarios turn it on themselves.
    replay: false,
    async run(host) {
      const replay = replayEverything();
      await runOnce(
        { ...host, replay },
        replayLibrary([
          `ctx.variables.entries = 1;`,
          `await ctx.files.write("out.txt", "entered");`,
        ]),
      );
      replay.verify();
      check(replay.checks > 0, `the mode checked ${replay.checks} checkpoints`);
    },
  },
  ...Object.entries(replayControls).map(
    ([name, { work, refusedUnless, ...code }]): Scenario => ({
      name: `replay: ${name} fails in the replay-everything mode only`,
      replay: false,
      async run(host) {
        // Without the mode, the same code runs and rests: only the mode catches it.
        const plain = await runOnce(host, replayLibrary(work, code));
        if (refusedUnless) {
          const state = await plain.history.restore("r1");
          if ((await state.read("root", refusedUnless)) === undefined) return;
        }
        const replay = replayEverything();
        await runOnce({ ...host, replay }, replayLibrary(work, code));
        const failure = replay.failures[0];
        check(
          failure instanceof NonIdempotentError,
          `expected a NonIdempotentError, got ${failure ? json(String(failure)) : "none"}`,
        );
      },
    }),
  ),
];
