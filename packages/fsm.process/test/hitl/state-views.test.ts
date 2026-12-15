// State views: a run's state data served to subscribers as A2UI surfaces through
// the view objects (`@statewalker/webrun-views`), answered through the A2UI profile only.

import type { ClientStub } from "@statewalker/webrun-views";
import { afterEach, describe, expect, it } from "vitest";
import type { AccessPolicy, Actor } from "../../src/core/index.ts";
import { createStateViews, type StateViews } from "../../src/hitl/index.ts";
import { requestSurfaces } from "../../src/views/index.ts";
import { engineFor, library, user } from "../helpers.ts";
import { type Connected, connect, eventually } from "./support.ts";

const bob: Actor = { kind: "person", id: "bob" };
const ann: Actor = { kind: "person", id: "ann" };
const helper: Actor = { kind: "agent", id: "helper" };
const everyone: AccessPolicy = { can: () => true, hasRole: () => false };

function expenseLibrary(review: Record<string, unknown> = {}, extra: Record<string, string> = {}) {
  return library(
    [
      {
        key: "Collect",
        events: { collected: "Described." },
        outputs: { variables: [{ name: "expense" }] },
        asks: {
          details: {
            kind: "questions",
            message: "Describe the expense",
            schema: {
              type: "object",
              properties: {
                title: { type: "string", title: "Title", minLength: 1 },
                amount: { type: "number", title: "Amount", minimum: 0 },
                urgent: { type: "boolean", title: "Urgent" },
                size: { type: "string", title: "Size", enum: ["S", "M", "L"] },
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
        outputs: { variables: [{ name: "by" }] },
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
        `  ctx.form("ok");`,
        `}`,
        ``,
      ].join("\n"),
      "triggers/expense.ts": [
        `export const Collect = {`,
        `  watch: ["form:details"],`,
        `  observe: (d: any) => {`,
        `    const r: any = d.get("form:details");`,
        `    return r?.status === "answered" ? { event: "collected", assign: { expense: r.answer.value } } : undefined;`,
        `  },`,
        `};`,
        `export const Review = {`,
        `  watch: ["form:ok"],`,
        `  observe: (d: any) => {`,
        `    const r: any = d.get("form:ok");`,
        `    const event = r?.status === "answered" ? r.answer.value.decision : r?.status === "declined" ? "declined" : undefined;`,
        `    return event && { event, assign: { by: r.answeredBy.id } };`,
        `  },`,
        `};`,
        ``,
      ].join("\n"),
      ...extra,
    },
  );
}

async function setup(files = expenseLibrary(), policy: AccessPolicy = everyone) {
  let views: StateViews | undefined;
  const env = await engineFor(files, {
    policy,
    extensions: () => {
      views = createStateViews({ surfaces: requestSurfaces });
      return [views.extension];
    },
  });
  return { ...env, views: views as StateViews, latest: () => views as StateViews };
}

const opened: Connected[] = [];
afterEach(() => {
  for (const c of opened.splice(0)) {
    expect(c.problems).toEqual([]);
    c.close();
  }
});

async function join(views: StateViews, run: string, actor: Actor, clientId?: string) {
  const c = await connect(views, run, actor, clientId);
  opened.push(c);
  return c.client;
}

/** Presses a button: its event carries the version the client shows, as `base`. */
const press = (client: ClientStub, surface: string, name: string) =>
  client.run(surface, { name, context: { base: client.version(surface) } });

const surfaceOf = (client: ClientStub, key: string) =>
  client.surfaceIds().find((id) => id.endsWith(`/${key}`));

async function waitSurface(client: ClientStub, key: string) {
  await eventually(() => !!surfaceOf(client, key), `surface ${key}`);
  return surfaceOf(client, key) as string;
}

describe("state views", () => {
  it("serves what a state shows and asks as surfaces, the form generated from the schema", async () => {
    const { engine, hash, views } = await setup();
    await engine.start({ process: hash, actor: user, runId: "r1" });
    const client = await join(views, "r1", bob);
    const details = await waitSurface(client, "details");
    const intro = await waitSurface(client, "intro");
    expect(details).toBe("root/Collect/1/details");
    const types = client.surface(details)?.components.map((c) => c.component);
    expect(types).toEqual(
      expect.arrayContaining(["TextField", "CheckBox", "ChoicePicker", "Button"]),
    );
    expect(client.model(details)).toMatchObject({
      request: { kind: "questions", message: "Describe the expense", status: "open" },
      draft: { title: "Lunch", size: [] },
    });
    expect(client.model(intro)).toMatchObject({
      blocks: [{ kind: "markdown", text: "## New expense" }],
    });
  });

  it("an agent answers with one write; the run moves on and the surface goes", async () => {
    const { engine, hash, views } = await setup();
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    const client = await join(views, "r1", helper);
    const details = await waitSurface(client, "details");
    const answer = { action: "accept", value: { title: "Taxi", amount: 12 } };
    expect(await client.write(details, "/answer", answer)).toMatchObject({ accepted: true });
    const ok = await waitSurface(client, "ok");
    expect(client.surfaceIds()).not.toContain(details);
    expect(
      await client.write(ok, "/answer", { action: "accept", value: { decision: "approve" } }),
    ).toMatchObject({ accepted: true });
    expect(await run.finished).toEqual({ status: "completed", event: "approve" });
    expect(run.snapshot()[0].variables).toMatchObject({
      expense: { title: "Taxi", amount: 12 },
      by: "helper",
    });
  });

  it("a person fills the drafts and submits: typed values from the inputs", async () => {
    const { engine, hash, views } = await setup();
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    const client = await join(views, "r1", bob);
    const details = await waitSurface(client, "details");
    await client.write(details, "/draft/amount", "12.5");
    await client.write(details, "/draft/urgent", true);
    await client.write(details, "/draft/size", ["M"]);
    expect(await press(client, details, "submit")).toMatchObject({ accepted: true });
    await waitSurface(client, "ok");
    expect(run.snapshot()[0].variables.expense).toEqual({
      title: "Lunch",
      amount: 12.5,
      urgent: true,
      size: "M",
    });
  });

  it("a submit that does not fit the schema is refused invalid to its runner only", async () => {
    const { engine, hash, views } = await setup();
    await engine.start({ process: hash, actor: user, runId: "r1" });
    const client = await join(views, "r1", bob);
    const details = await waitSurface(client, "details");
    await client.write(details, "/draft/amount", "-3");
    expect(await press(client, details, "submit")).toMatchObject({
      accepted: false,
      refusal: "invalid",
    });
    expect(
      await client.write(details, "/answer", { action: "accept", value: { title: "" } }),
    ).toMatchObject({ accepted: false, refusal: "invalid" });
  });

  it("two subscribers answering at once: the first wins, the other is refused stale", async () => {
    const { engine, hash, views } = await setup();
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    // Held, the state stays while both answers arrive (else the later one may find it gone).
    run.control.hold();
    const a = await join(views, "r1", bob);
    const b = await join(views, "r1", ann);
    const details = await waitSurface(a, "details");
    await waitSurface(b, "details");
    const value = (title: string) => ({ action: "accept", value: { title, amount: 1 } });
    const [first, second] = await Promise.all([
      a.write(details, "/answer", value("from bob")),
      b.write(details, "/answer", value("from ann")),
    ]);
    expect(first).toMatchObject({ accepted: true });
    expect(second).toMatchObject({ accepted: false, refusal: "stale" });
    expect(b.refusals.map((r) => r.refusal)).toEqual(["stale"]);
    expect(a.refusals).toEqual([]);
    run.control.release();
    await waitSurface(a, "ok");
  });

  it("an answer that arrives after its state exited is refused gone", async () => {
    const { engine, hash, views } = await setup();
    await engine.start({ process: hash, actor: user, runId: "r1" });
    const a = await join(views, "r1", bob);
    const b = await join(views, "r1", ann);
    const details = await waitSurface(a, "details");
    await waitSurface(b, "details");
    await a.write(details, "/answer", { action: "accept", value: { title: "A", amount: 1 } });
    await waitSurface(a, "ok");
    expect(
      await b.write(details, "/answer", { action: "accept", value: { title: "B", amount: 1 } }),
    ).toMatchObject({ accepted: false, refusal: "gone" });
  });

  it("two submits on the same version: one wins, the other is refused stale", async () => {
    const { engine, hash, views } = await setup();
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    run.control.hold();
    const a = await join(views, "r1", bob);
    const b = await join(views, "r1", ann);
    const details = await waitSurface(a, "details");
    await waitSurface(b, "details");
    await a.write(details, "/draft/amount", 5);
    await eventually(
      () => (b.model(details).draft as { amount?: unknown } | undefined)?.amount === 5,
      "the draft reaches ann",
    );
    const outcomes = await Promise.all([press(a, details, "submit"), press(b, details, "submit")]);
    expect(outcomes.filter((o) => o.accepted)).toHaveLength(1);
    expect(outcomes.find((o) => !o.accepted)).toMatchObject({ refusal: "stale" });
    run.control.release();
  });

  it("a decline ends the request with its reason; the answer is shown to every subscriber", async () => {
    const { engine, hash, views } = await setup();
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    const a = await join(views, "r1", bob);
    const b = await join(views, "r1", ann);
    const details = await waitSurface(a, "details");
    await a.write(details, "/answer", { action: "accept", value: { title: "A", amount: 1 } });
    const ok = await waitSurface(a, "ok");
    await waitSurface(b, "ok");
    await a.write(ok, "/decline/reason", "not mine");
    expect(await press(a, ok, "decline")).toMatchObject({ accepted: true });
    expect(await run.finished).toEqual({ status: "completed", event: "declined" });
  });

  it("an answered request shows its status and who answered before its state exits", async () => {
    const { engine, hash, views } = await setup();
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    const a = await join(views, "r1", bob);
    const b = await join(views, "r1", ann);
    const details = await waitSurface(a, "details");
    await waitSurface(b, "details");
    run.control.hold();
    await a.write(details, "/answer", { action: "accept", value: { title: "A", amount: 1 } });
    await eventually(
      () => (b.model(details).request as { status?: string } | undefined)?.status === "answered",
      "status on ann's side",
    );
    expect(b.model(details).request).toMatchObject({ status: "answered", answeredBy: "bob" });
    run.control.release();
  });

  it("a non-addressee sees the request read-only, and its answer is refused not-writable", async () => {
    const { engine, hash, views } = await setup(
      expenseLibrary({ addressee: { kinds: ["person"] } }),
    );
    await engine.start({ process: hash, actor: user, runId: "r1" });
    const person = await join(views, "r1", bob);
    const agent = await join(views, "r1", helper);
    const details = await waitSurface(person, "details");
    await person.write(details, "/answer", { action: "accept", value: { title: "A", amount: 1 } });
    const ok = await waitSurface(agent, "ok");
    await waitSurface(person, "ok");
    const readOnly = (client: ClientStub) =>
      client
        .surface(ok)
        ?.components.filter(
          (c) =>
            (c.metadata as { extensions?: { sw_views?: { readOnly?: boolean } } })?.extensions
              ?.sw_views?.readOnly,
        )
        .map((c) => c.id);
    expect(readOnly(agent)?.length).toBeGreaterThan(0);
    expect(readOnly(person)).toEqual([]);
    expect(
      await agent.write(ok, "/answer", { action: "accept", value: { decision: "approve" } }),
    ).toMatchObject({ accepted: false, refusal: "not-writable" });
    expect(await press(agent, ok, "submit")).toMatchObject({
      accepted: false,
      refusal: "not-writable",
    });
  });

  it("a subscriber without run.read sees nothing", async () => {
    const policy: AccessPolicy = {
      can: (actor, act) => !(act === "run.read" && actor.id === "ann"),
      hasRole: () => false,
    };
    const { engine, hash, views } = await setup(expenseLibrary(), policy);
    await engine.start({ process: hash, actor: user, runId: "r1" });
    const b = await join(views, "r1", bob);
    const a = await join(views, "r1", ann);
    await waitSurface(b, "details");
    await new Promise((r) => setTimeout(r, 20));
    expect(a.surfaceIds()).toEqual([]);
  });

  it("the server names the client: a client cannot answer as someone else", async () => {
    const { engine, hash, views } = await setup(
      expenseLibrary({ addressee: { kinds: ["person"] } }),
    );
    await engine.start({ process: hash, actor: user, runId: "r1" });
    const person = await join(views, "r1", bob);
    // The agent says it is bob's client in its hello: the server ignores it.
    const agent = await join(views, "r1", helper, "bob-client");
    const details = await waitSurface(person, "details");
    await person.write(details, "/answer", { action: "accept", value: { title: "A", amount: 1 } });
    const ok = await waitSurface(agent, "ok");
    expect(
      await agent.write(ok, "/answer", { action: "accept", value: { decision: "approve" } }),
    ).toMatchObject({ refusal: "not-writable" });
  });

  it("a state's hand-written surface is served, bound to the same data", async () => {
    const surface = {
      ok: [
        { id: "root", component: "Card", child: "body" },
        { id: "body", component: "Column", children: ["question", "yes"] },
        { id: "question", component: "Text", text: { "@path": "/request/message" } },
        {
          id: "yes",
          component: "Button",
          child: "yesLabel",
          action: {
            event: {
              name: "submit",
              context: { base: { "@path": "/meta/version" }, value: { decision: ["approve"] } },
            },
          },
        },
        { id: "yesLabel", component: "Text", text: "Yes" },
      ],
    };
    const files = expenseLibrary({}, { "surfaces/Review.json": JSON.stringify(surface) });
    const { engine, hash, views } = await setup(files);
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    const client = await join(views, "r1", bob);
    const details = await waitSurface(client, "details");
    await client.write(details, "/answer", { action: "accept", value: { title: "A", amount: 1 } });
    const ok = await waitSurface(client, "ok");
    expect(client.surface(ok)?.components.map((c) => c.id)).toEqual([
      "root",
      "body",
      "question",
      "yes",
      "yesLabel",
    ]);
    expect(
      await client.run(ok, {
        name: "submit",
        context: { base: client.version(ok), value: { decision: ["approve"] } },
      }),
    ).toMatchObject({ accepted: true });
    expect(await run.finished).toEqual({ status: "completed", event: "approve" });
  });

  it("an action offered on a view is a button; its first run wins", async () => {
    const files = library(
      [
        {
          key: "Wait",
          events: { cancel: "Cancelled." },
          outputs: { variables: [{ name: "cancelled" }] },
        },
      ],
      [
        ["", "*", "Wait"],
        ["Wait", "cancel", ""],
      ],
      {
        "handlers/main/wait.ts": [
          `export function Wait(ctx: any) {`,
          `  ctx.show("status", "Waiting for the bank");`,
          `  ctx.action("cancel", { label: "Cancel", on: "status" });`,
          `}`,
          ``,
        ].join("\n"),
        "triggers/wait.ts": [
          `export const Wait = {`,
          `  watch: ["form:status"],`,
          `  observe: (d: any) =>`,
          `    d.get("form:status")?.actions?.cancel?.run ? { event: "cancel", assign: { cancelled: true } } : undefined,`,
          `};`,
          ``,
        ].join("\n"),
      },
    );
    const { engine, hash, views } = await setup(files);
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    const a = await join(views, "r1", bob);
    const b = await join(views, "r1", ann);
    const status = await waitSurface(a, "status");
    await waitSurface(b, "status");
    await eventually(
      () => !!a.surface(status)?.components.some((c) => c.component === "Button"),
      "the cancel button",
    );
    await eventually(
      () => !!b.surface(status)?.components.some((c) => c.component === "Button"),
      "ann's cancel button",
    );
    const outcomes = await Promise.all([
      a.run(status, { name: "cancel", context: { base: a.version(status) } }),
      b.run(status, { name: "cancel", context: { base: b.version(status) } }),
    ]);
    expect(outcomes.filter((o) => o.accepted)).toHaveLength(1);
    expect(await run.finished).toEqual({ status: "completed", event: "cancel" });
  });

  it("after a restart the open request is served again and its answer moves the run on", async () => {
    const first = await setup();
    await first.engine.start({ process: first.hash, actor: user, runId: "r1" });
    const before = await join(first.views, "r1", bob);
    await waitSurface(before, "details");
    const snapshot = first.engine.snapshot("r1") ?? [];

    const second = first.make();
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    const views = first.latest();
    const client = await join(views, "r1", bob);
    const details = await waitSurface(client, "details");
    expect(details).toBe("root/Collect/1/details");
    await client.write(details, "/answer", { action: "accept", value: { title: "B", amount: 2 } });
    const ok = await waitSurface(client, "ok");
    await client.write(ok, "/answer", { action: "accept", value: { decision: "reject" } });
    expect(await resumed.finished).toEqual({ status: "completed", event: "reject" });
  });
});

describe("drafts", () => {
  const draftOf = (engine: { data(run: string): { list(): { record: unknown }[] } | undefined }) =>
    (
      engine
        .data("r1")
        ?.list()
        .map((i) => i.record as { key: string; draft?: unknown })
        .find((r) => r.key === "details") ?? {}
    ).draft;

  it("what a person types is kept in the form's record, until it is submitted", async () => {
    const { engine, hash, views } = await setup();
    await engine.start({ process: hash, actor: user, runId: "r1" });
    const client = await join(views, "r1", bob);
    const details = await waitSurface(client, "details");
    await client.write(details, "/draft/amount", "12.5");
    await eventually(() => !!draftOf(engine), "the draft recorded");
    expect(draftOf(engine)).toEqual({
      value: { title: "Lunch", amount: "12.5", urgent: false, size: [] },
    });
    await client.write(details, "/decline/reason", "too much");
    await eventually(
      () => (draftOf(engine) as { reason?: string })?.reason === "too much",
      "the reason recorded",
    );
    expect(await press(client, details, "submit")).toMatchObject({ accepted: true });
    await waitSurface(client, "ok");
  });

  it("after a restart a half-filled form is served with its drafts", async () => {
    const first = await setup();
    await first.engine.start({ process: first.hash, actor: user, runId: "r1" });
    const before = await join(first.views, "r1", bob);
    const surface = await waitSurface(before, "details");
    await before.write(surface, "/draft/amount", "7");
    await eventually(() => !!draftOf(first.engine), "the draft recorded");
    const snapshot = first.engine.snapshot("r1") ?? [];

    const second = first.make();
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    const client = await join(first.latest(), "r1", ann);
    const details = await waitSurface(client, "details");
    expect(client.model(details)).toMatchObject({ draft: { title: "Lunch", amount: "7" } });
    expect(await press(client, details, "submit")).toMatchObject({ accepted: true });
    expect(resumed.snapshot()[0].variables.expense).toEqual({
      title: "Lunch",
      amount: 7,
      urgent: false,
    });
  });
});

describe("state views racing the engine", () => {
  /** Checks for `slowFor` take 30 ms; everyone may do everything. */
  const slowPolicy = (slowFor: string[]): AccessPolicy => ({
    can: (actor) =>
      slowFor.includes(actor.id) ? new Promise((r) => setTimeout(() => r(true), 30)) : true,
    hasRole: () => false,
  });

  it("the answer written first wins: a hub answer beats one still in its access check", async () => {
    const { engine, hash, views } = await setup(expenseLibrary(), slowPolicy(["api"]));
    await engine.start({ process: hash, actor: user, runId: "r1" });
    const client = await join(views, "r1", bob);
    const details = await waitSurface(client, "details");
    const data = engine.data("r1");
    if (!data) throw new Error("no run data");
    const api: Actor = { kind: "service", id: "api" };
    const recorded = data.answer(
      { instance: "root", state: "Collect", key: "details" },
      { action: "accept", value: { title: "API", amount: 1 } },
      api,
    );
    const outcome = await client.write(details, "/answer", {
      action: "accept",
      value: { title: "HUB", amount: 2 },
    });
    expect(outcome).toMatchObject({ accepted: true });
    // Refused: stale, or gone once the hub's answer moved the run on.
    expect(await recorded).toMatchObject({ accepted: false });
    expect(engine.snapshot("r1")?.[0].variables.expense).toMatchObject({ title: "HUB" });
  });

  it("a client connecting while a request opens may answer it", async () => {
    const { engine, hash, views } = await setup(expenseLibrary(), slowPolicy(["late"]));
    await engine.start({ process: hash, actor: user, runId: "r1" });
    const first = await join(views, "r1", bob);
    const details = await waitSurface(first, "details");
    const late: Actor = { kind: "person", id: "late" };
    const joining = join(views, "r1", late);
    // Its read check takes 30 ms, then its check of the open request another 30 ms: the next
    // request opens during that one.
    await new Promise((r) => setTimeout(r, 40));
    await first.write(details, "/answer", { action: "accept", value: { title: "A", amount: 1 } });
    const client = await joining;
    const ok = await waitSurface(client, "ok");
    expect(
      await client.write(ok, "/answer", { action: "accept", value: { decision: "approve" } }),
    ).toMatchObject({ accepted: true });
  });
});
