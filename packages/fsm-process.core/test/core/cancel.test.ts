// Ending runs: Cancel (graceful: the chart may handle `cancel`, otherwise children first, then the
// active states exit innermost first), Terminate (at once, no exits), the grace period, and a
// spawning state's exit cancelling its unfinished children.
import { describe, expect, it } from "vitest";
import {
  AccessDeniedError,
  type AccessPolicy,
  type Actor,
  type EngineEvents,
} from "../../src/core/index.ts";
import { engineFor, library, until, user } from "../helpers.ts";

const MIN = 60_000;
const everyone: AccessPolicy = { can: () => true, hasRole: () => false };

/** Handlers that log their state's exit (their cleanup). */
const exitLogger = (states: string[]) =>
  states
    .map((s) =>
      [`export function ${s}(ctx: any) {`, `  return () => ctx.log("exit ${s}");`, `}`].join("\n"),
    )
    .join("\n");

/**
 * `Outer` holds `Work`, which asks `ok` and has an `after` timer; with `handled`, the chart sends
 * `cancel` to `Undo`, which ends the run once it ran (or never, with `stuck`).
 */
function workLibrary(options: { handled?: boolean; stuck?: boolean } = {}) {
  const handled = options.handled ?? false;
  return library(
    [
      {
        key: "Outer",
        events: { done: "Done.", undone: "Undone." },
        transitions: [
          ["", "*", "Work"],
          ["Work", "done", ""],
        ],
        states: [
          {
            key: "Work",
            description: "Work.",
            outcome: "Worked.",
            after: { "1h": "done" },
            outputs: { variables: [{ name: "w", required: false }] },
            asks: { ok: { kind: "approval", message: "Approve?" } },
            events: { done: "Done." },
          },
        ],
      },
      ...(handled ? [{ key: "Undo", events: { undone: "Undone." } }] : []),
    ],
    [
      ["", "*", "Outer"],
      ["Outer", "done", ""],
      ...(handled
        ? ([
            ["*", "cancel", "Undo"],
            ["Undo", "undone", ""],
          ] as [string, string, string][])
        : []),
    ],
    {
      "handlers/main/exits.ts": [
        exitLogger(["Outer"]),
        // Work opens its form; nothing waits for its answer.
        `export function Work(ctx: any) {`,
        `  ctx.form("ok");`,
        `  return () => ctx.log("exit Work");`,
        `}`,
        ``,
      ].join("\n"),
      "triggers/work.ts": [
        `export const Work = { watch: ["form:ok"], observe: () => undefined };`,
        ...(handled
          ? [
              options.stuck
                ? `export const Undo = { watch: [], observe: () => undefined };`
                : `export const Undo = { watch: [], observe: () => "undone" };`,
            ]
          : []),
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

describe("cancel", () => {
  it("unhandled: withdraws requests, drops timers, exits innermost first, ends cancelled", async () => {
    const { engine, hash, clock } = await engineFor(workLibrary(), { policy: everyone });
    const logs = logsOf(engine);
    const changes: string[] = [];
    engine.bus.on("state.data", (e) => {
      changes.push(`${e.change}:${e.record.type === "request" ? e.record.request.status : ""}`);
    });
    const cancels: EngineEvents["instance.cancel"][] = [];
    engine.bus.on("instance.cancel", (e) => {
      cancels.push(e);
    });
    const run = await engine.start({ process: hash, actor: user });
    await until(() => (engine.data(run.id)?.list().length ?? 0) === 1);
    expect(clock.alarm).toBe(clock.now() + 60 * MIN);

    const end = await run.cancel({ actor: user });
    expect(end).toEqual({ status: "cancelled", event: "cancel" });
    expect(await run.finished).toEqual(end);
    // The open form is withdrawn: its record says so, as a trigger watching it would see it.
    expect(changes).toEqual(["opened:open", "withdrawn:withdrawn"]);
    await until(() => logs.length === 2);
    expect(logs).toEqual(["exit Work", "exit Outer"]);
    expect(cancels).toMatchObject([{ instance: "root", actor: user, handled: false }]);
    expect(run.snapshot()[0]).toMatchObject({ status: "cancelled", machine: { path: [] } });
    expect("timers" in run.snapshot()[0]).toBe(false);
    expect(clock.alarm).toBeUndefined();
  });

  it("handled: the chart takes cancel to a compensation state; the run ends cancelled", async () => {
    const { engine, hash, steps } = await engineFor(workLibrary({ handled: true }));
    const run = await engine.start({ process: hash, actor: user });
    await until(() => (engine.data(run.id)?.list().length ?? 0) === 1);
    const end = await run.cancel({ actor: user });
    expect(end).toEqual({ status: "cancelled", event: "undone" });
    expect(steps.map((s) => [s.event, s.source, s.actor])).toEqual([
      ["cancel", "forced", user],
      ["undone", "trigger", undefined],
    ]);
  });

  it("past the grace period becomes a terminate", async () => {
    const { engine, hash, clock } = await engineFor(workLibrary({ handled: true, stuck: true }));
    const terminated: EngineEvents["run.terminated"][] = [];
    engine.bus.on("run.terminated", (e) => {
      terminated.push(e);
    });
    const run = await engine.start({ process: hash, actor: user });
    await until(() => (engine.data(run.id)?.list().length ?? 0) === 1);
    void run.cancel({ actor: user, grace: 5 * MIN });
    await until(() => run.activePath().includes("Undo"));
    expect("timers" in run.snapshot()[0]).toBe(false);
    await until(() => clock.alarm === clock.now() + 5 * MIN);
    clock.advance(5 * MIN);
    expect(await run.finished).toEqual({ status: "terminated", event: "terminate" });
    expect(terminated).toMatchObject([{ reason: "grace" }]);
  });

  it("needs run.cancel", async () => {
    const stranger: Actor = { kind: "person", id: "stranger" };
    const { engine, hash } = await engineFor(workLibrary());
    const run = await engine.start({ process: hash, actor: user });
    await expect(run.cancel({ actor: stranger })).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(run.terminate({ actor: stranger })).rejects.toBeInstanceOf(AccessDeniedError);
  });
});

describe("terminate", () => {
  it("ends every instance at once, without exits", async () => {
    const { engine, hash, clock } = await engineFor(workLibrary());
    const logs = logsOf(engine);
    const run = await engine.start({ process: hash, actor: user });
    await until(() => (engine.data(run.id)?.list().length ?? 0) === 1);
    expect(await run.terminate({ actor: user })).toEqual({
      status: "terminated",
      event: "terminate",
    });
    await new Promise((r) => setTimeout(r, 5));
    expect(logs.filter((l) => l.startsWith("exit"))).toEqual([]);
    expect(run.snapshot()[0]).toMatchObject({ status: "terminated", machine: { path: [] } });
    expect(clock.alarm).toBeUndefined();
  });
});

/** `Spread` spawns two `Child`ren that wait forever (logging their exit); `skip` leaves it. */
function fanLibrary(options: { childHandles?: boolean; concurrency?: number } = {}) {
  const json = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;
  return {
    "Fan/process.json": json({
      name: "Fan",
      version: 1,
      description: "Fan out.",
      ...(options.concurrency ? { limits: { concurrency: options.concurrency } } : {}),
    }),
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
          events: { skip: "Skip the children." },
        },
        { key: "After", description: "After.", outcome: "Done.", events: { done: "Done." } },
      ],
    }),
    "Fan/handlers/main/spread.ts": [
      `export async function Spread(ctx: any) {`,
      `  ctx.spawn("a", { process: "Child", item: "a" });`,
      `  ctx.spawn("b", { process: "Child", item: "b" });`,
      `  return () => ctx.log("exit Spread");`,
      `}`,
      ``,
    ].join("\n"),
    "Fan/triggers/spread.ts": [
      `export const Spread = { watch: [], observe: () => undefined };`,
      `export const After = { watch: [], observe: () => "done" };`,
      ``,
    ].join("\n"),
    "Child/process.json": json({ name: "Child", version: 1, description: "Wait." }),
    "Child/process.fsm.json": json({
      key: "Child",
      description: "Wait.",
      outcome: "Waited.",
      transitions: [
        ["", "*", "Wait"],
        ["Wait", "done", ""],
        ...(options.childHandles ? [["*", "cancel", ""]] : []),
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
    "Child/handlers/main/wait.ts": exitLogger(["Wait"]),
    "Child/triggers/wait.ts": `export const Wait = { watch: [], observe: () => undefined };\n`,
  };
}

/** The engine over the fan library, starting Fan. */
async function fanEngine(options: { concurrency?: number } = {}) {
  const setup = await engineFor(fanLibrary(options));
  const fan = [...setup.bundles.values()].find((b) => b.manifest.name === "Fan");
  return { ...setup, hash: fan?.manifest.hash as string };
}

describe("children", () => {
  it("a cancelled run cancels its children first", async () => {
    const { engine, hash } = await fanEngine();
    const logs = logsOf(engine);
    const ends: EngineEvents["instance.ended"][] = [];
    engine.bus.on("instance.ended", (e) => {
      ends.push(e);
    });
    const run = await engine.start({ process: hash, actor: user });
    await until(() => run.snapshot().length === 3);
    await until(() => logs.length === 0 && run.snapshot().every((s) => s.machine.path.length));
    expect(await run.cancel({ actor: user })).toEqual({ status: "cancelled", event: "cancel" });
    expect(logs).toEqual(["root.1: exit Wait", "root.2: exit Wait", "exit Spread"]);
    expect(ends.map((e) => [e.instance, e.status])).toEqual([
      ["root.1", "cancelled"],
      ["root.2", "cancelled"],
      ["root", "cancelled"],
    ]);
  });

  it("a spawning state's exit cancels its unfinished children", async () => {
    const { engine, hash } = await fanEngine();
    const logs = logsOf(engine);
    const run = await engine.start({ process: hash, actor: user });
    await until(
      () => run.snapshot().length === 3 && run.snapshot().every((s) => s.machine.path.length),
    );
    await run.control.force("skip", { actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
    await until(() => run.snapshot().every((s) => s.status !== "running"));
    expect(run.snapshot().map((s) => [s.instance, s.status])).toEqual([
      ["root", "completed"],
      ["root.1", "cancelled"],
      ["root.2", "cancelled"],
    ]);
    expect(logs).toContain("root.1: exit Wait");
  });

  it("a cancelled run never starts the children waiting their turn", async () => {
    const { engine, hash } = await fanEngine({ concurrency: 1 });
    const steps: string[] = [];
    engine.bus.on("step", (s) => {
      steps.push(`${s.instance}:${s.step}`);
    });
    const run = await engine.start({ process: hash, actor: user });
    await until(() => run.snapshot().length === 3 && run.snapshot()[1].machine.path.length > 0);
    expect(await run.cancel({ actor: user })).toEqual({ status: "cancelled", event: "cancel" });
    await new Promise((r) => setTimeout(r, 10));
    expect(run.snapshot().map((s) => [s.instance, s.status])).toEqual([
      ["root", "cancelled"],
      ["root.1", "cancelled"],
      ["root.2", "cancelled"],
    ]);
    expect(steps.filter((s) => s.startsWith("root.2"))).toEqual([]);
    expect(engine.snapshot(run.id)).toBeUndefined();
  });

  it("a terminated run ends its children too", async () => {
    const { engine, hash } = await fanEngine();
    const run = await engine.start({ process: hash, actor: user });
    await until(
      () => run.snapshot().length === 3 && run.snapshot().every((s) => s.machine.path.length),
    );
    await run.terminate({ actor: user });
    expect(run.snapshot().map((s) => s.status)).toEqual(["terminated", "terminated", "terminated"]);
  });
});

describe("cleanups", () => {
  it("a cleanup returned after its state exited may still write", async () => {
    const files = library(
      [
        {
          key: "Work",
          outputs: { variables: [{ name: "w", required: false }] },
          events: { done: "Done." },
        },
      ],
      [
        ["", "*", "Work"],
        ["Work", "done", ""],
      ],
      {
        "handlers/main/work.ts": [
          `export async function Work(ctx: any) {`,
          `  await new Promise((r) => ctx.signal.addEventListener("abort", r));`,
          `  return () => ctx.files.write("cleaned.txt", "yes");`,
          `}`,
          ``,
        ].join("\n"),
        "triggers/work.ts": `export const Work = { watch: [], observe: () => undefined };\n`,
      },
    );
    const { engine, hash } = await engineFor(files);
    const written: string[] = [];
    engine.bus.on("data.written", (e) => {
      written.push(e.path);
    });
    const run = await engine.start({ process: hash, actor: user });
    await run.control.force("done", { actor: user });
    await run.finished;
    await until(() => written.length === 1);
    expect(written).toEqual(["cleaned.txt"]);
  });
});

describe("a resumed run", () => {
  it("goes on with a cancel it had not finished", async () => {
    // Work's cleanup hangs the first time only: the first engine never finishes the cancel.
    const files = library(
      [
        {
          key: "Work",
          outputs: { variables: [{ name: "w", required: false }] },
          events: { done: "Done." },
        },
      ],
      [
        ["", "*", "Work"],
        ["Work", "done", ""],
      ],
      {
        "handlers/main/work.ts": [
          `export function Work(ctx: any) {`,
          `  return async () => {`,
          `    const g = globalThis as any;`,
          `    g.__workExits = (g.__workExits ?? 0) + 1;`,
          `    if (g.__workExits === 1) await new Promise(() => {});`,
          `    ctx.log("exit Work");`,
          `  };`,
          `}`,
          ``,
        ].join("\n"),
        "triggers/work.ts": `export const Work = { watch: [], observe: () => undefined };\n`,
      },
    );
    const first = await engineFor(files);
    const run = await first.engine.start({ process: first.hash, actor: user, runId: "r1" });
    void run.cancel({ actor: user });
    await until(() => run.snapshot()[0].cancel !== undefined);
    await new Promise((r) => setTimeout(r, 10));
    const snapshot = run.snapshot();
    expect(snapshot[0]).toMatchObject({ status: "running", cancel: { handled: false } });

    const second = first.make();
    const logs = logsOf(second.engine);
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    expect(await resumed.finished).toEqual({ status: "cancelled", event: "cancel" });
    expect(logs).toEqual(["exit Work"]);
  });
});
