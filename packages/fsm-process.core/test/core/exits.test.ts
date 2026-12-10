// Exits (statewalker-root#695): cleanups a visit records with `ctx.onExit(key, kind, params)` run
// when its state exits, newest first, after the state's declared exit handler (`exits/`). The
// built-in kinds remove a folder or a file of the instance's data; process code adds its own
// kinds (`cleanups/`). The records travel in the instance's snapshot: a resumed run still runs
// them. Handlers return nothing and have no signal.
import { describe, expect, it } from "vitest";
import type { EngineEvents } from "../../src/core/index.ts";
import { engineFor, library, until, user } from "../helpers.ts";

/** `Work` (a leaf) is left by `done`; `code` gives the process's handlers and the rest. */
function workLibrary(code: Record<string, string>) {
  return library(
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
      "triggers/work.ts": `export const Work = { watch: [], observe: () => undefined };\n`,
      ...code,
    },
  );
}

/** A handler that makes a temporary folder and records its removal. */
const TEMP_FOLDER = [
  `export async function Work(ctx: any) {`,
  `  ctx.onExit("tmp", "removeFolder", { path: "tmp" });`,
  `  await ctx.files.write("tmp/a.txt", "a");`,
  `  await ctx.files.write("tmp/sub/b.txt", "b");`,
  `  await ctx.files.write("kept.txt", "k");`,
  `}`,
  ``,
].join("\n");

function written(engine: {
  bus: { on: (e: "data.written", h: (e: EngineEvents["data.written"]) => void) => void };
}) {
  const out: string[] = [];
  engine.bus.on("data.written", (e) => {
    out.push(`${e.path}${e.content === null ? " removed" : ""}`);
  });
  return out;
}

