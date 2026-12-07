import { Commands } from "@statewalker/shared-commands";
import { describe, expect, it } from "vitest";
import { A2uiView, clientAction, surfaceIdOf } from "../src/a2ui-view.ts";
import { Engine } from "../src/engine.ts";
import { RequestHub } from "../src/hub.ts";
import { expense } from "../src/process.ts";
import { AskQuestions, type RequestEnvelope } from "../src/requests.ts";
import { TextView } from "../src/text-view.ts";

const alice = { id: "alice", kind: "person" };
const bob = { id: "bob", kind: "person" };
const bot = { id: "bot", kind: "agent" };
const receipt = "run:files/receipt-17.pdf";

async function boot() {
  const commands = Commands.create();
  const hub = new RequestHub(commands);
  const engine = new Engine(expense, commands);
  return { commands, hub, engine };
}

function must<T>(v: T | undefined): T {
  if (v === undefined) throw new Error("missing");
  return v;
}

const openRequest = (view: TextView, kind: string) =>
  [...view.open.values()].find((e) => e.kind === kind) as RequestEnvelope;

async function toReview() {
  const ctx = await boot();
  await ctx.engine.start();
  const text = await TextView.attach(ctx.commands, bob);
  const a2ui = await A2uiView.attach(ctx.commands, alice);
  const q = openRequest(text, "questions");
  expect(await text.answer(q.id, { title: "Taxi", amount: 42, receipt })).toEqual({
    accepted: true,
  });
  await ctx.engine.settle();
  return { ...ctx, text, a2ui };
}

describe("1. declare", () => {
  it("the requests are declared by the process, as data", async () => {
    // The whole definition survives JSON: no functions, no view code.
    expect(JSON.parse(JSON.stringify(expense))).toEqual(expense);
    expect(expense.states.Collect.ask?.schema.properties.receipt).toEqual({
      type: "string",
      title: "Receipt",
      format: "uri",
    });

    // What travels on the bus is that declaration, unchanged.
    const { commands, engine } = await boot();
    const seen: RequestEnvelope[] = [];
    commands.listen(
      AskQuestions,
      (cmd) => {
        seen.push(cmd.payload);
      },
      { priority: 100 },
    );
    await engine.start();
    expect(seen).toHaveLength(1);
    expect(seen[0].schema).toEqual(expense.states.Collect.ask?.schema);
    expect(seen[0].kind).toBe("questions");
  });
});

describe("2. many places at once", () => {
  it("a text and an A2UI view show the request; the A2UI action answers; a second answer is refused", async () => {
    const { engine, text, a2ui } = await toReview();
    expect(engine.path).toEqual(["expense", "Review"]);

    const approval = openRequest(text, "approval");
    const surfaceId = surfaceIdOf(approval);
    expect(text.render()).toContain("? [approval] Approve this expense?");
    expect(text.render()).toContain("Amount: 42");
    expect(a2ui.surfaces.has(surfaceId)).toBe(true);

    // The A2UI client edits the form and presses Submit.
    const action = clientAction(surfaceId, must(a2ui.surfaces.get(surfaceId)), "submit", {
      decision: "approve",
    });
    expect(await a2ui.handleAction(action)).toEqual({ accepted: true });
    await engine.settle();

    expect(text.open.has(approval.id)).toBe(false);
    expect(text.notices).toContain(`${approval.id} answered by alice`);
    expect(a2ui.messages).toContainEqual({ deleteSurface: { surfaceId } });

    // The text view answers too late: refused, and the refusal is what its sender sees.
    const late = await text.answer(approval.id, { decision: "reject", comment: "no" });
    expect(late).toEqual({ accepted: false, reason: `request ${approval.id} is not open` });
    expect(text.notices.at(-1)).toBe(`refused ${approval.id}: request ${approval.id} is not open`);
    expect(engine.path).toEqual(["expense", "Done"]);
    expect(text.render()).toContain("The expense **Taxi** is approved.");
  });

  it("refuses answers that break the form or come from the wrong kind of answerer", async () => {
    const { engine, text, commands } = await toReview();
    const approval = openRequest(text, "approval");
    expect(await text.answer(approval.id, { decision: "revise" })).toEqual({
      accepted: false,
      reason: "comment is required unless decision is approve",
    });
    const agent = await TextView.attach(commands, bot);
    expect((await agent.answer(approval.id, { decision: "approve" })).accepted).toBe(false);

    // revise goes back to Collect, prefilled with the previous values.
    await text.answer(approval.id, { decision: "revise", comment: "wrong amount" });
    await engine.settle();
    expect(engine.path).toEqual(["expense", "Collect"]);
    expect(openRequest(text, "questions").schema?.properties.amount.default).toBe(42);
    expect(text.render()).toContain("Amount: number * [42]");
  });
});

