// The deadline of exit handlers and cleanup attempts (statewalker-fsm#150): a hung one does not
// block an exit, and above all not a terminate (the grace period's too), which always ends. An
// attempt that misses it is a failed one: up to MAX_CLEANUP_ATTEMPTS, then the record is `failed`.
import { describe, expect, it } from "vitest";
import { DeadlineError, withDeadline } from "../../src/core/deadline.ts";
import {
  DEFAULT_EXIT_TIMEOUT,
  type EngineEvents,
  type InstanceSnapshot,
  MAX_CLEANUP_ATTEMPTS,
} from "../../src/core/index.ts";
import { manifestProblems } from "../../src/definitions/manifest.ts";
import { engineFor, library, user } from "../helpers.ts";

const MIN = 60_000;
const json = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;
// A pending timer far past any deadline: the call hangs.
const HANG = `await new Promise((r) => setTimeout(r, 120_000));`;

/** Waits, in real time, until `condition` holds (the deadlines are real time). */
async function waitFor(condition: () => boolean, ms = 5_000) {
  const end = Date.now() + ms;
  while (!condition() && Date.now() < end) await new Promise((r) => setTimeout(r, 2));
  if (!condition()) throw new Error("timed out");
}

/**
 * `Work` records the cleanup `stuck` (it hangs) and has an exit handler that hangs; `cancel`
 * takes it to `Undo`, which never ends and whose exit handler hangs too. `limits` go to the
 * manifest.
 */
function hungLibrary(limits: Record<string, unknown> = { exitTimeout: 30 }) {
  const files = library(
    [
      {
        key: "Work",
        events: { done: "Done.", cancel: "Cancelled." },
        outputs: { variables: [{ name: "w", required: false }] },
      },
      { key: "Undo", events: { undone: "Undone." } },
    ],
    [
      ["", "*", "Work"],
      ["Work", "done", ""],
      ["Work", "cancel", "Undo"],
      ["Undo", "undone", ""],
    ],
    {
      "handlers/main/work.ts": `export function Work(ctx: any) { ctx.onExit("s", "stuck", {}); }\n`,
      "cleanups/stuck.ts": `export async function stuck(params: any, ctx: any) {\n  ${HANG}\n  await ctx.files.write("late.txt", "late");\n}\n`,
      "exits/work.ts": `export async function Work(ctx: any) {\n  ${HANG}\n  await ctx.files.write("late-exit.txt", "late");\n}\nexport async function Undo() {\n  ${HANG}\n}\n`,
      "triggers/work.ts": `export const Work = { watch: [], observe: () => undefined };\nexport const Undo = { watch: [], observe: () => undefined };\n`,
    },
  );
  files["P/process.json"] = json({ name: "P", version: 1, description: "Hangs.", limits });
  return files;
}

const failedStuck = (error: RegExp) => ({
  state: "Work",
  visit: 1,
  key: "s",
  kind: "stuck",
  params: {},
  attempts: MAX_CLEANUP_ATTEMPTS,
  error: expect.stringMatching(error),
  failed: true,
});

describe("withDeadline", () => {
  it("settles as the call does within the deadline", async () => {
    await expect(withDeadline(() => 1, 50, "x")).resolves.toBe(1);
    await expect(withDeadline(() => Promise.reject(new Error("boom")), 50, "x")).rejects.toThrow(
      "boom",
    );
  });

  it("rejects with a DeadlineError when the call hangs; no deadline when it is not finite", async () => {
    const hang = () => new Promise<never>(() => {});
    const error = await withDeadline(hang, 5, "the cleanup s").catch((e) => e);
    expect(error).toBeInstanceOf(DeadlineError);
    expect(error.message).toBe("the cleanup s missed its deadline of 5 ms");
    const slow = () => new Promise((r) => setTimeout(() => r("late"), 20));
    await expect(withDeadline(slow, Number.POSITIVE_INFINITY, "x")).resolves.toBe("late");
  });
});

