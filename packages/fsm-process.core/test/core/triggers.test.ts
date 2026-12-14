// Triggers that observe declared data (statewalker-root#693): evaluated when armed, by dependency
// after every engine write, on notify, on the clock, and once on load; their records and cursors
// travel in the snapshot; timers are clock observations and nothing about them is stored.
import { describe, expect, it } from "vitest";
import { dataFolder } from "../../src/core/index.ts";
import { engineFor, library, T0, until, user } from "../helpers.ts";

const enc = new TextEncoder();
const MIN = 60_000;

/** A leaf `Wait` with events `done` and `other`, its trigger and handler from `code`. */
function waitLibrary(code: Record<string, string>, state: Record<string, unknown> = {}) {
  return library(
    [{ key: "Wait", events: { done: "Done.", other: "Other." }, ...state }],
    [
      ["", "*", "Wait"],
      ["Wait", "done", ""],
      ["Wait", "other", ""],
    ],
    code,
  );
}

const trigger = (body: string) => ({ "triggers/wait.ts": `export const Wait = ${body};\n` });

describe("observe triggers", () => {
  it("fire when armed if their data already says so", async () => {
    const { engine, hash, steps } = await engineFor(
      waitLibrary(
        trigger(
          `{ watch: ["var:go"], observe: (d: any) => (d.get("var:go") ? "done" : undefined) }`,
        ),
      ),
    );
    const run = await engine.start({ process: hash, actor: user, parameters: { go: true } });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
    expect(steps).toMatchObject([{ event: "done", source: "trigger" }]);
  });

  it("are armed once the visit's handlers finished, and fire on the writes they watch", async () => {
    const files = waitLibrary(
      {
        ...trigger(
          `{ watch: ["file:/out.txt"], observe: (d: any) => (d.get("file:/out.txt") === "ok" ? "done" : undefined) }`,
        ),
        "handlers/main/wait.ts": `export async function Wait(ctx: any) {\n  await ctx.files.write("out.txt", "ok");\n}\n`,
      },
      { outputs: { files: [{ path: "out.txt" }] } },
    );
    const { engine, hash } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
  });

  it("are evaluated by dependency: a write they do not watch does not evaluate them", async () => {
    const counter = `(globalThis as any).__evals = ((globalThis as any).__evals ?? 0) + 1`;
    const files = waitLibrary({
      ...trigger(
        `{ watch: ["var:go"], observe: (d: any) => { ${counter}; return d.get("var:go") ? "done" : undefined; } }`,
      ),
    });
    const { engine, hash } = await engineFor(files);
    (globalThis as any).__evals = 0;
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    await until(() => (globalThis as any).__evals === 1);
    await run.control.edit("root", { files: { "a.txt": "x" } }, { actor: user });
    await run.control.edit("root", { variables: { set: { other: 1 } } }, { actor: user });
    await new Promise((r) => setTimeout(r, 5));
    expect((globalThis as any).__evals).toBe(1);
    await run.control.edit("root", { variables: { set: { go: true } } }, { actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
    expect((globalThis as any).__evals).toBe(2);
  });

  it("are evaluated once for the changes made in one turn, and see the last of them (statewalker-fsm#272)", async () => {
    const counter = `(globalThis as any).__evals = ((globalThis as any).__evals ?? 0) + 1`;
    const files = waitLibrary(
      trigger(
        `{ watch: ["file:/in.txt"], observe: (d: any) => { ${counter}; return d.get("file:/in.txt") === "20" ? "done" : undefined; } }`,
      ),
    );
    const { engine, hash, runStore } = await engineFor(files);
    (globalThis as any).__evals = 0;
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    await until(() => (globalThis as any).__evals === 1);
    const notified: Promise<void>[] = [];
    for (let i = 1; i <= 20; i++) {
      await runStore.files.write(`${dataFolder("r1", "root")}/in.txt`, [enc.encode(String(i))]);
      notified.push(run.notify(["file:/in.txt"]));
    }
    await Promise.all(notified);
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
    expect((globalThis as any).__evals).toBe(2);
  });

  it("see writes from outside the engine when notified", async () => {
    const files = waitLibrary(
      trigger(
        `{ watch: ["file:/in.txt"], observe: (d: any) => (d.get("file:/in.txt") ? "done" : undefined) }`,
      ),
    );
    const { engine, hash, runStore } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    await runStore.files.write(`${dataFolder("r1", "root")}/in.txt`, [enc.encode("hi")]);
    await new Promise((r) => setTimeout(r, 5));
    expect(run.activePath()).toEqual(["P", "Wait"]);
    await run.notify(["file:/in.txt"]);
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
  });

  it("list a folder of the run's shared data, written by a handler", async () => {
    const files = waitLibrary(
      {
        ...trigger(
          `{ watch: ["shared:/votes/*"], observe: (d: any) => (d.list("shared:/votes").length === 2 ? "done" : undefined) }`,
        ),
        "handlers/main/wait.ts": [
          `export async function Wait(ctx: any) {`,
          `  await ctx.shared.write("votes/a.json", "1");`,
          `  await ctx.shared.write("votes/b.json", "1");`,
          `}`,
          ``,
        ].join("\n"),
      },
      { outputs: { variables: [{ name: "none", required: false }] } },
    );
    const { engine, hash } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
  });

  it("assign variables in the commit of their transition", async () => {
    const files = library(
      [
        { key: "Wait", events: { done: "Done." } },
        { key: "Next", events: { end: "End." } },
      ],
      [
        ["", "*", "Wait"],
        ["Wait", "done", "Next"],
        ["Next", "end", ""],
      ],
      {
        ...trigger(
          `{ watch: [], observe: () => ({ event: "done", facts: { why: "now" }, assign: { result: 42 } }) }`,
        ),
        "triggers/next.ts": `export const Next = { watch: ["var:result"], observe: (d: any) => (d.get("var:result") === 42 ? "end" : undefined) };\n`,
      },
    );
    const { engine, hash, steps } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "end" });
    expect(steps[0]).toMatchObject({ event: "done", facts: { why: "now" } });
    expect(run.snapshot()[0].variables).toEqual({ result: 42 });
  });

  it("assign declared outputs: the outputs check sees what they assign", async () => {
    const files = waitLibrary(
      trigger(`{ watch: [], observe: () => ({ event: "done", assign: { result: 1 } }) }`),
      { outputs: { variables: [{ name: "result" }] } },
    );
    const { engine, hash } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
  });

  it("assign nothing when a step check refuses their event", async () => {
    const files = waitLibrary(
      // Built at run time, so the build's P2 does not see it: the step check at commit does.
      trigger(
        `{ watch: [], observe: () => ({ event: ["no", "pe"].join(""), assign: { result: 42 } }) }`,
      ),
    );
    const { engine, hash, steps } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "failed", event: "failed" });
    expect(steps[0]).toMatchObject({
      event: "failed",
      facts: { check: "events", proposed: "nope" },
    });
    expect(run.snapshot()[0].variables).toEqual({});
  });

  it("fail the visit when they read outside their watches, or are not declarations", async () => {
    for (const [code, message] of [
      [
        trigger(`{ watch: ["var:a"], observe: (d: any) => (d.get("var:b") ? "done" : undefined) }`),
        /var:b outside the declared watches/,
      ],
      // A malformed watch (the build's P8 refuses function exports).
      [trigger(`{ watch: ["nope"], observe: () => "done" }`), /not a trigger declaration/],
    ] as const) {
      const { engine, hash, steps } = await engineFor(waitLibrary(code), {});
      const run = await engine.start({ process: hash, actor: user });
      expect(await run.finished).toEqual({ status: "failed", event: "failed" });
      expect(steps[0].facts).toMatchObject({ check: "error" });
      expect(String(steps[0].facts?.message)).toMatch(message);
    }
  });

  it("observe the clock: reached(t) wakes the run at t, and nothing is stored about it", async () => {
    const files = waitLibrary(
      trigger(
        `{ watch: ["clock"], observe: (d: any) => (d.reached(d.get("state:enteredAt") + 60000) ? "done" : undefined) }`,
      ),
    );
    const { engine, hash, clock } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user });
    await until(() => clock.alarm === T0 + MIN);
    const [snapshot] = run.snapshot();
    expect("timers" in snapshot).toBe(false);
    expect(snapshot.triggers).toEqual([
      { state: "P", visit: 1, enteredAt: T0 },
      { state: "Wait", visit: 1, enteredAt: T0, armed: true },
    ]);
    clock.advance(MIN);
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
  });
});

