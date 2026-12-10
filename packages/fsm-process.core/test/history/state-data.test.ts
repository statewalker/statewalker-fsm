// State data in the run history: views shown, requests opened, answers and action runs are
// entries with their actor; restore folds them, so a run restored at any stamp holds the state
// data it held then; a resumed run gets its open requests back.
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import type { AccessPolicy, Actor, Engine, StateDataRecord } from "../../src/core/index.ts";
import { createHistory, type History, type HistoryEntry } from "../../src/history/index.ts";
import { engineFor, library, until, user } from "../helpers.ts";

const bob: Actor = { kind: "person", id: "bob" };
const everyone: AccessPolicy = { can: () => true, hasRole: () => false };

function expenseLibrary() {
  return library(
    [
      {
        key: "Collect",
        events: { collected: "Described." },
        // Not checked (required: false): no outputs baseline enters the history.
        outputs: { variables: [{ name: "title", required: false }] },
        asks: {
          details: {
            kind: "questions",
            message: "Describe it",
            schema: {
              type: "object",
              properties: { title: { type: "string" } },
              required: ["title"],
            },
          },
        },
      },
      {
        key: "Review",
        events: { approve: "Approved.", reject: "Rejected.", cancel: "Cancelled." },
        outputs: { variables: [{ name: "decision", required: false }] },
        asks: { ok: { kind: "approval", message: "Approve?" } },
      },
    ],
    [
      ["", "*", "Collect"],
      ["Collect", "collected", "Review"],
      ["Review", "approve", ""],
      ["Review", "reject", ""],
      ["Review", "cancel", ""],
    ],
    {
      "handlers/main/expense.ts": [
        `export async function Collect(ctx: any) {`,
        `  ctx.show("intro", "## New expense");`,
        `  ctx.variables.title = (await ctx.ask("details")).value.title;`,
        `}`,
        `export async function Review(ctx: any) {`,
        `  ctx.action("cancel", { label: "Cancel" }).catch(() => {});`,
        `  ctx.ask("ok").catch(() => {});`,
        `}`,
        ``,
      ].join("\n"),
      "triggers/expense.ts": [
        `export const Collect = {`,
        `  watch: ["form:details"],`,
        `  observe: (d: any) => (d.get("form:details")?.status === "answered" ? "collected" : undefined),`,
        `};`,
        `export const Review = {`,
        `  watch: ["form:actions", "form:ok"],`,
        `  observe: (d: any) => {`,
        `    if (d.get("form:actions")?.actions?.cancel?.run) return { event: "cancel", assign: { decision: "cancel" } };`,
        `    const r: any = d.get("form:ok");`,
        `    if (r?.status !== "answered") return undefined;`,
        `    return { event: r.answer.value.decision, assign: { decision: r.answer.value.decision } };`,
        `  },`,
        `};`,
        ``,
      ].join("\n"),
    },
  );
}

async function setup() {
  let history: History | undefined;
  const env = await engineFor(expenseLibrary(), {
    policy: everyone,
    extensions: (store) => {
      history = createHistory(store, { vcs: webrunVcs() });
      return [history.extension];
    },
  });
  return { ...env, history: history as History, latest: () => history as History };
}

/** The live root's state data after each entry the history writes (it listens first). */
function observe(engine: Engine, run: string) {
  const observed: StateDataRecord[][] = [];
  const take = () => {
    observed.push(engine.snapshot(run)?.[0]?.stateData ?? []);
  };
  engine.bus.on("instance.started", take);
  engine.bus.on("step", take);
  engine.bus.on("state.data", take);
  engine.bus.on("instance.ended", () => {
    observed.push([]);
  });
  return observed;
}

async function allEntries(history: History, run: string) {
  const entries: HistoryEntry[] = [];
  for await (const entry of history.entries(run, "root")) entries.push(entry);
  return entries;
}

const at = (state: string, key: string) => ({ instance: "root", state, key });

