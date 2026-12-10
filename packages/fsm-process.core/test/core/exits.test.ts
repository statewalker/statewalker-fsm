// Exits (statewalker-root#695): cleanups a visit records with `ctx.onExit(key, kind, params)` run
// when its state exits, newest first, after the state's declared exit handler (`exits/`). The
// built-in kinds remove a folder or a file of the instance's data; process code adds its own
// kinds (`cleanups/`). The records travel in the instance's snapshot: a resumed run still runs
// them. Handlers return nothing and have no signal.
import { describe, expect, it } from "vitest";
import { type EngineEvents, MAX_CLEANUP_ATTEMPTS } from "../../src/core/index.ts";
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

const g = globalThis as { __attempts?: number };

/** `Work` is left by `done` for `After`, which `end` ends; `code` is the process's code. */
function afterLibrary(code: Record<string, string>) {
  return library(
    [
      {
        key: "Work",
        events: { done: "Done." },
        outputs: { variables: [{ name: "w", required: false }] },
      },
      { key: "After", events: { end: "End." } },
    ],
    [
      ["", "*", "Work"],
      ["Work", "done", "After"],
      ["After", "end", ""],
    ],
    {
      "triggers/work.ts": `export const Work = { watch: [], observe: () => undefined };\nexport const After = { watch: [], observe: () => undefined };\n`,
      ...code,
    },
  );
}

/** Work records the cleanup `f` of the kind `flaky`, which fails its first `failures` runs. */
const FLAKY = (failures: number) => ({
  "handlers/main/work.ts": `export function Work(ctx: any) { ctx.onExit("f", "flaky", {}); }\n`,
  "cleanups/flaky.ts": [
    `export function flaky(_params: any, ctx: any) {`,
    `  const g = globalThis as any;`,
    `  g.__attempts += 1;`,
    `  if (g.__attempts <= ${failures}) throw new Error("flaky " + g.__attempts);`,
    `  ctx.log("cleaned");`,
    `}`,
    ``,
  ].join("\n"),
});
const FLAKY_RECORD = { state: "Work", visit: 1, key: "f", kind: "flaky", params: {} };

function logMessages(engine: {
  bus: { on: (e: "log", h: (e: EngineEvents["log"]) => void) => void };
}) {
  const out: string[] = [];
  engine.bus.on("log", (e) => {
    out.push(e.message);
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

  it("a failing cleanup stays pending and is retried: failing twice then succeeding, it ends done", async () => {
    g.__attempts = 0;
    const { engine, hash } = await engineFor(afterLibrary(FLAKY(2)));
    const logs = logMessages(engine);
    const run = await engine.start({ process: hash, actor: user });
    await until(() => run.snapshot()[0].cleanups?.length === 1);
    await run.control.force("done", { actor: user });
    // Tried at the exit, then once more after the step: still pending, its attempts counted.
    await until(() => g.__attempts === 2);
    await new Promise((r) => setTimeout(r, 5));
    expect(run.snapshot()[0].cleanups).toEqual([
      { ...FLAKY_RECORD, attempts: 2, error: "flaky 2" },
    ]);
    await run.control.force("end", { actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "end" });
    expect(g.__attempts).toBe(3);
    expect(logs).toContain("cleaned");
    expect(run.snapshot()[0].cleanups).toBeUndefined();
  });

  it("a cleanup that always fails ends visible as failed, with its error; the run still ends", async () => {
    g.__attempts = 0;
    const { engine, hash, steps } = await engineFor(afterLibrary(FLAKY(99)));
    const run = await engine.start({ process: hash, actor: user });
    await until(() => run.snapshot()[0].cleanups?.length === 1);
    await run.control.force("done", { actor: user });
    await until(() => steps.length === 1);
    await run.control.force("end", { actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "end" });
    expect(g.__attempts).toBe(MAX_CLEANUP_ATTEMPTS);
    expect(run.snapshot()[0]).toMatchObject({
      status: "completed",
      cleanups: [
        {
          ...FLAKY_RECORD,
          attempts: MAX_CLEANUP_ATTEMPTS,
          error: `flaky ${MAX_CLEANUP_ATTEMPTS}`,
          failed: true,
        },
      ],
    });
  });

  it("an unknown kind fails like a throwing cleanup; the other cleanups still run", async () => {
    const { engine, hash } = await engineFor(
      workLibrary({
        "handlers/main/work.ts": [
          `export function Work(ctx: any) {`,
          `  ctx.onExit("a", "note", { text: "a" });`,
          `  ctx.onExit("b", "nothing", {});`,
          `}`,
          ``,
        ].join("\n"),
        "cleanups/kinds.ts": `export function note(params: any, ctx: any) { ctx.log("cleanup " + params.text); }\n`,
      }),
    );
    const logs: EngineEvents["log"][] = [];
    engine.bus.on("log", (e) => {
      logs.push(e);
    });
    const run = await engine.start({ process: hash, actor: user });
    await until(() => (run.snapshot()[0].cleanups?.length ?? 0) === 2);
    await run.control.force("done", { actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
    expect(logs.map((l) => l.message)).toContain("cleanup a");
    expect(logs.filter((l) => l.message === "a cleanup failed")[0].data?.error).toMatch(
      /b.*no cleanup kind "nothing"/,
    );
    expect(run.snapshot()[0].cleanups).toEqual([
      {
        state: "Work",
        visit: 1,
        key: "b",
        kind: "nothing",
        params: {},
        attempts: MAX_CLEANUP_ATTEMPTS,
        error: 'no cleanup kind "nothing"',
        failed: true,
      },
    ]);
  });

  it("a pending retry goes on after a reload", async () => {
    g.__attempts = 0;
    const setup = await engineFor(afterLibrary(FLAKY(2)));
    const first = await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
    await until(() => first.snapshot()[0].cleanups?.length === 1);
    await first.control.force("done", { actor: user });
    await until(() => g.__attempts === 2);
    await new Promise((r) => setTimeout(r, 5));
    const snapshot = first.snapshot();

    const second = setup.make();
    const logs = logMessages(second.engine);
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    await until(() => logs.includes("cleaned"));
    expect(g.__attempts).toBe(3);
    await until(() => resumed.snapshot()[0].cleanups === undefined);
    await resumed.terminate({ actor: user });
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
  it("write nothing once their state exited: removeFolder is refused too", async () => {
    const { engine, hash, runStore } = await engineFor(
      workLibrary({
        "handlers/main/work.ts": [
          `export async function Work(ctx: any) {`,
          `  await ctx.files.write("tmp/a.txt", "a");`,
          `  await new Promise((r) => setTimeout(r, 30));`,
          `  await ctx.files.removeFolder("tmp").catch((e: any) => ctx.log(e.message));`,
          `}`,
          ``,
        ].join("\n"),
      }),
    );
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    await until(() => run.snapshot()[0].visits.Work === 1);
    await run.control.force("done", { actor: user });
    await run.finished;
    await new Promise((r) => setTimeout(r, 50));
    expect(await runStore.files.exists("/runs/r1/instances/root/data/tmp/a.txt")).toBe(true);
  });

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
