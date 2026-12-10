// A run as its host sees it: the gate controls, the step checks and the state context.
import { describe, expect, it } from "vitest";
import { AccessDeniedError, type Actor, type EngineEvents } from "../../src/core/index.ts";
import { engineFor, library, loopLibrary, until, user } from "../helpers.ts";

describe("the gate", () => {
  it("holds proposals, steps one at a time, then releases the rest", async () => {
    const { engine, hash, steps } = await engineFor(loopLibrary());
    const run = await engine.start({ process: hash, actor: user });
    // The first proposal may already be committing; hold from the next one on.
    run.control.hold();
    await until(() => run.control.held.length === 1);
    const before = steps.length;
    expect(run.control.held[0]).toMatchObject({ instance: "root", event: "again" });
    expect(await run.control.step()).toBe(true);
    expect(steps.length).toBe(before + 1);
    await until(() => run.control.held.length === 1);
    expect(steps.length).toBe(before + 1);
    run.control.release();
    expect(await run.finished).toEqual({ status: "completed", event: "stop" });
    expect(steps.map((s) => s.event)).toEqual(["again", "again", "stop"]);
  });

  it("commits a forced event with its actor, even while a long handler works", async () => {
    const files = library(
      [
        {
          key: "Wait",
          outputs: { variables: [{ name: "aborted" }] },
          events: { done: "Done.", skip: "An operator skips the wait." },
        },
        { key: "After", events: { done: "Done." } },
      ],
      [
        ["", "*", "Wait"],
        ["Wait", "skip", "After"],
        ["Wait", "done", ""],
        ["After", "done", ""],
      ],
      {
        "handlers/actions/wait.ts": [
          `export async function P(ctx: any) {`,
          `  ctx.variables.aborted = [];`,
          `}`,
          `export async function Wait(ctx: any) {`,
          `  await new Promise((resolve) => ctx.signal.addEventListener("abort", resolve));`,
          `  ctx.log("aborted");`,
          `}`,
          ``,
        ].join("\n"),
        "triggers/wait.ts": `export function* Wait() {}\nexport function* After() {\n  yield "done";\n}\n`,
      },
    );
    const { engine, hash, steps } = await engineFor(files);
    const aborted: string[] = [];
    engine.bus.on("log", (l) => {
      if (l.message === "aborted") aborted.push(l.state[1]);
    });
    const run = await engine.start({ process: hash, actor: user });
    const operator: Actor = { kind: "person", id: "operator" };
    expect(await run.control.force("skip", { actor: operator, facts: { why: "test" } })).toBe(true);
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
    expect(steps[0]).toMatchObject({
      event: "skip",
      source: "forced",
      actor: operator,
      facts: { why: "test" },
      from: ["P", "Wait"],
      to: ["P", "After"],
    });
    expect(aborted).toEqual(["Wait"]);
  });

  it("drops a second proposal of a visit after the first committed", async () => {
    const files = library(
      [
        { key: "Two", events: { first: "First.", second: "Second." } },
        { key: "Next", events: { done: "Done." } },
      ],
      [
        ["", "*", "Two"],
        ["Two", "first", "Next"],
        ["Two", "second", "Next"],
        ["Next", "done", ""],
      ],
      {
        "triggers/two.ts": [
          `export async function* Two() {`,
          `  yield "first";`,
          `  yield "second";`,
          `}`,
          `export async function Next(ctx: any) {`,
          `  await new Promise((r) => setTimeout(r, 5));`,
          `  ctx.propose("done");`,
          `}`,
          ``,
        ].join("\n"),
      },
    );
    const { engine, hash, steps, dropped } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user });
    await run.finished;
    expect(steps.map((s) => s.event)).toEqual(["first", "done"]);
    expect(dropped.map((d) => d.event)).toEqual(["second"]);
  });
});

describe("triggers", () => {
  it("may return an array of proposals", async () => {
    const files = library(
      [{ key: "A", events: { done: "Done." } }],
      [
        ["", "*", "A"],
        ["A", "done", ""],
      ],
      { "triggers/a.ts": `export function A() {\n  return ["done"];\n}\n` },
    );
    const { engine, hash } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
  });
});

