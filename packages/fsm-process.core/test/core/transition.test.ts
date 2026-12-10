// A transition in two phases (statewalker-root#695): a commit stores its transition (event, exit
// and entry ops, how many are done) before its first exit, and each exit moves it on. A run
// stopped in the middle of an exit finishes the stored transition on resume, before anything
// else: only the cleanups not done yet run again. Cancel and terminate unwind every active state
// the same way, leaf first, running exits and cleanups like a `finally`.
import { describe, expect, it } from "vitest";
import {
  type EngineEvents,
  type InstanceSnapshot,
  MAX_CLEANUP_ATTEMPTS,
} from "../../src/core/index.ts";
import { engineFor, library, until, user } from "../helpers.ts";

type Global = {
  __runs?: Record<string, number>;
  __hang?: Record<string, boolean>;
};
const g = globalThis as Global;

/**
 * `Outer` holds `Work`; `done` leaves both for `After`. Work records two cleanups of the kind
 * `step` (`a` then `b`: `b` runs first); a step listed in `__hang` hangs (the host stops there).
 * Every run of a step is counted in `__runs`.
 */
function twoStepLibrary() {
  return library(
    [
      {
        key: "Outer",
        events: { done: "Done." },
        transitions: [["", "*", "Work"]],
        states: [
          {
            key: "Work",
            description: "Work.",
            outcome: "Worked.",
            outputs: { variables: [{ name: "w", required: false }] },
            events: { done: "Done." },
          },
        ],
      },
      { key: "After", events: { end: "End." } },
    ],
    [
      ["", "*", "Outer"],
      ["Outer", "done", "After"],
      ["After", "end", ""],
    ],
    {
      "handlers/main/work.ts": [
        `export function Work(ctx: any) {`,
        `  ctx.onExit("a", "step", { name: "a" });`,
        `  ctx.onExit("b", "step", { name: "b" });`,
        `}`,
        ``,
      ].join("\n"),
      "exits/outer.ts": [
        `export function Outer(ctx: any) {`,
        `  ctx.log("exit Outer");`,
        `}`,
        ``,
      ].join("\n"),
      "cleanups/step.ts": [
        `export async function step(params: any, ctx: any) {`,
        `  const g = globalThis as any;`,
        `  g.__runs[params.name] = (g.__runs[params.name] ?? 0) + 1;`,
        `  if (g.__hang[params.name]) await new Promise((r) => { g.__release = r; });`,
        `  ctx.log("step " + params.name);`,
        `}`,
        ``,
      ].join("\n"),
      "triggers/work.ts": [
        `export const Work = { watch: [], observe: () => undefined };`,
        `export const After = { watch: [], observe: () => undefined };`,
        ``,
      ].join("\n"),
    },
  );
}

function logsOf(engine: { bus: { on: (e: "log", h: (e: EngineEvents["log"]) => void) => void } }) {
  const logs: string[] = [];
  engine.bus.on("log", (e) => {
    logs.push(e.instance === "root" ? e.message : `${e.instance}: ${e.message}`);
  });
  return logs;
}

const settle = () => new Promise((r) => setTimeout(r, 5));

