// State data: what an active state shows (ctx.show), opens (ctx.form) and offers (ctx.action),
// kept per visit in the snapshot, removed on exit; answers and action runs are data writes checked
// by the engine, which triggers observe (statewalker-root#694). No handler waits for a person.
import { describe, expect, it } from "vitest";
import type { AccessPolicy, Actor, EngineEvents } from "../../src/core/index.ts";
import { engineFor, library, until, user } from "../helpers.ts";

const bob: Actor = { kind: "person", id: "bob" };
const helper: Actor = { kind: "agent", id: "helper" };

/** Collect asks for details, then Review asks for an approval; approve ends the run. */
function expenseLibrary(review: Record<string, unknown> = {}) {
  return library(
    [
      {
        key: "Collect",
        events: { collected: "The expense is described." },
        outputs: { variables: [{ name: "expense" }] },
        asks: {
          details: {
            kind: "questions",
            message: "Describe the expense",
            schema: {
              type: "object",
              properties: {
                title: { type: "string", minLength: 1 },
                amount: { type: "number", minimum: 0 },
              },
              required: ["title", "amount"],
            },
            default: { title: "Lunch" },
          },
        },
      },
      {
        key: "Review",
        events: { approve: "Approved.", reject: "Rejected.", declined: "Turned down." },
        outputs: { variables: [{ name: "decision" }] },
        asks: { ok: { kind: "approval", message: "Approve it?", ...review } },
      },
    ],
    [
      ["", "*", "Collect"],
      ["Collect", "collected", "Review"],
      ["Review", "approve", ""],
      ["Review", "reject", ""],
      ["Review", "declined", ""],
    ],
    {
      "handlers/main/expense.ts": [
        `export function Collect(ctx: any) {`,
        `  ctx.show("intro", "## New expense");`,
        `  ctx.form("details");`,
        `}`,
        `export function Review(ctx: any) {`,
        `  ctx.form("ok", { message: "Approve " + ctx.variables.expense.title + "?" });`,
        `}`,
        ``,
      ].join("\n"),
      "triggers/expense.ts": [
        `export const Collect = { watch: ["form:details"], observe: (d: any) => {`,
        `  const f = d.get("form:details");`,
        `  return f?.status === "answered" ? { event: "collected", assign: { expense: f.answer.value } } : undefined;`,
        `} };`,
        `export const Review = { watch: ["form:ok"], observe: (d: any) => {`,
        `  const f = d.get("form:ok");`,
        `  if (!f || f.status === "open") return undefined;`,
        `  const decision = f.status === "declined" ? "declined" : f.answer.value.decision;`,
        `  return { event: decision, assign: { decision, by: f.answeredBy.id } };`,
        `} };`,
        ``,
      ].join("\n"),
    },
  );
}

const at = (state: string, key: string) => ({ instance: "root", state, key });

/** Everyone may do everything; nobody has a role. */
const everyone: AccessPolicy = { can: () => true, hasRole: () => false };

