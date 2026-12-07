import { afterEach, describe, expect, it } from "vitest";
import { componentsOf } from "../src/a2ui-view.ts";
import { Engine } from "../src/engine.ts";
import { expenseProcess } from "../src/expense.ts";
import type { InputRequest, PropertySchema } from "../src/protocol.ts";
import {
  a2uiView,
  closeAll,
  fixedClock,
  pressButton,
  settle,
  surfaces,
  textView,
  until,
} from "./support.ts";

afterEach(closeAll);

const start = () => Engine.start(expenseProcess, { now: fixedClock });
const openRequest = (engine: Engine, kind: string) =>
  engine.store
    .all()
    .find((o): o is InputRequest => o.type === "request" && o.kind === kind && o.status === "open");
const expense = { title: "Taxi", amount: 42.5, receipt: "run:files/receipt-17.pdf" };

describe("1. Declare: requests are declared by the process, as data", () => {
  it("the whole process definition is JSON (no functions)", () => {
    expect(JSON.parse(JSON.stringify(expenseProcess))).toEqual(expenseProcess);
  });

  it("schemas stay in the subset structured outputs and MCP elicitation share", () => {
    for (const state of Object.values(expenseProcess.states)) {
      for (const d of state.data) {
        if (d.type !== "request") continue;
        expect(d.schema.type).toBe("object");
        for (const p of Object.values(d.schema.properties) as PropertySchema[]) {
          expect(["string", "number", "integer", "boolean"]).toContain(p.type);
        }
      }
    }
  });

  it("entering Collect opens the declared questions request with that schema", () => {
    const engine = start();
    expect(engine.activeStates).toEqual(["expense", "Collect"]);
    const request = openRequest(engine, "questions");
    const declared = expenseProcess.states.Collect.data[1];
    expect(declared.type === "request" && request?.schema).toEqual(
      declared.type === "request" && declared.schema,
    );
    expect(request).toMatchObject({ owner: "expense/Collect", status: "open", version: 1 });
  });
});

describe("2. Many places at once", () => {
  it("a text view and an A2UI view show the request; A2UI answers; a second answer is refused", async () => {
    const engine = start();
    const text = await textView(engine, "alice");
    const a2ui = await a2uiView(engine, "bob");
    const request = openRequest(engine, "questions") as InputRequest;

    expect(text.render()).toContain(`Expense (${request.id}) OPEN`);
    expect(surfaces(a2ui.messages)[request.id].title).toBe("Expense");

    const accepted = await a2ui.handleAction(pressButton(a2ui, request.id, "submit", expense));
    expect(accepted).toBe(true);
    await until(() => text.frames.some((f) => f.includes(`(${request.id}) ANSWERED`)));
    expect(text.frames.join("\n")).toContain(`answered by bob: ${JSON.stringify(expense)}`);
    expect(engine.activeStates).toEqual(["expense", "Review"]);

    // The text view answers the same request too late: refused, and the refusal is on its screen.
    expect(await text.answer(request.id, { action: "accept", value: expense })).toBe(false);
    expect(text.screen()).toContain(`> ${request.id}: refused (gone), it is answered`);
  });

  it("concurrent answers: exactly one wins, the other is refused", async () => {
    const engine = start();
    const a = await textView(engine, "alice");
    const b = await textView(engine, "bob");
    const { id } = openRequest(engine, "questions") as InputRequest;
    const results = await Promise.all([
      a.answer(id, { action: "accept", value: expense }),
      b.answer(id, { action: "accept", value: { ...expense, title: "Bus" } }),
    ]);
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(engine.variables.expense).toEqual(expense);
  });

  it("invalid answers and wrong addressees are refused and shown to the sender", async () => {
    const engine = start();
    const text = await textView(engine, "alice");
    await text.answer(openRequest(engine, "questions")?.id as string, {
      action: "accept",
      value: expense,
    });
    await until(() => engine.activeStates.includes("Review"));
    const approval = openRequest(engine, "approval") as InputRequest;

    const a2ui = await a2uiView(engine, "carol");
    await a2ui.handleAction(pressButton(a2ui, approval.id, "submit", { decision: "revise" }));
    await until(() => JSON.stringify(surfaces(a2ui.messages)[approval.id]).includes("Refused"));
    expect(surfaces(a2ui.messages)[approval.id].dataModel).toMatchObject({
      error: "Refused (invalid): comment: required",
    });

    const agent = await textView(engine, "bot-1", "agent");
    await agent.answer(approval.id, { action: "accept", value: { decision: "approve" } });
    expect(agent.screen()).toContain("refused (not-writable), it is open");
  });
});

describe("3. Late joiner", () => {
  it("a view attached after the request opened shows it identically", async () => {
    const engine = start();
    const text1 = await textView(engine, "alice");
    const a2ui1 = await a2uiView(engine, "bob");
    await text1.answer(openRequest(engine, "questions")?.id as string, {
      action: "accept",
      value: expense,
    });
    await until(() => text1.render().includes("Approval"));
    await settle();

    const text3 = await textView(engine, "dave");
    const a2ui3 = await a2uiView(engine, "erin");
    expect(text3.render()).toBe(text1.render());
    expect(surfaces(a2ui3.messages)).toEqual(surfaces(a2ui1.messages));
    expect(text3.render()).toContain("Approval");
  });
});