describe("a transition in two phases", () => {
  it("is stored before the first exit, and moves on with each exit", async () => {
    g.__runs = {};
    g.__hang = { a: true };
    const { engine, hash } = await engineFor(twoStepLibrary());
    const transitions: EngineEvents["transition"][] = [];
    engine.bus.on("transition", (e) => {
      transitions.push(structuredClone(e));
    });
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    await until(() => (run.snapshot()[0].cleanups?.length ?? 0) === 2);
    void run.control.force("done", { actor: user });
    await until(() => g.__runs?.a === 1);
    await settle();
    const ops = [
      { op: "exit", state: "Work" },
      { op: "exit", state: "Outer" },
      { op: "enter", state: "After" },
    ];
    expect(transitions.map((t) => t.transition)).toEqual([
      { event: "done", source: "forced", actor: user, from: ["P", "Outer", "Work"], ops, done: 0 },
    ]);
    const [snapshot] = run.snapshot();
    expect(snapshot.machine.path).toEqual(["P", "Outer", "Work"]);
    expect(snapshot.transition).toEqual(transitions[0].transition);
    expect(snapshot.cleanups).toEqual([
      { state: "Work", visit: 1, key: "a", kind: "step", params: { name: "a" } },
      { state: "Work", visit: 1, key: "b", kind: "step", params: { name: "b" }, done: true },
    ]);
    g.__hang = {};
  });

  it("a run stopped between two cleanup steps resumes the exit: only the unfinished steps run", async () => {
    g.__runs = {};
    g.__hang = { a: true };
    const setup = await engineFor(twoStepLibrary());
    const first = await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
    await until(() => (first.snapshot()[0].cleanups?.length ?? 0) === 2);
    void first.control.force("done", { actor: user });
    await until(() => g.__runs?.a === 1);
    await settle();
    const snapshot = first.snapshot();

    g.__hang = {};
    const second = setup.make();
    const logs = logsOf(second.engine);
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    await until(() => resumed.activePath().includes("After"));
    expect(g.__runs).toEqual({ a: 2, b: 1 });
    expect(logs).toEqual(["step a", "exit Outer"]);
    expect(second.steps.map((s) => [s.event, s.source, s.actor, s.from, s.to, s.visits])).toEqual([
      ["done", "forced", user, ["P", "Outer", "Work"], ["P", "After"], { After: 1 }],
    ]);
    const [after] = resumed.snapshot();
    expect(after.transition).toBeUndefined();
    expect(after.cleanups).toBeUndefined();
    await resumed.terminate({ actor: user });
  });

  it("resumed after its leaf's exit, it goes on from the composite's exit", async () => {
    g.__runs = {};
    g.__hang = {};
    const setup = await engineFor(
      library(
        [
          {
            key: "Outer",
            events: { done: "Done." },
            transitions: [["", "*", "Work"]],
            states: [
              {
                key: "Work",
                description: "Work.",
                outcome: "Worked.",
                outputs: { variables: [{ name: "w", required: false }] },
                events: { done: "Done." },
              },
            ],
          },
          { key: "After", events: { end: "End." } },
        ],
        [
          ["", "*", "Outer"],
          ["Outer", "done", "After"],
          ["After", "end", ""],
        ],
        {
          "handlers/main/outer.ts": `export function Outer(ctx: any) { ctx.onExit("o", "step", { name: "o" }); }\n`,
          "handlers/main/work.ts": `export function Work(ctx: any) { ctx.onExit("w", "step", { name: "w" }); }\n`,
          "cleanups/step.ts": [
            `export async function step(params: any, ctx: any) {`,
            `  const g = globalThis as any;`,
            `  g.__runs[params.name] = (g.__runs[params.name] ?? 0) + 1;`,
            `  if (g.__hang[params.name]) await new Promise(() => {});`,
            `}`,
            ``,
          ].join("\n"),
          "triggers/work.ts": `export const Work = { watch: [], observe: () => undefined };\nexport const After = { watch: [], observe: () => undefined };\n`,
        },
      ),
    );
    g.__hang = { o: true };
    const first = await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
    await until(() => (first.snapshot()[0].cleanups?.length ?? 0) === 2);
    void first.control.force("done", { actor: user });
    await until(() => g.__runs?.o === 1);
    await settle();
    const snapshot = first.snapshot();
    // Work exited: the path is Outer's, the transition has one op done.
    expect(snapshot[0].machine.path).toEqual(["P", "Outer"]);
    expect(snapshot[0].transition?.done).toBe(1);

    g.__hang = {};
    const second = setup.make();
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    await until(() => resumed.activePath().includes("After"));
    expect(g.__runs).toEqual({ w: 1, o: 2 });
    await resumed.terminate({ actor: user });
  });
});

