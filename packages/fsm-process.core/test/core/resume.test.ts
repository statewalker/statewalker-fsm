// A run's instances are dumped as snapshots and a run is resumed from them by another engine.
import { describe, expect, it } from "vitest";
import { engineFor, library, loopLibrary, until, user } from "../helpers.ts";

describe("snapshots and resume", () => {
  it("dumps an instance: active path, visits, variables and the run's step", async () => {
    const files = library(
      [{ key: "Loop", events: { again: "Once more.", stop: "Enough." } }],
      [
        ["", "*", "Loop"],
        ["Loop", "again", "Loop"],
        ["Loop", "stop", ""],
      ],
      {
        "triggers/loop.ts": [
          `export function Loop(ctx: any) {`,
          `  ctx.variables.seen = ctx.visit;`,
          `  ctx.propose(ctx.visit < 3 ? "again" : "stop");`,
          `}`,
          ``,
        ].join("\n"),
      },
    );
    const { engine, hash, steps } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user, parameters: { x: 1 } });
    run.control.hold();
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