describe("state data", () => {
  it("a state shows data and asks; both live in the snapshot while it is active", async () => {
    const { engine, hash } = await engineFor(expenseLibrary(), { policy: everyone });
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    const data = engine.data("r1");
    if (!data) throw new Error("no run data");
    await until(() => data.list().length === 2);
    expect(run.snapshot()[0].stateData).toEqual([
      {
        type: "view",
        state: "Collect",
        visit: 1,
        key: "intro",
        blocks: [{ kind: "markdown", text: "## New expense" }],
      },
      {
        type: "request",
        state: "Collect",
        visit: 1,
        key: "details",
        request: {
          id: "details",
          kind: "questions",
          message: "Describe the expense",
          schema: expect.objectContaining({ type: "object" }),
          default: { title: "Lunch" },
          status: "open",
        },
      },
    ]);
    expect(data.list().map((i) => i.instance)).toEqual(["root", "root"]);
  });

  it("an answer moves the run on; the state's data is removed on exit", async () => {
    const { engine, hash } = await engineFor(expenseLibrary(), { policy: everyone });
    const events: string[] = [];
    engine.bus.on("state.data", (e) => {
      events.push(`${e.change} ${e.record.state}/${e.record.key}`);
    });
    engine.bus.on("state.data.removed", (e) => {
      events.push(`removed ${e.state}/${e.key}`);
    });
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    const data = engine.data("r1");
    if (!data) throw new Error("no run data");
    await until(() => data.list().length === 2);
    expect(
      await data.answer(
        at("Collect", "details"),
        {
          action: "accept",
          value: { title: "Lunch", amount: 12 },
        },
        bob,
      ),
    ).toEqual({ accepted: true });
    await until(() => data.list().some((i) => i.record.state === "Review"));
    const [review] = data.list();
    expect(review.record).toMatchObject({
      type: "request",
      request: { message: "Approve Lunch?", kind: "approval", status: "open" },
    });
    await data.answer(
      at("Review", "ok"),
      { action: "accept", value: { decision: "approve" } },
      user,
    );
    expect(await run.finished).toEqual({ status: "completed", event: "approve" });
    expect(run.snapshot()[0].variables).toMatchObject({
      expense: { title: "Lunch", amount: 12 },
      by: "me",
    });
    expect(events).toEqual([
      "shown Collect/intro",
      "opened Collect/details",
      "answered Collect/details",
      "removed Collect/intro",
      "removed Collect/details",
      "opened Review/ok",
      "answered Review/ok",
      "removed Review/ok",
    ]);
  });

  it("records who answered and when, and the answer write itself", async () => {
    const { engine, hash, clock } = await engineFor(expenseLibrary(), { policy: everyone });
    const answered: EngineEvents["state.data"][] = [];
    engine.bus.on("state.data", (e) => {
      if (e.change === "answered") answered.push(e);
    });
    await engine.start({ process: hash, actor: user, runId: "r1" });
    const data = engine.data("r1");
    if (!data) throw new Error("no run data");
    await until(() => data.list().length === 2);
    await data.answer(
      at("Collect", "details"),
      {
        action: "accept",
        value: { title: "Taxi", amount: 3 },
      },
      bob,
    );
    expect(answered).toEqual([
      {
        run: "r1",
        instance: "root",
        change: "answered",
        actor: bob,
        record: expect.objectContaining({
          request: expect.objectContaining({
            status: "answered",
            answer: { action: "accept", value: { title: "Taxi", amount: 3 } },
            answeredBy: bob,
            answeredAt: clock.now(),
          }),
        }),
      },
    ]);
  });

  it("the first answer wins; later ones are refused stale, and nothing else changes", async () => {
    const { engine, hash } = await engineFor(expenseLibrary(), { policy: everyone });
    await engine.start({ process: hash, actor: user, runId: "r1" });
    const data = engine.data("r1");
    if (!data) throw new Error("no run data");
    await until(() => data.list().length === 2);
    const value = { title: "A", amount: 1 };
    const [first, second] = await Promise.all([
      data.answer(at("Collect", "details"), { action: "accept", value }, bob),
      data.answer(
        at("Collect", "details"),
        { action: "accept", value: { ...value, title: "B" } },
        user,
      ),
    ]);
    expect(first).toEqual({ accepted: true });
    expect(second).toMatchObject({ accepted: false, refusal: "stale" });
  });

  it("refuses an answer that does not fit the schema, and one to no open request", async () => {
    const { engine, hash } = await engineFor(expenseLibrary(), { policy: everyone });
    await engine.start({ process: hash, actor: user, runId: "r1" });
    const data = engine.data("r1");
    if (!data) throw new Error("no run data");
    await until(() => data.list().length === 2);
    const details = at("Collect", "details");
    expect(
      await data.answer(details, { action: "accept", value: { title: "A" } }, bob),
    ).toMatchObject({
      accepted: false,
      refusal: "invalid",
      detail: expect.stringMatching(/amount/),
    });
    expect(
      await data.answer(details, { action: "accept", value: { title: "", amount: 1 } }, bob),
    ).toMatchObject({ refusal: "invalid" });
    expect(await data.answer(details, { action: "maybe" } as never, bob)).toMatchObject({
      refusal: "invalid",
    });
    expect(await data.answer(details, { action: "decline" } as never, bob)).toMatchObject({
      refusal: "invalid",
    });
    expect(
      await data.answer(at("Review", "ok"), { action: "accept", value: {} }, bob),
    ).toMatchObject({ refusal: "gone" });
    expect(
      await data.answer(at("Collect", "intro"), { action: "accept", value: {} }, bob),
    ).toMatchObject({
      refusal: "gone",
    });
  });

  it("a decline ends the request with its reason", async () => {
    const { engine, hash } = await engineFor(expenseLibrary(), { policy: everyone });
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    const data = engine.data("r1");
    if (!data) throw new Error("no run data");
    await until(() => data.list().length === 2);
    await data.answer(
      at("Collect", "details"),
      { action: "accept", value: { title: "A", amount: 1 } },
      bob,
    );
    await until(() => data.list().some((i) => i.record.state === "Review"));
    expect(
      await data.answer(at("Review", "ok"), { action: "decline", reason: "not mine" }, bob),
    ).toEqual({ accepted: true });
    expect(await run.finished).toEqual({ status: "completed", event: "declined" });
  });

  describe("who may answer", () => {
    const policy = (answer: (actor: Actor) => boolean, roles: string[] = []): AccessPolicy => ({
      can: (actor, act) => act !== "run.answer" || answer(actor),
      hasRole: (actor, role) => actor.id === "bob" && roles.includes(role),
    });

    async function reviewOpen(review: Record<string, unknown>, access: AccessPolicy) {
      const { engine, hash } = await engineFor(expenseLibrary(review), { policy: access });
      await engine.start({ process: hash, actor: user, runId: "r1" });
      const data = engine.data("r1");
      if (!data) throw new Error("no run data");
      await until(() => data.list().length === 2);
      await data.answer(
        at("Collect", "details"),
        { action: "accept", value: { title: "A", amount: 1 } },
        user,
      );
      await until(() => data.list().some((i) => i.record.state === "Review"));
      return data;
    }
    const approve = { action: "accept" as const, value: { decision: "approve" } };

    it("needs run.answer", async () => {
      const data = await reviewOpen(
        {},
        policy((a) => a.id !== "bob"),
      );
      expect(await data.answer(at("Review", "ok"), approve, bob)).toMatchObject({
        accepted: false,
        refusal: "not-writable",
      });
    });

    it("needs an answerer kind the request is addressed to", async () => {
      const data = await reviewOpen(
        { addressee: { kinds: ["person"] } },
        policy(() => true),
      );
      expect(await data.answer(at("Review", "ok"), approve, helper)).toMatchObject({
        refusal: "not-writable",
      });
      expect(await data.answer(at("Review", "ok"), approve, bob)).toEqual({ accepted: true });
    });

    it("needs one of the roles the request names", async () => {
      const data = await reviewOpen(
        { addressee: { roles: ["manager"] } },
        policy(() => true, ["manager"]),
      );
      expect(await data.answer(at("Review", "ok"), approve, user)).toMatchObject({
        refusal: "not-writable",
      });
      expect(await data.mayAnswer(at("Review", "ok"), user)).toBe(false);
      expect(await data.mayAnswer(at("Review", "ok"), bob)).toBe(true);
      expect(await data.answer(at("Review", "ok"), approve, bob)).toEqual({ accepted: true });
    });
  });

  it("an undeclared form fails the visit", async () => {
    const files = library(
      [
        {
          key: "A",
          events: { done: "Done." },
          outputs: { variables: [{ name: "asked", required: false }] },
        },
      ],
      [
        ["", "*", "A"],
        ["A", "done", ""],
      ],
      {
        "handlers/main/a.ts": `export function A(ctx: any) {\n  ctx.form("nope");\n}\n`,
        "triggers/a.ts": `export const A = { watch: [], observe: () => "done" };\n`,
      },
    );
    const { engine, hash, steps } = await engineFor(files, { policy: everyone });
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "failed", event: "failed" });
    expect(steps[0].facts).toMatchObject({ check: "ask" });
  });

  it("an action is offered as data; its first run is observed, later runs are refused", async () => {
    const files = library(
      [
        {
          key: "Wait",
          events: { cancel: "Cancelled." },
          outputs: { variables: [{ name: "cancelledBy" }] },
        },
      ],
      [
        ["", "*", "Wait"],
        ["Wait", "cancel", ""],
      ],
      {
        "handlers/main/wait.ts": [
          `export function Wait(ctx: any) {`,
          `  ctx.show("status", "Waiting");`,
          `  const offered = ctx.action("cancel", { label: "Cancel", on: "status" });`,
          `  ctx.variables.offered = offered;`,
          `}`,
          ``,
        ].join("\n"),
        "triggers/wait.ts": [
          `export const Wait = { watch: ["form:status"], observe: (d: any) => {`,
          `  const run = d.get("form:status")?.actions?.cancel?.run;`,
          `  return run ? { event: "cancel", assign: { cancelledBy: run.actor.id, why: run.input.why } } : undefined;`,
          `} };`,
          ``,
        ].join("\n"),
      },
    );
    const { engine, hash } = await engineFor(files, { policy: everyone });
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    const data = engine.data("r1");
    if (!data) throw new Error("no run data");
    await until(() => {
      const record = data.list()[0]?.record;
      return record?.type === "view" && !!record.actions;
    });
    expect(data.list()[0].record).toMatchObject({
      key: "status",
      actions: { cancel: { label: "Cancel" } },
    });
    const [a, b] = await Promise.all([
      data.run(at("Wait", "status"), "cancel", { why: "late" }, bob),
      data.run(at("Wait", "status"), "cancel", {}, user),
    ]);
    expect(a).toEqual({ accepted: true });
    expect(b).toMatchObject({ accepted: false, refusal: "disabled" });
    expect(await run.finished).toEqual({ status: "completed", event: "cancel" });
    expect(run.snapshot()[0].variables).toMatchObject({
      cancelledBy: "bob",
      why: "late",
      offered: { label: "Cancel" },
    });
  });
});