describe("cancel and terminate unwind like a finally", () => {
  it("terminate runs every active state's exits and cleanups, leaf first", async () => {
    g.__runs = {};
    g.__hang = {};
    const { engine, hash } = await engineFor(twoStepLibrary());
    const logs = logsOf(engine);
    const run = await engine.start({ process: hash, actor: user });
    await until(() => (run.snapshot()[0].cleanups?.length ?? 0) === 2);
    expect(await run.terminate({ actor: user })).toEqual({
      status: "terminated",
      event: "terminate",
    });
    expect(logs).toEqual(["step b", "step a", "exit Outer"]);
    expect(run.snapshot()[0]).toMatchObject({ status: "terminated", machine: { path: [] } });
    expect(run.snapshot()[0].transition).toBeUndefined();
  });

  it("a terminate stopped in the middle goes on after a reload", async () => {
    g.__runs = {};
    g.__hang = { a: true };
    const setup = await engineFor(twoStepLibrary());
    const first = await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
    await until(() => (first.snapshot()[0].cleanups?.length ?? 0) === 2);
    void first.terminate({ actor: user });
    await until(() => g.__runs?.a === 1);
    await settle();
    const snapshot = first.snapshot();
    expect(snapshot[0].transition).toMatchObject({
      event: "terminate",
      end: "terminated",
      done: 0,
    });

    g.__hang = {};
    const second = setup.make();
    const logs = logsOf(second.engine);
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    expect(await resumed.finished).toEqual({ status: "terminated", event: "terminate" });
    expect(g.__runs).toEqual({ a: 2, b: 1 });
    expect(logs).toEqual(["step a", "exit Outer"]);
  });

  it("an unhandled cancel stores its unwinding; stopped in the middle, it goes on after a reload", async () => {
    g.__runs = {};
    g.__hang = { a: true };
    const setup = await engineFor(twoStepLibrary());
    const first = await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
    await until(() => (first.snapshot()[0].cleanups?.length ?? 0) === 2);
    void first.cancel({ actor: user });
    await until(() => g.__runs?.a === 1);
    await settle();
    const snapshot: InstanceSnapshot[] = first.snapshot();
    expect(snapshot[0].transition).toMatchObject({
      event: "cancel",
      end: "cancelled",
      ops: [
        { op: "exit", state: "Work" },
        { op: "exit", state: "Outer" },
        { op: "exit", state: "P" },
      ],
      done: 0,
    });

    g.__hang = {};
    const second = setup.make();
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    expect(await resumed.finished).toEqual({ status: "cancelled", event: "cancel" });
    expect(g.__runs).toEqual({ a: 2, b: 1 });
  });
});

/** `Spread` spawns one `Child` and is left by `skip`; Child's `Wait` records the cleanup `c`. */
function fanLibrary() {
  const json = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;
  return {
    "Fan/process.json": json({ name: "Fan", version: 1, description: "Fan out." }),
    "Fan/process.fsm.json": json({
      key: "Fan",
      description: "Fan out.",
      outcome: "Done.",
      transitions: [
        ["", "*", "Spread"],
        ["Spread", "skip", "After"],
        ["After", "done", ""],
      ],
      states: [
        {
          key: "Spread",
          description: "Spawn.",
          outcome: "Spawned.",
          spawns: ["Child"],
          outputs: { variables: [{ name: "w", required: false }] },
          events: { skip: "Skip the child." },
        },
        { key: "After", description: "After.", outcome: "Done.", events: { done: "Done." } },
      ],
    }),
    "Fan/handlers/main/spread.ts": `export async function Spread(ctx: any) {\n  ctx.spawn("a", { process: "Child", item: "a" });\n}\n`,
    "Fan/triggers/spread.ts": `export const Spread = { watch: [], observe: () => undefined };\nexport const After = { watch: [], observe: () => undefined };\n`,
    "Child/process.json": json({ name: "Child", version: 1, description: "Wait." }),
    "Child/process.fsm.json": json({
      key: "Child",
      description: "Wait.",
      outcome: "Waited.",
      transitions: [
        ["", "*", "Wait"],
        ["Wait", "done", ""],
      ],
      states: [
        {
          key: "Wait",
          description: "Wait.",
          outcome: "Waited.",
          outputs: { variables: [{ name: "w", required: false }] },
          events: { done: "Done." },
        },
      ],
    }),
    "Child/handlers/main/wait.ts": `export function Wait(ctx: any) {\n  ctx.onExit("c", "step", { name: "c" });\n}\n`,
    "Child/cleanups/step.ts": [
      `export async function step(params: any, ctx: any) {`,
      `  const g = globalThis as any;`,
      `  g.__runs[params.name] = (g.__runs[params.name] ?? 0) + 1;`,
      `  if (g.__hang[params.name]) await new Promise(() => {});`,
      `  ctx.log("step " + params.name);`,
      `}`,
      ``,
    ].join("\n"),
    "Child/triggers/wait.ts": `export const Wait = { watch: [], observe: () => undefined };\n`,
  };
}