describe("state data in the history", () => {
  it("records shows, requests, answers and action runs with their actor", async () => {
    const { engine, hash, history, clock } = await setup();
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    const data = engine.data("r1");
    if (!data) throw new Error("no run data");
    await until(() => data.list().length === 2);
    await data.answer(
      at("Collect", "details"),
      { action: "accept", value: { title: "Taxi" } },
      bob,
    );
    await until(() => data.list().length === 2 && data.list()[0].record.state === "Review");
    await data.run(at("Review", "actions"), "cancel", { why: "dup" }, bob);
    expect(await run.finished).toEqual({ status: "completed", event: "cancel" });
    const entries = (await allEntries(history, "r1")).filter(
      (e) => !["start", "step", "end"].includes(e.type),
    );
    expect(entries.map(({ stamp: _s, ...e }) => e)).toEqual([
      {
        type: "show",
        instance: "root",
        state: "Collect",
        visit: 1,
        key: "intro",
        blocks: [{ kind: "markdown", text: "## New expense" }],
      },
      {
        type: "request",
        instance: "root",
        state: "Collect",
        visit: 1,
        request: expect.objectContaining({ id: "details", status: "open" }),
      },
      {
        type: "answer",
        instance: "root",
        state: "Collect",
        visit: 1,
        id: "details",
        answer: { action: "accept", value: { title: "Taxi" } },
        actor: bob,
        at: clock.now(),
      },
      {
        type: "show",
        instance: "root",
        state: "Review",
        visit: 1,
        key: "actions",
        blocks: [],
        actions: { cancel: { label: "Cancel" } },
      },
      {
        type: "request",
        instance: "root",
        state: "Review",
        visit: 1,
        request: expect.objectContaining({ id: "ok", status: "open" }),
      },
      {
        type: "action",
        instance: "root",
        state: "Review",
        visit: 1,
        key: "actions",
        name: "cancel",
        input: { why: "dup" },
        actor: bob,
        at: clock.now(),
      },
    ]);
  });

  it("restores the state data as it was at every stamp", async () => {
    const { engine, hash, history } = await setup();
    const observed = observe(engine, "r1");
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    const data = engine.data("r1");
    if (!data) throw new Error("no run data");
    await until(() => data.list().length === 2);
    await data.answer(
      at("Collect", "details"),
      { action: "accept", value: { title: "Taxi" } },
      bob,
    );
    await until(() => data.list().length === 2 && data.list()[0].record.state === "Review");
    await data.answer(
      at("Review", "ok"),
      { action: "accept", value: { decision: "approve" } },
      bob,
    );
    await run.finished;
    const entries = await allEntries(history, "r1");
    expect(entries.length).toBe(observed.length);
    for (const [i, entry] of entries.entries()) {
      const state = await history.restore("r1", entry.stamp);
      const restored = state.instances.find((s) => s.instance === "root")?.stateData ?? [];
      expect(restored, `at ${entry.type} ${i}`).toEqual(observed[i]);
    }
  });

  it("a run stopped with an open request resumes with it, and its answer moves it on", async () => {
    const first = await setup();
    await first.engine.start({ process: first.hash, actor: user, runId: "r1" });
    const data = first.engine.data("r1");
    if (!data) throw new Error("no run data");
    await until(() => data.list().length === 2);
    await data.answer(
      at("Collect", "details"),
      { action: "accept", value: { title: "Taxi" } },
      bob,
    );
    await until(() => data.list().length === 2 && data.list()[0].record.state === "Review");

    const second = first.make();
    const resumed = await first.latest().resume("r1");
    const again = second.engine.data("r1");
    if (!again) throw new Error("no run data");
    expect(again.list().map((i) => [i.record.state, i.record.key])).toEqual([
      ["Review", "actions"],
      ["Review", "ok"],
    ]);
    await again.answer(
      at("Review", "ok"),
      { action: "accept", value: { decision: "reject" } },
      bob,
    );
    expect(await resumed.finished).toEqual({ status: "completed", event: "reject" });
  });
});