describe("state data across a resume", () => {
  it("an open request is still open after a resume, and its answer moves the run on", async () => {
    const setup = await engineFor(expenseLibrary(), { policy: everyone });
    await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
    const data = setup.engine.data("r1");
    if (!data) throw new Error("no run data");
    await until(() => data.list().length === 2);
    const snapshot = setup.engine.snapshot("r1") ?? [];

    const second = setup.make();
    const opened: string[] = [];
    second.engine.bus.on("state.data", (e) => {
      opened.push(e.change);
    });
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    const again = second.engine.data("r1");
    if (!again) throw new Error("no run data");
    expect(again.list().map((i) => i.record.key)).toEqual(["intro", "details"]);
    await again.answer(
      at("Collect", "details"),
      { action: "accept", value: { title: "B", amount: 2 } },
      bob,
    );
    await until(() => again.list().some((i) => i.record.state === "Review"));
    // The re-run visit neither shows nor asks again: the restored data stands.
    expect(opened.slice(0, 2)).toEqual(["answered", "opened"]);
    await again.answer(
      at("Review", "ok"),
      { action: "accept", value: { decision: "reject" } },
      bob,
    );
    expect(await resumed.finished).toEqual({ status: "completed", event: "reject" });
  });

  it("an answer given before the stop is fed back to the re-run visit", async () => {
    const setup = await engineFor(expenseLibrary(), { policy: everyone });
    const run = await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
    const data = setup.engine.data("r1");
    if (!data) throw new Error("no run data");
    await until(() => data.list().length === 2);
    run.control.hold();
    await data.answer(
      at("Collect", "details"),
      { action: "accept", value: { title: "C", amount: 3 } },
      bob,
    );
    await until(() => run.control.held.length === 1);
    const snapshot = setup.engine.snapshot("r1") ?? [];
    expect(snapshot[0].stateData?.[1]).toMatchObject({ request: { status: "answered" } });

    const second = setup.make();
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    const again = second.engine.data("r1");
    if (!again) throw new Error("no run data");
    await until(() => again.list().some((i) => i.record.state === "Review"));
    expect(resumed.snapshot()[0].variables).toMatchObject({ expense: { title: "C", amount: 3 } });
  });
});

