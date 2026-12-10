// A run's instances are dumped as snapshots and a run is resumed from them by another engine.
import { describe, expect, it } from "vitest";
import { engineFor, library, loopLibrary, T0, until, user } from "../helpers.ts";

describe("snapshots and resume", () => {
  it("dumps an instance: active path, visits, variables and the run's step", async () => {
    const files = library(
      [
        {
          key: "Loop",
          events: { again: "Once more.", stop: "Enough." },
          outputs: { variables: [{ name: "seen", required: false }] },
        },
      ],
      [
        ["", "*", "Loop"],
        ["Loop", "again", "Loop"],
        ["Loop", "stop", ""],
      ],
      {
        "handlers/main/loop.ts": `export function Loop(ctx: any) {\n  ctx.variables.seen = ctx.visit;\n}\n`,
        "triggers/loop.ts": `export const Loop = { watch: [], observe: (d: any) => (d.get("state:visit") < 3 ? "again" : "stop") };\n`,
      },
    );
    const { engine, hash, steps } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user, parameters: { x: 1 } });
    // Triggers are evaluated after start returns: the first proposal waits too; step it.
    run.control.hold();
    await until(() => run.control.held.length === 1);
    await run.control.step();
    await until(() => run.control.held.length === 1 && steps.length === 1);
    expect(run.snapshot()).toEqual([
      {
        instance: "root",
        process: "P",
        hash,
        status: "running",
        machine: expect.objectContaining({ path: ["P", "Loop"] }),
        visits: { P: 1, Loop: 2 },
        variables: { x: 1, seen: 2 },
        step: 1,
        triggers: [
          { state: "P", visit: 1, enteredAt: T0 },
          { state: "Loop", visit: 2, enteredAt: T0, armed: true },
        ],
      },
    ]);
    run.control.release();
    await run.finished;
    expect(run.snapshot()[0]).toMatchObject({ status: "completed", machine: { path: [] } });
  });

  it("another engine resumes a run from its snapshots and runs it to its end", async () => {
    const setup = await engineFor(loopLibrary());
    const first = await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
    first.control.hold();
    await until(() => first.control.held.length === 1);
    await first.control.step();
    await until(() => first.control.held.length === 1 && setup.steps.length === 1);
    const snapshot = first.snapshot();

    const second = setup.make();
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    expect(resumed.activePath()).toEqual(["P", "Loop"]);
    expect(await resumed.finished).toEqual({ status: "completed", event: "stop" });
    expect(second.steps.map((s) => [s.step, s.event, s.visits])).toEqual([
      [2, "again", { Loop: 3 }],
      [3, "stop", {}],
    ]);
  });

  it("refuses a snapshot of an instance that ended", async () => {
    const setup = await engineFor(loopLibrary());
    const run = await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
    await run.finished;
    await expect(
      setup.make().engine.resume({ run: "r1", owner: user, snapshot: run.snapshot() }),
    ).rejects.toThrow(/ended/);
  });
});

describe("data writes and live snapshots", () => {
  it("reports each write and removal of an instance's files on the bus", async () => {
    const files = library(
      [{ key: "A", outputs: { files: [{ path: "a.txt" }] }, events: { done: "Done." } }],
      [
        ["", "*", "A"],
        ["A", "done", ""],
      ],
      {
        "handlers/main/a.ts": [
          `export async function A(ctx: any) {`,
          `  await ctx.files.write("tmp.txt", "x");`,
          `  await ctx.files.remove("tmp.txt");`,
          `  await ctx.files.write("a.txt", "A");`,
          `}`,
          ``,
        ].join("\n"),
        "triggers/a.ts": `export const A = { watch: [], observe: () => "done" };\n`,
      },
    );
    const { engine, hash } = await engineFor(files);
    const writes: unknown[] = [];
    engine.bus.on("data.written", (w) => {
      // `stored` (the write settling) is not part of what is reported.
      const { stored: _stored, ...reported } = w;
      writes.push(reported);
    });
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    await run.finished;
    expect(writes).toEqual([
      { run: "r1", instance: "root", path: "tmp.txt", content: "x" },
      { run: "r1", instance: "root", path: "tmp.txt", content: null },
      { run: "r1", instance: "root", path: "a.txt", content: "A" },
    ]);
  });

  it("gives the snapshot of a live run by its id, until it ends", async () => {
    const { engine, hash, steps } = await engineFor(loopLibrary());
    let atStep: unknown;
    engine.bus.on("step", (s) => {
      if (s.step === 1) atStep = engine.snapshot("r1")?.[0].machine.path;
    });
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    await run.finished;
    expect(steps.length).toBe(3);
    expect(atStep).toEqual(["P", "Loop"]);
    expect(engine.snapshot("r1")).toBeUndefined();
  });
  // statewalker/statewalker-fsm#99: the outputs a visit wrote before the stop count as changed.
  it("a visit resumed after its handler wrote its outputs passes the outputs check", async () => {
    const files = library(
      [{ key: "Draft", outputs: { files: [{ path: "draft.md" }] }, events: { drafted: "D." } }],
      [
        ["", "*", "Draft"],
        ["Draft", "drafted", ""],
        ["Draft", "failed", ""],
      ],
      {
        "handlers/a/draft.ts": `export async function Draft(ctx: any) {\n  await ctx.files.write("draft.md", "x");\n}\n`,
        "triggers/draft.ts": `export const Draft = { watch: [], observe: () => "drafted" };\n`,
      },
    );
    const first = await engineFor(files);
    const run = await first.engine.start({ process: first.hash, actor: user, runId: "r1" });
    run.control.hold();
    await until(() => run.control.held.length === 1);
    const snapshot = run.snapshot();
    expect(snapshot[0].outputs).toEqual([
      { state: "Draft", visit: 1, entry: { "file:draft.md": null } },
    ]);
    const resumed = await first.make().engine.resume({ run: "r1", owner: user, snapshot });
    expect(await resumed.finished).toMatchObject({ status: "completed", event: "drafted" });
  });

  it("a resumed visit that does not write its outputs still fails the outputs check", async () => {
    const files = library(
      [{ key: "Draft", outputs: { files: [{ path: "draft.md" }] }, events: { drafted: "D." } }],
      [
        ["", "*", "Draft"],
        ["Draft", "drafted", ""],
        ["Draft", "failed", ""],
      ],
      { "triggers/draft.ts": `export const Draft = { watch: [], observe: () => "drafted" };\n` },
    );
    const first = await engineFor(files);
    const run = await first.engine.start({ process: first.hash, actor: user, runId: "r1" });
    run.control.hold();
    await until(() => run.control.held.length === 1);
    const resumed = await first
      .make()
      .engine.resume({ run: "r1", owner: user, snapshot: run.snapshot() });
    expect(await resumed.finished).toMatchObject({ status: "failed", event: "failed" });
  });
});
