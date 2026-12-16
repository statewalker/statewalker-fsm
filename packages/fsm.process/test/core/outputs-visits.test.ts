// The outputs check across visits (statewalker-fsm#304, option B): a state's first visit must
// change each required output, a later visit must leave it present, and a trigger's assign
// counts as producing the variable.
import { describe, expect, it } from "vitest";
import { engineFor, library, user } from "../helpers.ts";

const out = (names: string[]) => ({ variables: names.map((name) => ({ name })) });

describe("the outputs check across visits", () => {
  it("passes a loop whose second visit produces the same value", async () => {
    const files = library(
      [{ key: "Diagnose", outputs: out(["severity"]), events: { again: "Again.", stop: "Stop." } }],
      [
        ["", "*", "Diagnose"],
        ["Diagnose", "again", "Diagnose"],
        ["Diagnose", "stop", ""],
      ],
      {
        "handlers/actions/d.ts": `export function Diagnose(ctx: any) {\n  ctx.variables.severity = "high";\n}\n`,
        "triggers/d.ts": `export const Diagnose = { watch: [], observe: (d: any) => (d.get("state:visit") < 2 ? "again" : "stop") };\n`,
      },
    );
    const { engine, hash, steps } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "stop" });
    expect(steps.map((s) => s.event)).toEqual(["again", "stop"]);
  });

  it("passes an output only some exits write, once an earlier visit wrote it", async () => {
    const files = library(
      [
        {
          key: "Review",
          outputs: out(["question"]),
          events: { sendBack: "Send back.", approve: "Approve." },
        },
      ],
      [
        ["", "*", "Review"],
        ["Review", "sendBack", "Review"],
        ["Review", "approve", ""],
      ],
      {
        "handlers/actions/r.ts": `export function Review(ctx: any) {\n  if (ctx.visit === 1) ctx.variables.question = "why?";\n}\n`,
        "triggers/r.ts": `export const Review = { watch: [], observe: (d: any) => (d.get("state:visit") < 2 ? "sendBack" : "approve") };\n`,
      },
    );
    const { engine, hash, steps } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "approve" });
    expect(steps.map((s) => s.event)).toEqual(["sendBack", "approve"]);
  });

  it("still fails an output only some exits write, on a first visit taking the other exit", async () => {
    const files = library(
      [{ key: "Review", outputs: out(["question"]), events: { approve: "Approve." } }],
      [
        ["", "*", "Review"],
        ["Review", "approve", ""],
      ],
      { "triggers/r.ts": `export const Review = { watch: [], observe: () => "approve" };\n` },
    );
    const { engine, hash, steps } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "failed", event: "failed" });
    expect(steps[0].facts).toMatchObject({ message: "declared outputs did not change: question" });
  });

  it("still fails the second of two states writing the same output with an equal value", async () => {
    const files = library(
      [
        { key: "A", outputs: out(["x"]), events: { next: "Next." } },
        { key: "B", outputs: out(["x"]), events: { done: "Done." } },
      ],
      [
        ["", "*", "A"],
        ["A", "next", "B"],
        ["B", "done", ""],
      ],
      {
        "handlers/actions/ab.ts": `export function A(ctx: any) {\n  ctx.variables.x = 1;\n}\nexport function B(ctx: any) {\n  ctx.variables.x = 1;\n}\n`,
        "triggers/ab.ts": `export const A = { watch: [], observe: () => "next" };\nexport const B = { watch: [], observe: () => "done" };\n`,
      },
    );
    const { engine, hash, steps } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "failed", event: "failed" });
    expect(steps[1].facts).toMatchObject({ message: "declared outputs did not change: x" });
  });

  it("counts a trigger's assign of an equal value as producing the output", async () => {
    const files = library(
      [{ key: "Decide", outputs: out(["decision"]), events: { done: "Done." } }],
      [
        ["", "*", "Decide"],
        ["Decide", "done", ""],
      ],
      {
        "triggers/d.ts": `export const Decide = { watch: [], observe: () => ({ event: "done", assign: { decision: "yes" } }) };\n`,
      },
    );
    const { engine, hash } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user, parameters: { decision: "yes" } });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
  });

  it("fails a first visit that writes nothing", async () => {
    const files = library(
      [{ key: "Write", outputs: out(["count"]), events: { done: "Done." } }],
      [
        ["", "*", "Write"],
        ["Write", "done", ""],
      ],
      { "triggers/w.ts": `export const Write = { watch: [], observe: () => "done" };\n` },
    );
    const { engine, hash, steps } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user, parameters: { count: 3 } });
    expect(await run.finished).toEqual({ status: "failed", event: "failed" });
    expect(steps[0].facts).toEqual({
      check: "outputs",
      message: "declared outputs did not change: count",
      proposed: "done",
    });
  });

  it("fails a later visit that leaves the output absent", async () => {
    const files = library(
      [{ key: "Loop", outputs: out(["v"]), events: { again: "Again.", stop: "Stop." } }],
      [
        ["", "*", "Loop"],
        ["Loop", "again", "Loop"],
        ["Loop", "stop", ""],
      ],
      {
        "handlers/actions/l.ts": `export function Loop(ctx: any) {\n  if (ctx.visit === 1) ctx.variables.v = 1;\n  else delete ctx.variables.v;\n}\n`,
        "triggers/l.ts": `export const Loop = { watch: [], observe: (d: any) => (d.get("state:visit") < 2 ? "again" : "stop") };\n`,
      },
    );
    const { engine, hash, steps } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "failed", event: "failed" });
    expect(steps[1].facts).toEqual({
      check: "outputs",
      message: "declared outputs are absent: v",
      proposed: "stop",
    });
  });
});

describe("the outputs check, a pattern entry (#428)", () => {
  const chart = (handler: string) =>
    library(
      [{ key: "Split", outputs: { files: [{ path: "issues/*.md" }] }, events: { done: "Done." } }],
      [
        ["", "*", "Split"],
        ["Split", "done", ""],
      ],
      {
        "handlers/actions/s.ts": `export async function Split(ctx: any) {\n${handler}\n}\n`,
        "triggers/s.ts": `export const Split = { watch: [], observe: () => "done" };\n`,
      },
    );

  it("passes a first visit that adds a matching file", async () => {
    const { engine, hash } = await engineFor(
      chart(`  await ctx.files.write("issues/01-a.md", "A");`),
    );
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
  });

  it("fails a first visit that writes only files the pattern does not match", async () => {
    const { engine, hash, steps } = await engineFor(
      chart(
        `  await ctx.files.write("issues/deep/01.md", "A");\n  await ctx.files.write("notes.md", "n");`,
      ),
    );
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "failed", event: "failed" });
    expect(steps[0].facts).toMatchObject({
      message: "declared outputs did not change: issues/*.md",
    });
  });
});