describe("4. Stop and restart with the UI serialized", () => {
  it("one JSON string carries the waiting Review; fresh views render the same; approve reaches Done", async () => {
    const engine = start();
    const text = await textView(engine, "alice");
    const a2ui = await a2uiView(engine, "bob");
    await a2ui.handleAction(
      pressButton(a2ui, openRequest(engine, "questions")?.id as string, "submit", expense),
    );
    await until(() => text.render().includes("Approval"));
    await settle();
    const textBefore = text.render();
    const surfacesBefore = surfaces(a2ui.messages);

    const json: string = engine.serialize();
    expect(typeof json).toBe("string");
    closeAll(); // the old engine and views are gone; only `json` survives

    const restored = Engine.restore(expenseProcess, json, { now: fixedClock });
    expect(restored.activeStates).toEqual(["expense", "Review"]);
    const text2 = await textView(restored, "alice");
    const a2ui2 = await a2uiView(restored, "bob");
    expect(text2.render()).toBe(textBefore);
    expect(surfaces(a2ui2.messages)).toEqual(surfacesBefore);

    const approval = openRequest(restored, "approval") as InputRequest;
    expect(approval.status).toBe("open");
    expect(
      await a2ui2.handleAction(pressButton(a2ui2, approval.id, "submit", { decision: "approve" })),
    ).toBe(true);
    expect(restored.activeStates).toEqual(["expense", "Done"]);
    await until(() => text2.render().includes("## Approved\nTaxi will be paid."));
  });

  it("revise goes back to Collect, prefilled with the previous values", async () => {
    const engine = start();
    const text = await textView(engine, "alice");
    await text.answer(openRequest(engine, "questions")?.id as string, {
      action: "accept",
      value: expense,
    });
    const approval = openRequest(engine, "approval") as InputRequest;
    await until(() => text.client.objects.has(approval.id));
    await text.answer(approval.id, {
      action: "accept",
      value: { decision: "revise", comment: "Amount?" },
    });
    expect(engine.activeStates).toEqual(["expense", "Collect"]);
    expect(openRequest(engine, "questions")?.default).toEqual(expense);
    await until(() => text.render().includes("Amount: number * [42.5]"));
  });
});

describe("5. A2UI", () => {
  it("generates v0.9-shaped messages from the request schema", async () => {
    const engine = start();
    const a2ui = await a2uiView(engine, "bob");
    const request = openRequest(engine, "questions") as InputRequest;
    const mine = a2ui.messages.filter((m) => JSON.stringify(m).includes(`"${request.id}"`));
    expect(Object.keys(mine[0])).toEqual(["createSurface"]);
    expect(Object.keys(mine[1])).toEqual(["updateComponents"]);
    expect(Object.keys(mine[2])).toEqual(["updateDataModel"]);

    const components = componentsOf(request);
    expect(components[0].id).toBe("root");
    for (const c of components) {
      for (const child of (c.children as unknown[] | undefined) ?? [])
        expect(typeof child).toBe("string");
    }
    const fields = components.filter((c) => c.id.startsWith("field-"));
    expect(fields.map((c) => c.id)).toEqual(
      Object.keys(request.schema.properties).map((k) => `field-${k}`),
    );
    expect(fields.find((c) => c.id === "field-title")?.value).toEqual({ path: "/answer/title" });

    const approval = componentsOf({
      ...request,
      schema:
        expenseProcess.states.Review.data[1].type === "request"
          ? expenseProcess.states.Review.data[1].schema
          : request.schema,
    });
    expect(approval.find((c) => c.id === "field-decision")).toMatchObject({
      component: "ChoicePicker",
      options: [
        { label: "approve", value: "approve" },
        { label: "revise", value: "revise" },
        { label: "reject", value: "reject" },
      ],
    });
  });

  it("turns an action into the answer, and a withdrawal into deleteSurface", async () => {
    const engine = start();
    const a2ui = await a2uiView(engine, "bob");
    const text = await textView(engine, "alice");
    const questions = openRequest(engine, "questions") as InputRequest;
    const action = pressButton(a2ui, questions.id, "submit", { ...expense, amount: "42.5" });
    expect(action.action.context).toEqual({ ...expense, amount: "42.5" });
    await a2ui.handleAction(action);
    expect(engine.variables.expense).toEqual(expense); // the number field's text became a number

    const approval = openRequest(engine, "approval") as InputRequest;
    await until(() => surfaces(a2ui.messages)[approval.id] !== undefined);
    engine.dispatch("cancel"); // Review exits with the request open: it is withdrawn
    await until(() => surfaces(a2ui.messages)[approval.id] === undefined);
    expect(a2ui.messages).toContainEqual({ deleteSurface: { surfaceId: approval.id } });
    await until(() => text.frames.some((f) => f.includes(`(${approval.id}) WITHDRAWN`)));
    expect(engine.activeStates).toEqual(["expense", "Rejected"]);
  });
});
