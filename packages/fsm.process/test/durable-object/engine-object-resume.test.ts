// An engine object loaded again resumes its running runs over its events, not in one
// (statewalker-fsm#522): each open is admitted by the object's pacer, so the most one event opens
// does not grow with the runs it holds, and a request for a run not yet resumed opens it at once.
import { DatabaseSync } from "node:sqlite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { type Actor, singleUserPolicy } from "../../src/core/index.ts";
import { buildLibrary, type ProcessBundle } from "../../src/definitions/index.ts";
import { EngineObject, type EngineObjectOptions } from "../../src/durable-object/index.ts";
import { nodeBundler } from "../../src/node/index.ts";
import { nodeObjectState, nodeWorkerLoader } from "./node-object.ts";

const me: Actor = { kind: "person", id: "me" };
const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
/** `Wait`: one state that waits for its variable `done`, which nothing sets. */
const waitLibrary = {
  "Wait/process.json": json({ name: "Wait", version: 1, description: "Waits." }),
  "Wait/process.fsm.json": json({
    key: "Wait",
    description: "Wait.",
    outcome: "Waited.",
    transitions: [
      ["", "*", "Work"],
      ["Work", "done", ""],
    ],
    states: [
      {
        key: "Work",
        description: "Wait for done.",
        outcome: "Done.",
        events: { done: "Done." },
      },
    ],
  }),
  "Wait/triggers/work.ts": [
    `import { observe } from "@statewalker/fsm.process/triggers";`,
    `export const Work = observe({ watch: ["var:done"] }, (d) =>`,
    `  d.get("var:done") === true ? "done" : undefined,`,
    `);`,
    ``,
  ].join("\n"),
};

const SMALL = { commits: 4, ms: 60_000 };
let bundles: ProcessBundle[];
const loader = nodeWorkerLoader();
beforeAll(async () => {
  const built = await buildLibrary(waitLibrary, { bundler: nodeBundler() });
  expect(built.issues).toEqual([]);
  bundles = built.bundles;
});
afterAll(() => loader.dispose());

const object = (
  db: DatabaseSync,
  slice: EngineObjectOptions["slice"],
  state = nodeObjectState(db),
) =>
  new EngineObject(state, {
    actor: me,
    policy: singleUserPolicy(me),
    loader,
    actorOf: () => me,
    bundles: async () => bundles,
    slice,
    quietFor: 5,
  });

/** A store holding `runs` running runs of `Wait`, `r0`… */
async function storeWith(runs: number): Promise<DatabaseSync> {
  const db = new DatabaseSync(":memory:");
  const first = object(db, { commits: 1_000_000, ms: 600_000 });
  await first.alarm();
  const api = first.api;
  if (!api) throw new Error("not ready");
  await Promise.all(
    Array.from({ length: runs }, (_, i) => api.start(me, { process: "Wait", runId: `r${i}` })),
  );
  await first.quiet();
  return db;
}

/**
 * The object loaded again over `db` under a small slice, driven by its alarms: per event, the runs
 * it opened and the SQL statements it ran.
 */
async function eventsOf(db: DatabaseSync, runs: number) {
  const state = nodeObjectState(db);
  const again = object(db, SMALL, state);
  const opens = vi.spyOn(again.history, "resume");
  const events: Array<{ opens: number; statements: number }> = [];
  let opened = 0;
  let statements = 0;
  for (let event = 0; opened < runs && event < runs * 2; event++) {
    await again.alarm();
    events.push({
      opens: opens.mock.calls.length - opened,
      statements: state.statements - statements,
    });
    opened = opens.mock.calls.length;
    statements = state.statements;
  }
  expect(opened).toBe(runs);
  const live = (await again.api?.runs(me, { status: "running" })) ?? [];
  expect(live.filter((r) => r.live).length).toBe(runs);
  return events;
}

const most = (events: Array<{ opens: number; statements: number }>, of: "opens" | "statements") =>
  Math.max(...events.map((e) => e[of]));

describe("an engine object loaded again", () => {
  it("opens its running runs over its events, as many per event at any run count", async () => {
    const few = await eventsOf(await storeWith(10), 10);
    const many = await eventsOf(await storeWith(40), 40);
    expect(most(many, "opens")).toBeLessThanOrEqual(SMALL.commits);
    expect(most(many, "opens")).toBeLessThanOrEqual(most(few, "opens"));
    // No event reads more than a slice of opens does, but for the first, which also lists the runs
    // (about 4 statements a run, an open's are about 128).
    const [first, ...rest] = many;
    const slice = most(few, "statements") * 1.2;
    expect(most(rest, "statements")).toBeLessThanOrEqual(slice);
    expect(first?.statements).toBeLessThanOrEqual(slice + 5 * 40);
  });

  it("opens a run asked for before its turn, once, and the others in their turn", async () => {
    const runs = 12;
    const again = object(await storeWith(runs), SMALL);
    const opens = vi.spyOn(again.history, "resume");
    await again.alarm();
    const api = again.api;
    if (!api) throw new Error("not ready");
    const opened = () => opens.mock.calls.map(([run]) => run);
    // The runs open in the index's order (r0, r1, r10, r11, r2, …): r9 is the last.
    expect(opened()).not.toContain("r9");
    // Asked for twice at once, and while the others wait for their turn: opened once, now.
    const [info] = await Promise.all([api.run(me, "r9"), api.as(me).stateData("r9")]);
    expect(info.live).toBe(true);
    expect(opened().filter((r) => r === "r9")).toHaveLength(1);
    expect(opened().length).toBeLessThan(runs);
    for (let event = 0; opened().length < runs && event < runs; event++) await again.alarm();
    expect(opened().sort()).toEqual(Array.from({ length: runs }, (_, i) => `r${i}`).sort());
    const live = await api.runs(me, { status: "running" });
    expect(live.filter((r) => r.live)).toHaveLength(runs);
  });
});
