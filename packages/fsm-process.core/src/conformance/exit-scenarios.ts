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

/**
 * `Steps`: `Work` records two cleanups: `note` (a cleanup kind of the process) and then `tmp`
 * (the folder it made), so `tmp` runs first. `note` writes `started.txt`, and hangs when the
 * clock is exactly at the `hangAt` variable: the host stops between the two steps. (A reload
 * runs later on the clock, the replay mode's too.)
 */
export function stepsLibrary(): Record<string, string> {
  const lib = tempLibrary();
  const out: Record<string, string> = {};
  for (const [path, text] of Object.entries(lib)) out[path.replace(/^Temp\//, "Steps/")] = text;
  out["Steps/process.json"] = file({ name: "Steps", version: 1, description: "Two cleanups." });
  out["Steps/handlers/main/work.ts"] = [
    `export async function Work(ctx: any) {`,
    `  ctx.onExit("note", "note", { file: "noted.txt" });`,
    `  ctx.onExit("tmp", "removeFolder", { path: "tmp" });`,
    `  await ctx.files.write("tmp/a.txt", "a");`,
    `  ctx.variables.worked = true;`,
    `}`,
    ``,
  ].join("\n");
  out["Steps/cleanups/note.ts"] = [
    `export async function note(params: any, ctx: any) {`,
    `  const hang = ctx.now() === ctx.variables.hangAt;`,
    `  await ctx.files.write("started.txt", "started");`,
    // A pending timer, not a promise that never settles: workerd cancels those.
    `  if (hang) await new Promise((r) => setTimeout(r, 120_000));`,
    `  await ctx.files.write(params.file, "noted");`,
    `}`,
    ``,
  ].join("\n");
  const chart = JSON.parse(lib["Temp/process.fsm.json"]);
  out["Steps/process.fsm.json"] = file({ ...chart, key: "Steps" });
  return out;
}

/**
 * `Hung` (statewalker-fsm#150): `Work` records the cleanup `stuck`, and both its exit handler and
 * `stuck` hang (a pending timer far past the deadline). The process's own deadline for each exit
 * handler and cleanup attempt is `limits.exitTimeout`, 50 ms.
 */
export function hungLibrary(): Record<string, string> {
  const lib = tempLibrary();
  const out: Record<string, string> = {};
  for (const [path, text] of Object.entries(lib)) out[path.replace(/^Temp\//, "Hung/")] = text;
  out["Hung/process.json"] = file({
    name: "Hung",
    version: 1,
    description: "An exit that hangs.",
    limits: { exitTimeout: 50 },
  });
  out["Hung/handlers/main/work.ts"] = [
    `export async function Work(ctx: any) {`,
    `  ctx.onExit("stuck", "stuck", {});`,
    `  ctx.variables.worked = true;`,
    `}`,
    ``,
  ].join("\n");
  // A pending timer, not a promise that never settles: workerd cancels those.
  const hang = `  await new Promise((r) => setTimeout(r, 120_000));`;
  out["Hung/exits/work.ts"] = [`export async function Work(ctx: any) {`, hang, `}`, ``].join("\n");
  out["Hung/cleanups/stuck.ts"] = [
    `export async function stuck(params: any, ctx: any) {`,
    hang,
    `  await ctx.files.write("late.txt", "late");`,
    `}`,
    ``,
  ].join("\n");
  const chart = JSON.parse(lib["Temp/process.fsm.json"]);
  out["Hung/process.fsm.json"] = file({ ...chart, key: "Hung" });
  return out;
}

/**
 * Lets the engine settle: its evaluations and commits are chains of promises. Bounded by time, not
 * turns: in the replay-everything mode every checkpoint reloads the run twice, which takes long on
 * workerd.
 */
async function settle(until: () => boolean | Promise<boolean>) {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    if (await until()) return;
    await new Promise((r) => setTimeout(r, 1));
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
  {
    name: "exits: a host stopped between two cleanup steps resumes the exit; only the unfinished step runs",
    replay: true,
    async run(host) {
      const first = await setup(host, stepsLibrary());
      const data = dataFolder("r1", "root");
      const files = first.runStore.files;
      const run = await first.engine.start({
        process: first.hashes.get("Steps") as string,
        actor: user,
        runId: "r1",
        parameters: { hangAt: first.clock.now() },
      });
      await settle(() => (run.snapshot()[0].cleanups?.length ?? 0) === 2);
      await first.history.settled("r1");
      await run.control.edit("root", { variables: { set: { go: true } } }, { actor: user });
      // `tmp` ran and is done; `note` started and hangs: the host stops here.
      await settle(async () => await files.exists(`${data}/started.txt`));
      check(
        run.snapshot()[0].cleanups?.find((c) => c.key === "tmp")?.done === true,
        `the first step is done: ${json(run.snapshot()[0].cleanups)}`,
      );
      check(!(await files.exists(`${data}/tmp`)), "the first step removed the folder");
      check(!(await files.exists(`${data}/noted.txt`)), "the second step has not run");

      first.clock.advance(1000);
      const second = first.another();
      const removals: string[] = [];
      second.engine.bus.on("data.written", (e) => {
        if (e.content === null) removals.push(e.path);
      });
      const resumed = await second.history.resume("r1");
      await settle(() => resumed.activePath().includes("After"));
      await second.history.settled("r1");
      check(await files.exists(`${data}/noted.txt`), "the unfinished step ran after the reload");
      check(removals.length === 0, `the finished step did not run again: ${json(removals)}`);
      const entries = await readEntries(second.history, "r1");
      const transitions = entries.filter((e) => e.type === "transition");
      check(
        transitions.length === 2 &&
          json(transitions.map((e) => (e as { transition: { done: number } }).transition.done)) ===
            json([0, 1]),
        `the transition was stored before its exit and after it: ${json(transitions)}`,
      );
      const steps = entries.filter((e) => e.type === "step" && e.event === "done");
      check(steps.length === 1, `the step was recorded once, after the reload: ${json(steps)}`);
      check(resumed.snapshot()[0].transition === undefined, "no transition is left");
      await resumed.control.edit("root", { variables: { set: { end: true } } }, { actor: user });
      const end = await resumed.finished;
      check(end.status === "completed", `the run ends: ${json(end)}`);
    },
  },
  {
    name: "exits: a host stopped during a debugger move's exits finishes the move on reload (statewalker-fsm#151)",
    replay: true,
    async run(host) {
      const first = await setup(host, stepsLibrary());
      const data = dataFolder("r1", "root");
      const files = first.runStore.files;
      const run = await first.engine.start({
        process: first.hashes.get("Steps") as string,
        actor: user,
        runId: "r1",
        parameters: { hangAt: first.clock.now() },
      });
      await settle(() => (run.snapshot()[0].cleanups?.length ?? 0) === 2);
      await first.history.settled("r1");
      // The move exits `Work`: `tmp` runs and is done; `note` hangs: the host stops here.
      const moving = run.control.move("root", ["Steps", "After"], { actor: user });
      moving.catch(() => {});
      await settle(async () => await files.exists(`${data}/started.txt`));
      check(!(await files.exists(`${data}/noted.txt`)), "the second step has not run");

      first.clock.advance(1000);
      const second = first.another();
      const removals: string[] = [];
      second.engine.bus.on("data.written", (e) => {
        if (e.content === null) removals.push(e.path);
      });
      const resumed = await second.history.resume("r1");
      await settle(() => resumed.activePath().includes("After"));
      await second.history.settled("r1");
      check(
        json(resumed.activePath()) === json(["Steps", "After"]),
        `the move was finished: ${json(resumed.activePath())}`,
      );
      check(await files.exists(`${data}/noted.txt`), "the unfinished step ran after the reload");
      check(removals.length === 0, `the finished step did not run again: ${json(removals)}`);
      const entries = await readEntries(second.history, "r1");
      const transitions = entries.filter((e) => e.type === "transition") as Array<{
        transition: { source: string; done: number; ops: unknown };
      }>;
      check(
        json(transitions.map((e) => [e.transition.source, e.transition.done])) ===
          json([
            ["moved", 0],
            ["moved", 1],
          ]) &&
          json(transitions[0].transition.ops) ===
            json([
              { op: "exit", state: "Work" },
              { op: "enter", state: "After" },
            ]),
        `the move was stored before its exit and after it: ${json(transitions)}`,
      );
      const moves = entries.filter((e) => e.type === "step" && e.source === "moved");
      check(
        moves.length === 1 && (moves[0].actor as { id?: string })?.id === user.id,
        `the move was recorded once, by its actor, after the reload: ${json(moves)}`,
      );
      check(resumed.snapshot()[0].transition === undefined, "no transition is left");
      await resumed.control.edit("root", { variables: { set: { end: true } } }, { actor: user });
      const end = await resumed.finished;
      check(end.status === "completed", `the run ends: ${json(end)}`);
    },
  },
  {
    name: "exits: a hung exit handler and cleanup miss their deadline: a terminate ends, the cleanup is failed after 3 attempts (statewalker-fsm#150)",
    replay: true,
    async run(host) {
      const first = await setup(host, hungLibrary());
      const logs: string[] = [];
      first.engine.bus.on("log", (e) => {
        logs.push(e.message);
      });
      const run = await first.engine.start({
        process: first.hashes.get("Hung") as string,
        actor: user,
        runId: "r1",
      });
      await settle(() => (run.snapshot()[0].cleanups?.length ?? 0) === 1);
      await first.history.settled("r1");
      // Work's exit handler and `stuck` hang: each attempt misses its 50 ms deadline.
      const end = await Promise.race([
        run.terminate({ actor: user }),
        new Promise<undefined>((r) => setTimeout(() => r(undefined), 10_000)),
      ]);
      check(end !== undefined, "the terminate ended");
      check(end?.status === "terminated", `it ended terminated: ${json(end)}`);
      await first.history.settled("r1");
      const cleanups = run.snapshot()[0].cleanups ?? [];
      check(
        cleanups.length === 1 &&
          cleanups[0].failed === true &&
          cleanups[0].attempts === 3 &&
          /deadline/.test(cleanups[0].error ?? ""),
        `the cleanup is failed after 3 attempts, and stays visible: ${json(cleanups)}`,
      );
      check(
        logs.includes("an exit handler missed its deadline"),
        `the exit handler's miss is logged: ${json(logs)}`,
      );
      check(
        !(await first.runStore.files.exists(`${dataFolder("r1", "root")}/late.txt`)),
        "a timed-out cleanup's late write is ignored",
      );
    },
  },
];
