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
          `  await new Promise(() => {});`,
          `}`,
          ``,
        ].join("\n"),
        "exits/wait.ts": `export function Wait(ctx: any) {\n  ctx.log("aborted");\n}\n`,
        "triggers/wait.ts": `export const Wait = { watch: [], observe: () => undefined };\nexport const After = { watch: [], observe: () => "done" };\n`,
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
        // Two proposes the event its variable names: each change of it is a new proposal.
        "triggers/two.ts": [
          `export const Two = { watch: ["var:pick"], observe: (d: any) => d.get("var:pick") };`,
          `export const Next = { watch: [], observe: () => "done" };`,
          ``,
        ].join("\n"),
      },
    );
    const { engine, hash, steps, dropped } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    run.control.hold();
    await run.control.edit("root", { variables: { set: { pick: "first" } } }, { actor: user });
    await until(() => run.control.held.length === 1);
    await run.control.edit("root", { variables: { set: { pick: "second" } } }, { actor: user });
    await until(() => run.control.held.length === 2);
    run.control.release();
    await run.finished;
    expect(steps.map((s) => s.event)).toEqual(["first", "done"]);
    expect(dropped.map((d) => d.event)).toEqual(["second"]);
  });
});

describe("triggers", () => {
  it("may return one proposal, not an array of them: an array fails the visit", async () => {
    // Declared triggers return one event at a time (statewalker-root#693): an evaluation is one
    // observation, and the next change of its data is the next one.
    const files = library(
      [{ key: "A", events: { done: "Done." } }],
      [
        ["", "*", "A"],
        ["A", "done", ""],
      ],
      { "triggers/a.ts": `export const A = { watch: [], observe: () => ["done"] };\n` },
    );
    const { engine, hash, steps } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "failed", event: "failed" });
    expect(steps[0].facts).toMatchObject({ check: "error" });
    expect(String(steps[0].facts?.message)).toMatch(/not an event/);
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
      { "triggers/read.ts": `export const Read = { watch: [], observe: () => "done" };\n` },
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
        "triggers/write.ts": `export const Write = { watch: [], observe: () => "done" };\n`,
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
        "triggers/boom.ts": `export const Boom = { watch: [], observe: () => "done" };\n`,
      },
    );
    const { engine, hash, steps } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "failed", event: "failed" });
    expect(steps[0].facts).toEqual({ check: "error", message: "a handler failed: boom" });
  });

  it("fail a state whose handler names a file with a leading slash, naming the path and the rule", async () => {
    // statewalker-fsm#305: built at run time, so the build's P5 cannot see it.
    const files = library(
      [{ key: "Write", outputs: { files: [{ path: "x.md" }] }, events: { done: "Done." } }],
      [
        ["", "*", "Write"],
        ["Write", "done", ""],
      ],
      {
        "handlers/actions/write.ts": `export async function Write(ctx: any) {\n  const at = "/";\n  await ctx.files.write(at + "x.md", "x");\n}\n`,
        "triggers/write.ts": `export const Write = { watch: [], observe: () => "done" };\n`,
      },
    );
    const { engine, hash, steps } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "failed", event: "failed" });
    expect(steps[0].facts).toEqual({
      check: "error",
      message: `a handler failed: "/x.md" is not a path inside the instance's files: it starts with "/": write "x.md" (rule P5: a path in the instance's files is relative to its folder)`,
    });
  });

  it("fail a state that shows a file block with a leading slash, naming the path", async () => {
    const files = library(
      [{ key: "Show", outputs: { files: [{ path: "x.md" }] }, events: { done: "Done." } }],
      [
        ["", "*", "Show"],
        ["Show", "done", ""],
      ],
      {
        "handlers/actions/show.ts": `export async function Show(ctx: any) {\n  await ctx.files.write("x.md", "x");\n  const at = "/";\n  ctx.show("out", { kind: "file", path: at + "x.md" });\n}\n`,
        "triggers/show.ts": `export const Show = { watch: [], observe: () => "done" };\n`,
      },
    );
    const { engine, hash, steps } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "failed", event: "failed" });
    const message = String((steps[0].facts as { message?: string }).message);
    expect(message).toContain(`a file block's path "/x.md" starts with "/": write "x.md"`);
  });
});

describe("the state context", () => {
  it("is narrow: the state, its visit, files, variables, item, shared data, spawn, show, form, action, job, step, onExit, log and now", async () => {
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
          `    start: ctx.variables.start,`,
          `  });`,
          `}`,
          ``,
        ].join("\n"),
        "triggers/look.ts": `export const Look = { watch: [], observe: () => "done" };\n`,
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
            "files",
            "form",
            "item",
            "job",
            "log",
            "now",
            "onExit",
            "shared",
            "show",
            "spawn",
            "state",
            "step",
            "variables",
            "visit",
          ],
          path: ["P", "Look"],
          visit: 1,
          now: Date.UTC(2026, 0, 1),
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