describe("the first answer written wins", () => {
  it("answers race through the access check; the first written wins, the other is refused stale", async () => {
    const slow: AccessPolicy = {
      can: () => new Promise((resolve) => setTimeout(() => resolve(true), 20)),
      hasRole: () => false,
    };
    const { engine, hash } = await engineFor(expenseLibrary(), { policy: slow });
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    const data = engine.data("r1");
    if (!data) throw new Error("no run data");
    await until(() => data.list().length === 2);
    // Held, the step the first answer causes waits: the form stays, answered.
    run.control.hold();
    const details = at("Collect", "details");
    const write = { action: "accept" as const, value: { title: "A", amount: 1 } };
    expect(data.check(details, write)).toBeUndefined();
    const first = data.answer(details, write, bob);
    const second = data.answer(details, write, user);
    expect(await first).toEqual({ accepted: true });
    expect(await second).toMatchObject({ accepted: false, refusal: "stale" });
    expect(data.check(details, write)).toMatchObject({
      refusal: "stale",
      detail: expect.stringMatching(/answered by bob/),
    });
  });

  it("an answer refused by the access policy leaves the form open", async () => {
    const policy: AccessPolicy = {
      can: async (actor) => actor.id !== "bob",
      hasRole: () => false,
    };
    const { engine, hash } = await engineFor(expenseLibrary(), { policy });
    await engine.start({ process: hash, actor: user, runId: "r1" });
    const data = engine.data("r1");
    if (!data) throw new Error("no run data");
    await until(() => data.list().length === 2);
    const details = at("Collect", "details");
    const write = { action: "accept" as const, value: { title: "A", amount: 1 } };
    expect(await data.answer(details, write, bob)).toMatchObject({ refusal: "not-writable" });
    expect(data.check(details, write)).toBeUndefined();
    expect(await data.answer(details, write, user)).toEqual({ accepted: true });
  });

  it("an answer resolves once the step it caused is committed", async () => {
    const { engine, hash } = await engineFor(expenseLibrary(), { policy: everyone });
    await engine.start({ process: hash, actor: user, runId: "r1" });
    const data = engine.data("r1");
    if (!data) throw new Error("no run data");
    await until(() => data.list().length === 2);
    const write = { action: "accept" as const, value: { title: "A", amount: 1 } };
    await data.answer(at("Collect", "details"), write, bob);
    expect(engine.snapshot("r1")?.[0].machine.path.at(-1)).toBe("Review");
  });
});