describe("the exit deadline", () => {
  it("is 60 s by default; a manifest may set it, a number of milliseconds or a duration", () => {
    expect(DEFAULT_EXIT_TIMEOUT).toBe(60_000);
    const manifest = { name: "P", version: 1, description: "P." };
    expect(manifestProblems({ ...manifest, limits: { exitTimeout: 500 } }, "P")).toEqual([]);
    expect(manifestProblems({ ...manifest, limits: { exitTimeout: "500ms" } }, "P")).toEqual([]);
    expect(manifestProblems({ ...manifest, limits: { exitTimeout: 0 } }, "P")).toEqual([
      expect.stringMatching(
        /^limit exitTimeout must be a whole number of milliseconds or a duration/,
      ),
    ]);
  });

  it("a terminate with a hung exit handler and a hung cleanup ends; the cleanup is failed", async () => {
    const { engine, hash, runStore } = await engineFor(hungLibrary());
    const logs: EngineEvents["log"][] = [];
    engine.bus.on("log", (e) => {
      logs.push(e);
    });
    const run = await engine.start({ process: hash, actor: user });
    await waitFor(() => run.snapshot()[0].cleanups?.length === 1);
    expect(await run.terminate({ actor: user })).toEqual({
      status: "terminated",
      event: "terminate",
    });
    expect(run.snapshot()[0].cleanups).toEqual([
      failedStuck(/^the cleanup s missed its deadline of 30 ms$/),
    ]);
    expect(logs.map((l) => l.message)).toContain("an exit handler missed its deadline");
    // The late calls go on in the background, ignored: their writes reject.
    const late: string[] = [];
    for await (const f of runStore.files.list("/", { recursive: true })) {
      if (/late/.test(f.path)) late.push(f.path);
    }
    expect(late).toEqual([]);
  });

  it("the grace period's terminate ends, though the compensation state's exit hangs", async () => {
    const { engine, hash, clock } = await engineFor(hungLibrary());
    const run = await engine.start({ process: hash, actor: user });
    await waitFor(() => run.snapshot()[0].cleanups?.length === 1);
    void run.cancel({ actor: user, grace: 5 * MIN });
    // The cancel's own exit of Work hangs too: bounded by the deadline.
    await waitFor(() => run.activePath().includes("Undo"));
    await waitFor(() => clock.alarm === clock.now() + 5 * MIN);
    clock.advance(5 * MIN);
    const end = await Promise.race([
      run.finished,
      new Promise((r) => setTimeout(() => r("hung"), 3_000)),
    ]);
    expect(end).toEqual({ status: "terminated", event: "terminate" });
  });

  it("a terminate stopped in the middle goes on after a reload: the attempts count across it", async () => {
    const setup = await engineFor(hungLibrary({ exitTimeout: 40 }));
    const first = await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
    await waitFor(() => first.snapshot()[0].cleanups?.length === 1);
    void first.terminate({ actor: user });
    // Stopped once the first attempt missed its deadline.
    await waitFor(() => (first.snapshot()[0].cleanups?.[0].attempts ?? 0) >= 1);
    const snapshot: InstanceSnapshot[] = first.snapshot();
    expect(snapshot[0].transition).toMatchObject({ event: "terminate", end: "terminated" });
    const attemptsBefore = snapshot[0].cleanups?.[0].attempts ?? 0;
    expect(attemptsBefore).toBeLessThan(MAX_CLEANUP_ATTEMPTS);

    const second = setup.make();
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    expect(await resumed.finished).toEqual({ status: "terminated", event: "terminate" });
    expect(resumed.snapshot()[0].cleanups).toEqual([failedStuck(/missed its deadline of 40 ms$/)]);
  });

  it("the host's limit is a ceiling: a manifest may only lower it", async () => {
    const lowered = await engineFor(hungLibrary({ exitTimeout: 60 * MIN }), {
      limits: { exitTimeout: 20 },
    });
    const run = await lowered.engine.start({ process: lowered.hash, actor: user });
    await waitFor(() => run.snapshot()[0].cleanups?.length === 1);
    await run.terminate({ actor: user });
    expect(run.snapshot()[0].cleanups).toEqual([failedStuck(/deadline of 20 ms$/)]);
  });
});