describe("recorded cleanups", () => {
  it("removeFolder: a folder made on entry is removed on exit, file by file", async () => {
    const { engine, hash, runStore } = await engineFor(
      workLibrary({ "handlers/main/work.ts": TEMP_FOLDER }),
    );
    const writes = written(engine);
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    await until(() => writes.length === 3);
    expect(run.snapshot()[0].cleanups).toEqual([
      { state: "Work", visit: 1, key: "tmp", kind: "removeFolder", params: { path: "tmp" } },
    ]);
    await run.control.force("done", { actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
    expect(writes.slice(3).sort()).toEqual(["tmp/a.txt removed", "tmp/sub/b.txt removed"]);
    const data = "/runs/r1/instances/root/data";
    expect(await runStore.files.exists(`${data}/tmp`)).toBe(false);
    expect(await runStore.files.exists(`${data}/kept.txt`)).toBe(true);
    expect(run.snapshot()[0].cleanups).toBeUndefined();
  });

  it("removeFile removes one file; a missing file or folder is no error", async () => {
    const { engine, hash, runStore } = await engineFor(
      workLibrary({
        "handlers/main/work.ts": [
          `export async function Work(ctx: any) {`,
          `  ctx.onExit("a", "removeFile", { path: "a.txt" });`,
          `  ctx.onExit("never", "removeFile", { path: "never.txt" });`,
          `  ctx.onExit("none", "removeFolder", { path: "none" });`,
          `  await ctx.files.write("a.txt", "a");`,
          `}`,
          ``,
        ].join("\n"),
      }),
    );
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    await until(() => (run.snapshot()[0].cleanups?.length ?? 0) === 3);
    await run.control.force("done", { actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
    expect(await runStore.files.exists("/runs/r1/instances/root/data/a.txt")).toBe(false);
  });

  it("run newest first, after the state's exit handler; process code adds kinds", async () => {
    const { engine, hash } = await engineFor(
      workLibrary({
        "handlers/main/work.ts": [
          `export function Work(ctx: any) {`,
          `  ctx.onExit("first", "note", { text: "first" });`,
          `  ctx.onExit("second", "note", { text: "second" });`,
          `}`,
          ``,
        ].join("\n"),
        "exits/work.ts": [
          `export function Work(ctx: any) {`,
          `  ctx.log("exit Work " + ctx.visit);`,
          `}`,
          ``,
        ].join("\n"),
        "cleanups/note.ts": [
          `export function note(params: any, ctx: any) {`,
          `  ctx.log("cleanup " + params.text);`,
          `}`,
          ``,
        ].join("\n"),
      }),
    );
    const logs: string[] = [];
    engine.bus.on("log", (e) => {
      logs.push(e.message);
    });
    const run = await engine.start({ process: hash, actor: user });
    await until(() => (run.snapshot()[0].cleanups?.length ?? 0) === 2);
    await run.control.force("done", { actor: user });
    await run.finished;
    expect(logs).toEqual(["exit Work 1", "cleanup second", "cleanup first"]);
  });

  it("the same key recorded again replaces the record (a handler run again records once)", async () => {
    const { engine, hash } = await engineFor(
      workLibrary({
        "handlers/main/work.ts": [
          `export function Work(ctx: any) {`,
          `  ctx.onExit("tmp", "removeFolder", { path: "old" });`,
          `  ctx.onExit("tmp", "removeFolder", { path: "tmp" });`,
          `  ctx.onExit("tmp", "removeFolder", { path: "tmp" });`,
          `}`,
          ``,
        ].join("\n"),
      }),
    );
    const run = await engine.start({ process: hash, actor: user });
    await until(() => run.snapshot()[0].cleanups !== undefined);
    await new Promise((r) => setTimeout(r, 5));
    expect(run.snapshot()[0].cleanups).toEqual([
      { state: "Work", visit: 1, key: "tmp", kind: "removeFolder", params: { path: "tmp" } },
    ]);
  });

  it("an unknown kind or a failing cleanup is logged; the other cleanups still run", async () => {
    const { engine, hash } = await engineFor(
      workLibrary({
        "handlers/main/work.ts": [
          `export function Work(ctx: any) {`,
          `  ctx.onExit("a", "note", { text: "a" });`,
          `  ctx.onExit("b", "nothing", {});`,
          `  ctx.onExit("c", "boom", {});`,
          `}`,
          ``,
        ].join("\n"),
        "cleanups/kinds.ts": [
          `export function note(params: any, ctx: any) { ctx.log("cleanup " + params.text); }`,
          `export function boom() { throw new Error("boom"); }`,
          ``,
        ].join("\n"),
      }),
    );
    const logs: EngineEvents["log"][] = [];
    engine.bus.on("log", (e) => {
      logs.push(e);
    });
    const run = await engine.start({ process: hash, actor: user });
    await until(() => (run.snapshot()[0].cleanups?.length ?? 0) === 3);
    await run.control.force("done", { actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
    expect(logs.map((l) => [l.message, l.data?.error])).toEqual([
      ["a cleanup failed", expect.stringMatching(/c.*boom/)],
      ["a cleanup failed", expect.stringMatching(/b.*no cleanup kind "nothing"/)],
      ["cleanup a", undefined],
    ]);
  });

  it("a resumed run still runs the cleanups its visit recorded before", async () => {
    const setup = await engineFor(workLibrary({ "handlers/main/work.ts": TEMP_FOLDER }));
    const writes = written(setup.engine);
    const first = await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
    await until(() => writes.length === 3);
    const snapshot = first.snapshot();

    // The second engine's handler records nothing: the cleanup comes from the snapshot.
    const second = setup.make();
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    await resumed.control.force("done", { actor: user });
    await resumed.finished;
    expect(await setup.runStore.files.exists("/runs/r1/instances/root/data/tmp")).toBe(false);
  });
});

describe("handlers", () => {
  it("have no signal", async () => {
    const { engine, hash } = await engineFor(
      workLibrary({
        "handlers/main/work.ts": `export function Work(ctx: any) { ctx.log("signal " + ("signal" in ctx)); }\n`,
      }),
    );
    const logs: string[] = [];
    engine.bus.on("log", (e) => {
      logs.push(e.message);
    });
    await engine.start({ process: hash, actor: user });
    await until(() => logs.length === 1);
    expect(logs).toEqual(["signal false"]);
  });

  it("return no closures: a handler returning a function fails its visit", async () => {
    const { engine, hash, steps } = await engineFor(
      workLibrary({
        "handlers/main/work.ts": `export function Work(ctx: any) { return () => ctx.log("cleaned"); }\n`,
      }),
    );
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "failed", event: "failed" });
    expect(steps[0].facts).toMatchObject({
      check: "error",
      message: expect.stringMatching(/returned a function.*ctx\.onExit/),
    });
  });
});