describe("step checks", () => {
  it("fail a leaf whose required input is missing", async () => {
    const files = library(
      [
        {
          key: "Read",
          inputs: { files: [{ path: "in.md", required: true }] },
          events: { done: "Done." },
        },
      ],
      [
        ["", "*", "Read"],
        ["Read", "done", ""],
      ],
      { "triggers/read.ts": `export function* Read() {\n  yield "done";\n}\n` },
    );
    const { engine, hash, steps } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "failed", event: "failed" });
    expect(steps[0]).toMatchObject({
      event: "failed",
      source: "check",
      facts: { check: "inputs", message: "missing required inputs: in.md" },
    });
  });

  it("fail a leaf whose declared output did not change", async () => {
    const files = library(
      [
        {
          key: "Write",
          outputs: { files: [{ path: "out.md" }], variables: [{ name: "count" }] },
          events: { done: "Done." },
        },
      ],
      [
        ["", "*", "Write"],
        ["Write", "done", ""],
      ],
      {
        "handlers/actions/write.ts": `export async function Write(ctx: any) {\n  await ctx.files.write("out.md", "x");\n}\n`,
        "triggers/write.ts": `export function* Write() {\n  yield "done";\n}\n`,
      },
    );
    const { engine, hash, steps } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "failed", event: "failed" });
    expect(steps[0].facts).toEqual({
      check: "outputs",
      message: "declared outputs did not change: count",
      proposed: "done",
    });
  });

  it("fail a state whose handler throws", async () => {
    const files = library(
      [{ key: "Boom", outputs: { files: [{ path: "x" }] }, events: { done: "Done." } }],
      [
        ["", "*", "Boom"],
        ["Boom", "done", ""],
      ],
      {
        "handlers/actions/boom.ts": `export function Boom() {\n  throw new Error("boom");\n}\n`,
        "triggers/boom.ts": `export function* Boom() {\n  yield "done";\n}\n`,
      },
    );
    const { engine, hash, steps } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "failed", event: "failed" });
    expect(steps[0].facts).toEqual({ check: "error", message: "a handler failed: boom" });
  });
});

describe("the state context", () => {
  it("is narrow: the state, its visit, files, variables, item, shared data, signal, propose, spawn, show, ask, action, log and now", async () => {
    const files = library(
      [{ key: "Look", outputs: { variables: [{ name: "seen" }] }, events: { done: "Done." } }],
      [
        ["", "*", "Look"],
        ["Look", "done", ""],
      ],
      {
        "handlers/actions/look.ts": [
          `export function Look(ctx: any) {`,
          `  ctx.variables.seen = true;`,
          `  ctx.log("looked", {`,
          `    keys: Object.keys(ctx).sort(),`,
          `    path: ctx.state.path,`,
          `    visit: ctx.visit,`,
          `    now: ctx.now(),`,
          `    aborted: ctx.signal.aborted,`,
          `    start: ctx.variables.start,`,
          `  });`,
          `}`,
          ``,
        ].join("\n"),
        "triggers/look.ts": `export function* Look() {\n  yield "done";\n}\n`,
      },
    );
    const { engine, hash } = await engineFor(files);
    const logs: EngineEvents["log"][] = [];
    engine.bus.on("log", (l) => {
      logs.push(l);
    });
    const run = await engine.start({ process: hash, actor: user, parameters: { start: 1 } });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
    expect(logs).toEqual([
      {
        run: run.id,
        instance: "root",
        state: ["P", "Look"],
        message: "looked",
        data: {
          keys: [
            "action",
            "ask",
            "files",
            "item",
            "log",
            "now",
            "propose",
            "shared",
            "show",
            "signal",
            "spawn",
            "state",
            "variables",
            "visit",
          ],
          path: ["P", "Look"],
          visit: 1,
          now: Date.UTC(2026, 0, 1),
          aborted: false,
          start: 1,
        },
      },
    ]);
  });
});

describe("access", () => {
  it("refuses to start a process for an actor the policy refuses", async () => {
    const { engine, hash } = await engineFor(loopLibrary());
    await expect(
      engine.start({ process: hash, actor: { kind: "person", id: "stranger" } }),
    ).rejects.toBeInstanceOf(AccessDeniedError);
  });
});