describe("writes are recorded before the steps they cause", () => {
  it("an action run made while the view's offer is still being published comes before its step", async () => {
    const files = library(
      [{ key: "Wait", events: { cancel: "Cancelled." }, outputs: { variables: [{ name: "by" }] } }],
      [
        ["", "*", "Wait"],
        ["Wait", "cancel", ""],
      ],
      {
        "handlers/main/wait.ts": [
          `export function Wait(ctx: any) {`,
          `  ctx.show("status", "Waiting");`,
          `  ctx.action("cancel", { label: "Cancel", on: "status" });`,
          `}`,
          ``,
        ].join("\n"),
        "triggers/wait.ts": [
          `export const Wait = { watch: ["form:status"], observe: (d: any) => {`,
          `  const run = d.get("form:status")?.actions?.cancel?.run;`,
          `  return run ? { event: "cancel", assign: { by: run.actor.id } } : undefined;`,
          `} };`,
          ``,
        ].join("\n"),
      },
    );
    const { engine, hash } = await engineFor(files, { policy: everyone });
    const order: string[] = [];
    // A slow recorder: each record of the state data takes a while, as a store write does.
    engine.bus.on("state.data", async (e) => {
      // While a write is recorded, the run has not moved on because of it.
      await new Promise((r) => setTimeout(r, 5));
      const path = engine.snapshot("r1")?.[0].machine.path ?? [];
      order.push(`${e.change} ${e.record.key} at ${path.at(-1)}`);
    });
    engine.bus.on("step", (e) => {
      order.push(`step ${e.event}`);
    });
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    const data = engine.data("r1");
    if (!data) throw new Error("no run data");
    await until(() => {
      const record = data.list()[0]?.record;
      return record?.type === "view" && !!record.actions;
    });
    expect(await data.run(at("Wait", "status"), "cancel", {}, bob)).toEqual({ accepted: true });
    expect(await run.finished).toEqual({ status: "completed", event: "cancel" });
    expect(order.indexOf("ran status at Wait")).toBeGreaterThan(-1);
    expect(order.indexOf("ran status at Wait")).toBeLessThan(order.indexOf("step cancel"));
  });
});

describe("drafts", () => {
  it("keeps a draft in the form's record, refused once it is answered", async () => {
    const { engine, hash } = await engineFor(expenseLibrary(), { policy: everyone });
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    const data = engine.data("r1");
    if (!data) throw new Error("no run data");
    await until(() => data.list().length === 2);
    const details = at("Collect", "details");
    expect(await data.draft(details, { value: { title: "Ta" } }, bob)).toEqual({ accepted: true });
    expect(run.snapshot()[0].stateData?.[1]).toMatchObject({ draft: { value: { title: "Ta" } } });
    expect(await data.draft(details, { value: { nope: 1 } }, bob)).toMatchObject({
      refusal: "invalid",
    });
    await data.answer(details, { action: "accept", value: { title: "Taxi", amount: 2 } }, bob);
    expect(await data.draft(details, { value: { title: "x" } }, bob)).toMatchObject({
      accepted: false,
    });
  });

  it("a draft survives a resume", async () => {
    const setup = await engineFor(expenseLibrary(), { policy: everyone });
    await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
    const data = setup.engine.data("r1");
    if (!data) throw new Error("no run data");
    await until(() => data.list().length === 2);
    await data.draft(at("Collect", "details"), { value: { title: "Ta" }, reason: "hm" }, bob);
    const snapshot = setup.engine.snapshot("r1") ?? [];
    const second = setup.make();
    await second.engine.resume({ run: "r1", owner: user, snapshot });
    const record = second.engine.data("r1")?.list()[1]?.record;
    expect(record).toMatchObject({ draft: { value: { title: "Ta" }, reason: "hm" } });
  });
});