describe("a child cancelled by its parent's exit", () => {
  it("unwinds, its exits stored in its own record; stopped in the middle, it goes on after a reload", async () => {
    g.__runs = {};
    g.__hang = { c: true };
    const setup = await engineFor(fanLibrary());
    const fan = [...setup.bundles.values()].find((b) => b.manifest.name === "Fan");
    const first = await setup.engine.start({
      process: fan?.manifest.hash as string,
      actor: user,
      runId: "r1",
    });
    await until(() => first.snapshot()[1]?.cleanups?.length === 1);
    await first.control.force("skip", { actor: user });
    await until(() => g.__runs?.c === 1);
    await settle();
    const snapshot = first.snapshot();
    expect(snapshot.map((s) => [s.instance, s.status, s.machine.path])).toEqual([
      ["root", "running", ["Fan", "After"]],
      ["root.1", "running", ["Child", "Wait"]],
    ]);
    expect(snapshot[1].transition).toMatchObject({ event: "cancel", end: "cancelled", done: 0 });

    g.__hang = {};
    const second = setup.make();
    const logs = logsOf(second.engine);
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    await until(() => resumed.snapshot()[1]?.status === "cancelled");
    expect(g.__runs).toEqual({ c: 2 });
    expect(logs).toEqual(["root.1: step c"]);
    await resumed.terminate({ actor: user });
  });
});

describe("a terminate of a run with children", () => {
  it("stopped in the middle, goes on after a reload: the deepest first, every instance ends terminated", async () => {
    g.__runs = {};
    g.__hang = { c: true };
    const files: Record<string, string> = fanLibrary();
    files["Fan/handlers/main/spread.ts"] = [
      `export async function Spread(ctx: any) {`,
      `  ctx.onExit("s", "note", {});`,
      `  ctx.spawn("a", { process: "Child", item: "a" });`,
      `}`,
      ``,
    ].join("\n");
    files["Fan/cleanups/note.ts"] =
      `export function note(_p: any, ctx: any) { ctx.log("note"); }\n`;
    const setup = await engineFor(files);
    const fan = [...setup.bundles.values()].find((b) => b.manifest.name === "Fan");
    const first = await setup.engine.start({
      process: fan?.manifest.hash as string,
      actor: user,
      runId: "r1",
    });
    await until(() => first.snapshot()[1]?.cleanups?.length === 1);
    void first.terminate({ actor: user });
    await until(() => g.__runs?.c === 1);
    await settle();
    const snapshot = first.snapshot();
    expect(snapshot.map((s) => [s.instance, s.status, s.transition?.end])).toEqual([
      ["root", "running", "terminated"],
      ["root.1", "running", "terminated"],
    ]);

    g.__hang = {};
    const second = setup.make();
    const logs = logsOf(second.engine);
    const ends: string[] = [];
    second.engine.bus.on("instance.ended", (e) => {
      ends.push(`${e.instance} ${e.status}`);
    });
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    expect(await resumed.finished).toEqual({ status: "terminated", event: "terminate" });
    await until(() => ends.length === 2);
    expect(ends).toEqual(["root.1 terminated", "root terminated"]);
    expect(logs).toEqual(["root.1: step c", "note"]);
  });
});

describe("a terminate with a cleanup that always fails", () => {
  it("still ends terminated; the cleanup is marked failed after its last attempt", async () => {
    const { engine, hash } = await engineFor(
      library(
        [
          {
            key: "Work",
            events: { done: "Done." },
            outputs: { variables: [{ name: "w", required: false }] },
          },
        ],
        [
          ["", "*", "Work"],
          ["Work", "done", ""],
        ],
        {
          "handlers/main/work.ts": `export function Work(ctx: any) { ctx.onExit("x", "boom", {}); }\n`,
          "cleanups/boom.ts": `export function boom() { throw new Error("boom"); }\n`,
          "triggers/work.ts": `export const Work = { watch: [], observe: () => undefined };\n`,
        },
      ),
    );
    const run = await engine.start({ process: hash, actor: user });
    await until(() => run.snapshot()[0].cleanups?.length === 1);
    expect(await run.terminate({ actor: user })).toEqual({
      status: "terminated",
      event: "terminate",
    });
    expect(run.snapshot()[0].cleanups).toEqual([
      {
        state: "Work",
        visit: 1,
        key: "x",
        kind: "boom",
        params: {},
        attempts: MAX_CLEANUP_ATTEMPTS,
        error: "boom",
        failed: true,
      },
    ]);
  });
});

