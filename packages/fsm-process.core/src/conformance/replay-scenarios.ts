// The replay-everything mode's own scenarios (statewalker-root#698): a process that follows the
// authoring rules passes in it, and each negative control, process code that is not idempotent,
// fails in it with a NonIdempotentError while it passes without it. They run on every runtime.
import { setup, user } from "./engine-scenarios.ts";
import type { Scenario, ScenarioHost } from "./index.ts";
import { NonIdempotentError, replayEverything } from "./replay.ts";
import { check, json } from "./util.ts";

const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/**
 * A one-process library `P`: `Work` runs `work` (handler lines), then waits for an approval
 * (`go`) no one gives; `Done` waits likewise. The run rests in `Work` at every checkpoint after.
 */
export function replayLibrary(work: string[]): Record<string, string> {
  return {
    "P/process.json": file({ name: "P", version: 1, description: "A replayed process." }),
    "P/process.fsm.json": file({
      key: "P",
      description: "Work, then wait.",
      outcome: "Done.",
      transitions: [
        ["", "*", "Work"],
        ["Work", "go", ""],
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
      ],
    }),
    "P/handlers/main/p.ts": [
      `export async function Work(ctx: any) {`,
      ...work.map((line) => `  ${line}`),
      `  await ctx.ask("go");`,
      `}`,
      ``,
    ].join("\n"),
    "P/triggers/p.ts": [
      `import { observe } from "@statewalker/fsm-process.core/triggers";`,
      `export const Work = observe({ watch: ["form:go"] }, (d) =>`,
      `  (d.get("form:go") as { status?: string } | undefined)?.status === "answered" ? "go" : undefined,`,
      `);`,
      ``,
    ].join("\n"),
  };
}

/** Starts `P` of `files` and waits until it rests; resolves the replay mode's checks. */
async function runOnce(host: ScenarioHost, files: Record<string, string>) {
  const s = await setup(host, files);
  await s.engine.start({ process: s.hashes.get("P") as string, actor: user, runId: "r1" });
  await s.history.settled("r1");
  return s;
}

/** The handler lines of each negative control: process code that is not idempotent. */
export const replayControls: Record<string, string[]> = {
  "a handler that counts its runs": [
    `ctx.variables.entries = ((ctx.variables.entries as number) ?? 0) + 1;`,
  ],
  "a handler that appends to a file": [
    `const log = (await ctx.files.read("log.txt")) ?? "";`,
    `await ctx.files.write("log.txt", log + "entered\\n");`,
  ],
  "a handler that appends to a shared file": [
    `const now = await ctx.shared.read("log.txt");`,
    `await ctx.shared.write("log.txt", (now?.content ?? "") + "entered\\n", now ? { version: now.version } : {});`,
  ],
};

export const replayScenarios: Scenario[] = [
  {
    name: "replay: idempotent process code passes in the replay-everything mode",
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
    ([name, work]): Scenario => ({
      name: `replay: ${name} fails in the replay-everything mode only`,
      async run(host) {
        // Without the mode, the same code runs and rests: only the mode catches it.
        await runOnce(host, replayLibrary(work));
        const replay = replayEverything();
        await runOnce({ ...host, replay }, replayLibrary(work));
        const failure = replay.failures[0];
        check(
          failure instanceof NonIdempotentError,
          `expected a NonIdempotentError, got ${failure ? json(String(failure)) : "none"}`,
        );
      },
    }),
  ),
];