/** `Fan` spawns one `Child`, whose `Wait` records the hung cleanup `s` (Child's deadline: 40 ms). */
function fanLibrary() {
  return {
    "Fan/process.json": json({ name: "Fan", version: 1, description: "Fan out." }),
    "Fan/process.fsm.json": json({
      key: "Fan",
      description: "Fan out.",
      outcome: "Done.",
      transitions: [
        ["", "*", "Spread"],
        ["Spread", "done", ""],
      ],
      states: [
        {
          key: "Spread",
          description: "Spawn.",
          outcome: "Spawned.",
          spawns: ["Child"],
          outputs: { variables: [{ name: "w", required: false }] },
          events: { done: "Done." },
        },
      ],
    }),
    "Fan/handlers/main/spread.ts": `export async function Spread(ctx: any) {\n  ctx.spawn("a", { process: "Child", item: "a" });\n}\n`,
    "Fan/triggers/spread.ts": `export const Spread = { watch: [], observe: () => undefined };\n`,
    "Child/process.json": json({
      name: "Child",
      version: 1,
      description: "Wait.",
      limits: { exitTimeout: 40 },
    }),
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
    "Child/handlers/main/wait.ts": `export function Wait(ctx: any) { ctx.onExit("s", "stuck", {}); }\n`,
    "Child/cleanups/stuck.ts": `export async function stuck() {\n  ${HANG}\n}\n`,
    "Child/triggers/wait.ts": `export const Wait = { watch: [], observe: () => undefined };\n`,
  };
}

describe("merge-gate pass 1 of #155: reloaded while an ended instance's cleanups are retried", () => {
  it("a completion reloaded between its cleanup's attempts ends completed; the cleanup is failed", async () => {
    // The deadline as a duration (statewalker-fsm#190): the same 40 ms.
    const setup = await engineFor(hungLibrary({ exitTimeout: "40ms" }));
    const first = await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
    await waitFor(() => first.snapshot()[0].cleanups?.length === 1);
    void first.control.force("done", { actor: user });
    // The step is recorded (the path is empty); the instance's end retries the cleanup.
    await waitFor(() => (first.snapshot()[0].cleanups?.[0].attempts ?? 0) >= 2);
    const snapshot: InstanceSnapshot[] = first.snapshot();
    expect(snapshot[0]).toMatchObject({ status: "running", machine: { path: [] } });
    expect(snapshot[0].transition).toBeUndefined();

    const second = setup.make();
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    expect(await resumed.finished).toEqual({ status: "completed", event: "done" });
    expect(resumed.snapshot()[0].cleanups).toEqual([failedStuck(/deadline of 40 ms$/)]);
  });

  it("a child reloaded between the cleanup attempts of its terminate ends terminated; the cleanup stays visible", async () => {
    const setup = await engineFor(fanLibrary());
    const fan = [...setup.bundles.values()].find((b) => b.manifest.name === "Fan");
    const first = await setup.engine.start({
      process: fan?.manifest.hash as string,
      actor: user,
      runId: "r1",
    });
    const child = () => first.snapshot().find((s) => s.instance === "root.1");
    await waitFor(() => child()?.cleanups?.length === 1);
    void first.terminate({ actor: user });
    await waitFor(() => (child()?.cleanups?.[0].attempts ?? 0) >= 2);
    const snapshot: InstanceSnapshot[] = first.snapshot();
    expect(snapshot.find((s) => s.instance === "root.1")).toMatchObject({
      status: "running",
      machine: { path: [] },
    });

    const second = setup.make();
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    expect(await resumed.finished).toEqual({ status: "terminated", event: "terminate" });
    const after = resumed.snapshot().find((s) => s.instance === "root.1");
    expect(after?.status).toBe("terminated");
    expect(after?.cleanups).toEqual([{ ...failedStuck(/deadline of 40 ms$/), state: "Wait" }]);
  });
});