describe("merge-gate pass 1 of #148", () => {
  it("a terminate stopped mid-way goes on for an instance without exit work too", async () => {
    g.__runs = {};
    g.__hang = { c: true };
    const setup = await engineFor(fanLibrary());
    const fan = [...setup.bundles.values()].find((b) => b.manifest.name === "Fan");
    const first = await setup.engine.start({
      process: fan?.manifest.hash as string,
      actor: user,
      runId: "r1",
    });
    await until(() => first.snapshot()[1]?.cleanups?.length === 1);
    void first.terminate({ actor: user });
    await until(() => g.__runs?.c === 1);
    await settle();
    const snapshot = first.snapshot();
    expect(snapshot.map((s) => s.transition?.end)).toEqual(["terminated", "terminated"]);

    g.__hang = {};
    const resumed = await setup.make().engine.resume({ run: "r1", owner: user, snapshot });
    expect(await resumed.finished).toEqual({ status: "terminated", event: "terminate" });
    await until(() => resumed.snapshot().every((s) => s.status === "terminated"));
  });

  it("a parent resumed in the middle of an exit cancels its child only once the child resumed", async () => {
    g.__runs = {};
    g.__hang = { i: true };
    const files: Record<string, string> = fanLibrary();
    const chart = JSON.parse(files["Fan/process.fsm.json"]);
    chart.states[0] = {
      ...chart.states[0],
      transitions: [["", "*", "Inner"]],
      states: [
        {
          key: "Inner",
          description: "Inner.",
          outcome: "Done.",
          outputs: { variables: [{ name: "w", required: false }] },
          events: { skip: "Skip." },
        },
      ],
    };
    delete chart.states[0].outputs;
    files["Fan/process.fsm.json"] = `${JSON.stringify(chart, null, 2)}\n`;
    files["Fan/handlers/main/inner.ts"] =
      `export function Inner(ctx: any) { ctx.onExit("i", "step", { name: "i" }); }\n`;
    files["Fan/cleanups/step.ts"] = files["Child/cleanups/step.ts"];
    files["Fan/triggers/spread.ts"] =
      `export const Inner = { watch: [], observe: () => undefined };\nexport const After = { watch: [], observe: () => undefined };\n`;
    const setup = await engineFor(files);
    const fan = [...setup.bundles.values()].find((b) => b.manifest.name === "Fan");
    const first = await setup.engine.start({
      process: fan?.manifest.hash as string,
      actor: user,
      runId: "r1",
    });
    await until(
      () =>
        first.snapshot()[0]?.cleanups?.length === 1 && first.snapshot()[1]?.cleanups?.length === 1,
    );
    void first.control.force("skip", { actor: user });
    await until(() => g.__runs?.i === 1);
    await settle();
    const snapshot = first.snapshot();

    g.__hang = {};
    const second = setup.make();
    const logs = logsOf(second.engine);
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    await until(() => resumed.snapshot()[1]?.status === "cancelled");
    expect(logs).toContain("root.1: step c");
    expect(resumed.snapshot()[1].cleanups).toBeUndefined();
    await resumed.terminate({ actor: user });
  });

  it("a terminate during a commit's exit waits for that exit: leaf first, each cleanup once", async () => {
    g.__runs = {};
    g.__hang = { a: true };
    const { engine, hash } = await engineFor(twoStepLibrary());
    const logs = logsOf(engine);
    const run = await engine.start({ process: hash, actor: user });
    await until(() => (run.snapshot()[0].cleanups?.length ?? 0) === 2);
    void run.control.force("done", { actor: user });
    await until(() => g.__runs?.a === 1);
    const terminated = run.terminate({ actor: user });
    await settle();
    expect(logs).not.toContain("exit Outer");
    // The hanging cleanup is released: the commit's exit finishes, then the unwinding.
    (globalThis as { __release?: () => void }).__release?.();
    g.__hang = {};
    expect(await terminated).toEqual({ status: "terminated", event: "terminate" });
    expect(logs.filter((l) => l === "exit Outer")).toHaveLength(1);
    expect(g.__runs).toEqual({ a: 1, b: 1 });
  });
});