describe("subscribe triggers", () => {
  const inbox = `{
  watch: ["file:/inbox/*"],
  init: (d: any) => d.list("file:/inbox").map((e: any) => e.name),
  on: (d: any, seen: string[]) => {
    const name = d.list("file:/inbox").map((e: any) => e.name).find((n: string) => !seen.includes(n));
    return name ? { event: { event: "done", facts: { name } }, seen: [...seen, name] } : { seen };
  },
}`;

  it("keep their cursor in the snapshot, and emit on a change from it", async () => {
    // Its cursor starts from the data as the visit found it: an empty inbox.
    const { engine, hash, steps } = await engineFor(waitLibrary(trigger(inbox)));
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    expect(run.snapshot()[0].triggers?.[1]).toMatchObject({ armed: true, seen: [] });
    await run.control.edit("root", { files: { "inbox/new.txt": "new" } }, { actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
    expect(steps[0].facts).toEqual({ name: "new.txt" });
  });

  it("see a change made while the run was unloaded on their first evaluation after a reload", async () => {
    const setup = await engineFor(waitLibrary(trigger(inbox)));
    const first = await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
    await until(() => first.snapshot()[0].triggers?.[1]?.armed === true);
    const snapshot = first.snapshot();
    first.control.hold();
    // The run is unloaded; a file arrives.
    await setup.runStore.files.write(`${dataFolder("r1", "root")}/inbox/new.txt`, [
      enc.encode("x"),
    ]);
    const second = setup.make();
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    await resumed.finished;
    expect(second.steps).toMatchObject([{ event: "done", facts: { name: "new.txt" } }]);
  });
});

describe("triggers after a reload", () => {
  it("are evaluated once the resumed visit's handlers ran again, not on the data they left", async () => {
    const files = waitLibrary(
      {
        ...trigger(`{ watch: [], observe: () => "done" }`),
        "handlers/main/wait.ts": [
          `export async function Wait(ctx: any) {`,
          `  await (globalThis as any).__gate;`,
          `  await ctx.files.write("out.txt", "ok");`,
          `}`,
          ``,
        ].join("\n"),
      },
      { outputs: { files: [{ path: "out.txt" }] } },
    );
    const g = globalThis as any;
    g.__gate = new Promise(() => {});
    const setup = await engineFor(files);
    const first = await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
    // Stopped while its handler had not finished: the record is armed, the output not written.
    const snapshot = first.snapshot();
    expect(snapshot[0].triggers?.[1]).toMatchObject({ state: "Wait", armed: true });
    first.control.hold();
    g.__gate = new Promise((r) => setTimeout(r, 20));
    const second = setup.make();
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    expect(await resumed.finished).toEqual({ status: "completed", event: "done" });
    // The handler ran again before the trigger was evaluated: its output is written.
    expect(await setup.runStore.files.exists(`${dataFolder("r1", "root")}/out.txt`)).toBe(true);
  });
});

describe("timers are clock observations", () => {
  it("after and timeout wake at their time from the visit's entry, recomputed after a reload", async () => {
    const files = waitLibrary(trigger(`{ watch: [], observe: () => undefined }`), {
      after: { "30m": "other" },
    });
    const setup = await engineFor(files);
    const first = await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
    await until(() => setup.clock.alarm === T0 + 30 * MIN);
    const snapshot = first.snapshot();
    expect("timers" in snapshot[0]).toBe(false);
    first.control.hold();
    setup.clock.advance(40 * MIN);
    const second = setup.make();
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    expect(await resumed.finished).toEqual({ status: "completed", event: "other" });
    expect(second.steps).toMatchObject([
      {
        event: "other",
        source: "timer",
        facts: { timer: "Wait/after/30m", fireAt: T0 + 30 * MIN },
      },
    ]);
  });

  it("a composite's timer whose event stays inside it never fires again, after a reload too", async () => {
    const never = `export const A = { watch: [], observe: () => undefined };\nexport const B = A;\n`;
    const files = library(
      [
        {
          key: "Outer",
          after: { "10m": "tick" },
          events: { tick: "Ten minutes in.", end: "Done." },
          transitions: [
            ["", "*", "A"],
            ["A", "tick", "B"],
          ],
          states: [
            { key: "A", description: "A.", outcome: "A.", events: { tick: "Ten minutes in." } },
            { key: "B", description: "B.", outcome: "B.", events: { end: "Done." } },
          ],
        },
      ],
      [
        ["", "*", "Outer"],
        // Only for the validator: A's own transition takes `tick` first, so Outer stays active.
        ["Outer", "tick", "Outer"],
        ["Outer", "end", ""],
      ],
      { "triggers/ab.ts": never },
    );
    const setup = await engineFor(files);
    const first = await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
    await until(() => setup.clock.alarm === T0 + 10 * MIN);
    setup.clock.advance(10 * MIN);
    await until(() => first.activePath().includes("B"));
    expect(setup.steps.map((s) => s.event)).toEqual(["tick"]);
    expect(setup.clock.alarm).toBeUndefined();
    const snapshot = first.snapshot();
    expect(snapshot[0].triggers?.find((r) => r.state === "Outer")).toMatchObject({
      delivered: ["Outer/after/10m"],
    });
    first.control.hold();
    // Reloaded later: the timer is recomputed as reached, and was delivered: it does not fire.
    setup.clock.advance(60 * MIN);
    const second = setup.make();
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    await new Promise((r) => setTimeout(r, 20));
    expect(second.steps).toEqual([]);
    expect(resumed.activePath()).toEqual(["P", "Outer", "B"]);
    expect(setup.clock.alarm).toBeUndefined();
    await resumed.terminate({ actor: user });
  });

  it("an at timer follows its variable when it changes", async () => {
    const files = waitLibrary(trigger(`{ watch: [], observe: () => undefined }`), {
      at: { dueAt: "other" },
    });
    const { engine, hash, clock, steps } = await engineFor(files);
    const run = await engine.start({
      process: hash,
      actor: user,
      parameters: { dueAt: T0 + 60 * MIN },
    });
    await until(() => clock.alarm === T0 + 60 * MIN);
    await run.control.edit(
      "root",
      { variables: { set: { dueAt: T0 + 10 * MIN } } },
      { actor: user },
    );
    expect(clock.alarm).toBe(T0 + 10 * MIN);
    clock.advance(10 * MIN);
    expect(await run.finished).toEqual({ status: "completed", event: "other" });
    expect(steps[0].facts).toMatchObject({ timer: "Wait/at/dueAt", fireAt: T0 + 10 * MIN });
  });
});
