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
        `export function Collect(ctx: any) {`,
        `  ctx.show("intro", "## New expense");`,
        `  ctx.form("details");`,
        `}`,
        `export function Review(ctx: any) {`,
        `  ctx.action("cancel", { label: "Cancel" });`,
        `  ctx.form("ok");`,
        `}`,
        ``,
      ].join("\n"),
      "triggers/expense.ts": [
        `export const Collect = {`,
        `  watch: ["form:details"],`,
        `  observe: (d: any) => {`,
        `    const r: any = d.get("form:details");`,
        `    if (r?.status !== "answered") return undefined;`,
        `    return { event: "collected", assign: { title: r.answer.value.title } };`,
        `  },`,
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

/**
 * The root's state data as the engine published it, after each entry the history writes (it
 * listens first). Process code writes a form at once and the engine publishes it after, so the
 * live snapshot may be ahead of the published records; the history holds what was published.
 */
function observe(engine: Engine, run: string) {
  const observed: StateDataRecord[][] = [];
  const records = new Map<string, StateDataRecord>();
  const id = (state: string, visit: number, key: string) => JSON.stringify([state, visit, key]);
  const take = () => {
    observed.push(structuredClone([...records.values()]));
  };
  engine.bus.on("instance.started", take);
  engine.bus.on("step", take);
  engine.bus.on("state.data", (e) => {
    if (e.run !== run || e.instance !== "root") return;
    records.set(id(e.record.state, e.record.visit, e.record.key), e.record);
    take();
  });
  engine.bus.on("state.data.removed", (e) => {
    if (e.run === run && e.instance === "root") records.delete(id(e.state, e.visit, e.key));
  });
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

/**
 * The state data the engine published (`state/key`, once each), so a test writes only once the
 * records it answers are in the history: a form is written at once and published after.
 */
function published(engine: Engine) {
  const keys = new Set<string>();
  engine.bus.on("state.data", (e) => {
    keys.add(`${e.record.state}/${e.record.key}`);
  });
  return (...wanted: string[]) => wanted.every((k) => keys.has(k));
}

describe("state data in the history", () => {
  it("records shows, requests, answers and action runs with their actor", async () => {
    const { engine, hash, history, clock } = await setup();
    const seen = published(engine);
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    const data = engine.data("r1");
    if (!data) throw new Error("no run data");
    await until(() => seen("Collect/intro", "Collect/details"));
    await data.answer(
      at("Collect", "details"),
      { action: "accept", value: { title: "Taxi" } },
      bob,
    );
    await until(() => seen("Review/actions", "Review/ok"));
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
    const seen = published(engine);
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    const data = engine.data("r1");
    if (!data) throw new Error("no run data");
    await until(() => seen("Collect/intro", "Collect/details"));
    await data.answer(
      at("Collect", "details"),
      { action: "accept", value: { title: "Taxi" } },
      bob,
    );
    await until(() => seen("Review/actions", "Review/ok"));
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

  it("records a draft with its actor; a restored run has it on the record, and none once answered", async () => {
    const first = await setup();
    await first.engine.start({ process: first.hash, actor: user, runId: "r1" });
    const data = first.engine.data("r1");
    if (!data) throw new Error("no run data");
    await until(() => data.list().length === 2);
    const draft = { value: { title: "Tax" } };
    expect(await data.draft(at("Collect", "details"), draft, bob)).toEqual({ accepted: true });
    const [entry, ...more] = (await allEntries(first.history, "r1")).filter(
      (e) => e.type === "draft",
    );
    expect(more).toEqual([]);
    const { stamp, ...rest } = entry;
    expect(rest).toEqual({
      type: "draft",
      instance: "root",
      state: "Collect",
      visit: 1,
      id: "details",
      draft,
      actor: bob,
      at: first.clock.now(),
    });
    const details = (stateData: StateDataRecord[] = []) =>
      stateData.find((r) => r.state === "Collect" && r.key === "details");
    const atDraft = await first.history.restore("r1", stamp);
    expect(details(atDraft.instances[0].stateData)).toMatchObject({ draft });

    // A run resumed from its history has the draft on the open form's record.
    const second = first.make();
    const resumed = await first.latest().resume("r1");
    const again = second.engine.data("r1");
    if (!again) throw new Error("no run data");
    expect(again.list().find((i) => i.record.key === "details")?.record).toMatchObject({
      type: "request",
      draft,
      request: { status: "open" },
    });
    await again.answer(
      at("Collect", "details"),
      { action: "accept", value: { title: "Taxi" } },
      bob,
    );
    await until(() => again.list().some((i) => i.record.state === "Review"));
    const answered = (await allEntries(first.latest(), "r1")).find((e) => e.type === "answer");
    if (!answered) throw new Error("no answer entry");
    const atAnswer = await first.latest().restore("r1", answered.stamp);
    const record = details(atAnswer.instances[0].stateData);
    expect(record).toMatchObject({ request: { status: "answered" } });
    expect(record && "draft" in record).toBe(false);
    await again.run(at("Review", "actions"), "cancel", {}, bob);
    expect(await resumed.finished).toEqual({ status: "completed", event: "cancel" });
  });
});
