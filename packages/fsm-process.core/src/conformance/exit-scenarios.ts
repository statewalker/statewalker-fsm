// Exit scenarios (statewalker-root#695): what a state's exit undoes survives an unload. A visit
// records its cleanups (`ctx.onExit`); they travel in the history, and the exit runs them after a
// reload, newest first, each marked done once it ran.
import { dataFolder } from "../core/index.ts";
import { readEntries, setup, user } from "./engine-scenarios.ts";
import type { Scenario } from "./index.ts";
import { check, json } from "./util.ts";

const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/**
 * `Temp`: `Work` makes a temporary folder on entry and records its removal; it is left once the
 * `go` variable is set. `After` waits for `end`.
 */
export function tempLibrary(): Record<string, string> {
  return {
    "Temp/process.json": file({ name: "Temp", version: 1, description: "Use a temporary folder." }),
    "Temp/process.fsm.json": file({
      key: "Temp",
      description: "Work in a temporary folder, then go on without it.",
      outcome: "Done.",
      transitions: [
        ["", "*", "Work"],
        ["Work", "done", "After"],
        ["After", "end", ""],
      ],
      states: [
        {
          key: "Work",
          description: "Work in a temporary folder.",
          outcome: "Worked.",
          outputs: { variables: [{ name: "worked", required: false }] },
          events: { done: "The work is done." },
        },
        {
          key: "After",
          description: "Wait for the end.",
          outcome: "Ended.",
          events: { end: "The end." },
        },
      ],
    }),
    "Temp/handlers/main/work.ts": [
      `export async function Work(ctx: any) {`,
      `  ctx.onExit("tmp", "removeFolder", { path: "tmp" });`,
      `  await ctx.files.write("tmp/a.txt", "a");`,
      `  await ctx.files.write("tmp/sub/b.txt", "b");`,
      `  ctx.variables.worked = true;`,
      `}`,
      ``,
    ].join("\n"),
    "Temp/triggers/work.ts": [
      `import { observe } from "@statewalker/fsm-process.core/triggers";`,
      `export const Work = observe({ watch: ["var:go"] }, (d) => (d.get("var:go") ? "done" : undefined));`,
      `export const After = observe({ watch: ["var:end"] }, (d) => (d.get("var:end") ? "end" : undefined));`,
      ``,
    ].join("\n"),
  };
}

/** Lets the engine settle: its evaluations and commits are chains of promises. */
async function settle(until: () => boolean | Promise<boolean>) {
  for (let i = 0; i < 500; i++) {
    if (await until()) return;
    await new Promise((r) => setTimeout(r, 0));
  }
  check(await until(), "the run did not settle");
}

export const exitScenarios: Scenario[] = [
  {
    name: "exits: a temporary folder made on entry is removed on exit across a reload",
    replay: true,
    async run(host) {
      const first = await setup(host, tempLibrary());
      const tmp = `${dataFolder("r1", "root")}/tmp`;
      const files = first.runStore.files;
      const run = await first.engine.start({
        process: first.hashes.get("Temp") as string,
        actor: user,
        runId: "r1",
      });
      await settle(
        async () => (await files.exists(`${tmp}/sub/b.txt`)) && !!run.snapshot()[0].cleanups,
      );
      await first.history.settled("r1");
      // The run is unloaded: its first engine does nothing more.
      run.control.hold();

      const second = first.another();
      const resumed = await second.history.resume("r1");
      await second.history.settled("r1");
      check(await files.exists(`${tmp}/a.txt`), "the folder is there after the reload");
      await resumed.control.edit("root", { variables: { set: { go: true } } }, { actor: user });
      await settle(() => resumed.activePath().includes("After"));
      await second.history.settled("r1");
      check(!(await files.exists(tmp)), "the exit removed the folder");

      const cleanups = (await readEntries(second.history, "r1")).filter(
        (e) => e.type === "cleanup",
      );
      const record = {
        state: "Work",
        visit: 1,
        key: "tmp",
        kind: "removeFolder",
        params: { path: "tmp" },
      };
      check(
        json(cleanups.map((e) => (e as { record: unknown }).record)) ===
          json([record, { ...record, done: true }]),
        `the cleanup was recorded once and done once: ${json(cleanups)}`,
      );
      const snapshot = resumed.snapshot()[0];
      check(snapshot.cleanups === undefined, `no cleanup is left: ${json(snapshot)}`);
      await resumed.control.edit("root", { variables: { set: { end: true } } }, { actor: user });
      const end = await resumed.finished;
      check(end.status === "completed", `the run ends: ${json(end)}`);
    },
  },
];