describe("3. late joiner", () => {
  it("a view attached after the request opened shows it, identical to the others", async () => {
    const { commands, text, a2ui } = await toReview();
    const text2 = await TextView.attach(commands, bob);
    const a2ui2 = await A2uiView.attach(commands, alice);
    expect(text2.render()).toBe(text.render());
    expect(a2ui2.render()).toBe(a2ui.render());
    // The A2UI messages a late view sends are the ones the early view sent for what is open.
    const openIds = [...a2ui.surfaces.keys()];
    const forOpen = (v: A2uiView) =>
      v.messages.filter((m) => openIds.includes(Object.values(m)[0].surfaceId));
    expect(forOpen(a2ui2)).toEqual(forOpen(a2ui));
  });
});

describe("4. stop and restart with the UI serialized", () => {
  it("restarts from one JSON string; fresh views render what the old ones did", async () => {
    const { engine, text, a2ui } = await toReview();
    const before = { text: text.render(), a2ui: a2ui.render() };

    const json = await engine.stop();
    expect(typeof json).toBe("string");
    expect(JSON.parse(json)).toEqual(JSON.parse(JSON.stringify(JSON.parse(json))));
    // Stopping withdrew the old calls from the old bus.
    expect(text.render()).toBe("");

    // A new world: new bus, new hub, new engine, built from the string alone.
    const commands = Commands.create();
    new RequestHub(commands);
    const engine2 = await Engine.restart(json, expense, commands);
    const text2 = await TextView.attach(commands, bob);
    const a2ui2 = await A2uiView.attach(commands, alice);
    expect(text2.render()).toBe(before.text);
    expect(a2ui2.render()).toBe(before.a2ui);
    expect(engine2.path).toEqual(["expense", "Review"]);

    const approval = openRequest(text2, "approval");
    expect(await text2.answer(approval.id, { decision: "approve" })).toEqual({ accepted: true });
    await engine2.settle();
    expect(engine2.path).toEqual(["expense", "Done"]);
  });
});

describe("5. A2UI", () => {
  it("generates v0.9-shaped messages from the schema and turns an action into the answer", async () => {
    const { engine, commands } = await boot();
    await engine.start();
    const a2ui = await A2uiView.attach(commands, alice);
    const questions = [...a2ui.surfaces.entries()].find(([, s]) => s.title === "Expense details");
    const [surfaceId, surface] = must(questions);

    const kinds = a2ui.messages
      .filter((m) => Object.values(m)[0].surfaceId === surfaceId)
      .map((m) => Object.keys(m)[0]);
    expect(kinds).toEqual(["createSurface", "updateComponents", "updateDataModel"]);

    // Flat list, root "root", children by id, bindings `{ path }`.
    const ids = surface.components.map((c) => c.id);
    expect(ids).toContain("root");
    const root = must(surface.components.find((c) => c.id === "root"));
    for (const child of root.children as string[]) expect(ids).toContain(child);
    expect(surface.components.find((c) => c.id === "field-amount")).toMatchObject({
      component: "TextField",
      variant: "number",
      value: { path: "/answer/amount" },
    });
    expect(surface.components.find((c) => c.id === "field-receipt")).toMatchObject({
      checks: [{ format: "uri" }],
    });

    const action = clientAction(surfaceId, surface, "submit", {
      title: "Hotel",
      amount: 120,
      receipt,
    });
    expect(action.action.context).toEqual({ answer: { title: "Hotel", amount: 120, receipt } });
    expect(await a2ui.handleAction(action)).toEqual({ accepted: true });
    await engine.settle();
    expect(engine.path).toEqual(["expense", "Review"]);
    // Withdrawal (Collect's display block left with its state) and answer both delete surfaces.
    const deleted = a2ui.messages.filter((m) => "deleteSurface" in m).length;
    expect(deleted).toBe(2);

    // The approval form's enum becomes a ChoicePicker.
    const approval = [...a2ui.surfaces.values()].find((s) => s.title === "Approve this expense?");
    expect(approval?.components.find((c) => c.id === "field-decision")).toMatchObject({
      component: "ChoicePicker",
      options: [
        { label: "approve", value: "approve" },
        { label: "revise", value: "revise" },
        { label: "reject", value: "reject" },
      ],
    });
  });
});
