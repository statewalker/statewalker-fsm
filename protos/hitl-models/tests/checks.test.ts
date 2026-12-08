import { describe, expect, it } from "vitest";
import { A2uiClient } from "../src/a2ui-client.ts";
import type { Component } from "../src/a2ui-protocol.ts";
import { toPlatformA2ui } from "../src/a2ui-view.ts";
import { Engine, type ShowHandle } from "../src/engine.ts";
import { approvalRules, approvalSchema, questionsSchema } from "../src/expense.ts";
import { type FormModel, modelSlot } from "../src/models.ts";
import {
  a2ui,
  alice,
  bob,
  carol,
  expenseAnswer,
  now,
  remote,
  restoreExpense,
  robot,
  settle,
  startExpense,
  submitCollect,
  surfacesOf,
  text,
} from "./support.ts";

const COLLECT = "exp-1/1/Collect/form";
const CANCEL = "exp-1/1/Collect/actions";
const REVIEW = "exp-1/2/Review/review";
const DONE = "exp-1/3/Done/result";

const form = (engine: Engine, address: string) => engine.get(address) as FormModel;

describe("1. declare: requests are declared by the process, as data", () => {
  it("the models hold plain JSON requests with schema and rules; the slot holds the model", async () => {
    const engine = await startExpense();
    const collect = form(engine, COLLECT);
    expect(collect.toJSON()).toMatchObject({
      type: "form",
      kind: "questions",
      status: "open",
      schema: questionsSchema,
    });
    expect(JSON.parse(JSON.stringify(collect))).toEqual(collect.toJSON());
    expect(engine.slots.get(modelSlot, COLLECT)).toBe(collect);

    expect((await collect.actions.submit?.run(expenseAnswer, alice))?.accepted).toBe(true);
    const review = form(engine, REVIEW);
    expect(review.toJSON()).toMatchObject({
      kind: "approval",
      schema: approvalSchema,
      rules: approvalRules,
      addressee: { kind: "person" },
    });
    expect(review.blocks[0]?.text).toContain("**Lunch**: 42");
  });

  it("a state-level action runs its handler; everything is withdrawn on exit", async () => {
    const engine = await startExpense();
    const cancel = engine.get(CANCEL)?.actions.cancel;
    expect(cancel?.label).toBe("Cancel the expense");
    expect((await cancel?.run({ reason: "duplicate" }, alice))?.accepted).toBe(true);
    expect(engine.states).toEqual(["expense", "Rejected"]);
    expect(engine.slots.get(modelSlot, CANCEL)).toBeNull();
    expect(engine.slots.get(modelSlot, COLLECT)).toBeNull();
  });
});

describe("2. many places at once", () => {
  it("text and A2UI views show the request; A2UI answers; a second answer is refused", async () => {
    const engine = await startExpense();
    const t = text(engine.slots);
    const ui = a2ui(engine.slots);
    expect(t.render()).toContain(`? questions "Describe the expense" [open]`);
    expect(ui.client.surfaces.has(COLLECT)).toBe(true);

    expect((await submitCollect(ui, COLLECT)).accepted).toBe(true);
    expect(t.log).toContain(`${COLLECT}: answered by alice`);
    expect(t.render()).toContain(`? approval "Approve this expense?" [open] for person`);
    expect(ui.client.surfaces.has(COLLECT)).toBe(false);

    ui.client.setValue(REVIEW, "/fields/decision", "approve");
    expect((await ui.view.handleAction(ui.client.click(REVIEW, "action-submit"))).accepted).toBe(
      true,
    );
    expect(engine.states).toEqual(["expense", "Done"]);
    expect(t.log).toContain(`${REVIEW}: answered by alice`);
    expect(t.render()).not.toContain("approval");
    expect(t.render()).toContain("## Approved");
    expect(await t.run(REVIEW, "submit", { decision: "reject", comment: "late" })).toEqual({
      accepted: false,
      refusal: "gone",
    });
  });

  it("two submits in the same turn: the first wins, the other sender gets the refusal", async () => {
    const engine = await startExpense();
    const t = text(engine.slots);
    const ui = a2ui(engine.slots);
    await submitCollect(ui, COLLECT);
    ui.client.setValue(REVIEW, "/fields/decision", "approve");
    const [fromA2ui, fromText] = await Promise.all([
      ui.view.handleAction(ui.client.click(REVIEW, "action-submit")),
      t.run(REVIEW, "submit", { decision: "revise", comment: "lower it" }),
    ]);
    expect(fromA2ui.accepted).toBe(true);
    expect(fromText.accepted).toBe(false);
    expect(["stale", "gone", "not-writable"]).toContain(!fromText.accepted && fromText.refusal);
  });

  it("the addressee is enforced: an agent may neither draft nor approve", async () => {
    const engine = await startExpense();
    await form(engine, COLLECT).actions.submit?.run(expenseAnswer, alice);
    const review = form(engine, REVIEW);
    expect(await review.fields.decision?.set("approve", robot)).toMatchObject({
      refusal: "not-writable",
    });
    expect(await review.actions.submit?.run({ decision: "approve" }, robot)).toMatchObject({
      refusal: "not-writable",
    });
  });
});

describe("3. late joiner", () => {
  it("views attached later, in process and remote, render the same and can answer", async () => {
    const engine = await startExpense();
    const t1 = text(engine.slots);
    const a1 = a2ui(engine.slots);
    await submitCollect(a1, COLLECT);
    a1.client.setValue(REVIEW, "/fields/comment", "looks fine");

    const t3 = text(engine.slots, alice);
    const a3 = a2ui(engine.slots, bob);
    expect(t3.render()).toBe(t1.render());
    expect(surfacesOf(a3.client)).toBe(surfacesOf(a1.client));

    const r = await remote(engine.slots);
    const tr = text(r.slots, alice);
    const ar = a2ui(r.slots, alice);
    expect(tr.render()).toBe(t1.render());
    expect(surfacesOf(ar.client)).toBe(surfacesOf(a1.client));

    ar.client.setValue(REVIEW, "/fields/decision", "approve");
    await settle(); // the draft's round trip brings the version the surface submits with
    expect((await ar.view.handleAction(ar.client.click(REVIEW, "action-submit"))).accepted).toBe(
      true,
    );
    await settle();
    expect(engine.states).toEqual(["expense", "Done"]);
    expect(tr.render()).toBe(t1.render());
    expect(await tr.run(REVIEW, "submit")).toEqual({ accepted: false, refusal: "gone" });
    r.close();
  });
});

describe("4. stop and restart with the UI serialized", () => {
  it("one JSON string is enough to bring the same UI back", async () => {
    const first = await startExpense();
    const t1 = text(first.slots);
    const a1 = a2ui(first.slots);
    await submitCollect(a1, COLLECT);
    const textBefore = t1.render();
    const surfacesBefore = surfacesOf(a1.client);

    const snapshot: string = await first.stop();
    expect(typeof snapshot).toBe("string");

    const second = await restoreExpense(snapshot);
    expect(second.states).toEqual(["expense", "Review"]);
    const t2 = text(second.slots);
    const a2 = a2ui(second.slots);
    expect(t2.render()).toBe(textBefore);
    expect(surfacesOf(a2.client)).toBe(surfacesBefore);
    expect(form(second, REVIEW).status).toBe("open");

    a2.client.setValue(REVIEW, "/fields/decision", "approve");
    expect((await a2.view.handleAction(a2.client.click(REVIEW, "action-submit"))).accepted).toBe(
      true,
    );
    expect(second.states).toEqual(["expense", "Done"]);
    expect(second.get(DONE)?.blocks[0]?.text).toContain("## Approved");
    expect(await t1.run(REVIEW, "submit", { decision: "approve" })).toEqual({
      accepted: false,
      refusal: "gone",
    });
  });

  it("revise goes back to Collect, prefilled; survives a restart there, handlers rebound", async () => {
    const first = await startExpense();
    await form(first, COLLECT).actions.submit?.run(expenseAnswer, alice);
    await form(first, REVIEW).actions.submit?.run({ decision: "revise", comment: "receipt?" }, bob);
    const again = "exp-1/3/Collect/form";
    expect(form(first, again).default).toEqual(expenseAnswer);
    const second = await restoreExpense(await first.stop());
    const a = a2ui(second.slots);
    expect(a.client.get(again, "/fields")).toEqual(expenseAnswer);
    a.client.setValue(again, "/fields/amount", 40);
    expect((await a.view.handleAction(a.client.click(again, "action-submit"))).accepted).toBe(true);
    expect(second.get("exp-1/4/Review/review")?.blocks[0]?.text).toContain("40");
  });
});

describe("5. A2UI", () => {
  it("v0.9-shaped messages from the schema; action -> run; withdrawal -> deleteSurface", async () => {
    const engine = await startExpense();
    const ui = a2ui(engine.slots);
    await submitCollect(ui, COLLECT);
    const kinds = ui.view.messages.map((m) => Object.keys(m)[0]);
    expect(kinds.slice(0, 3)).toEqual(["createSurface", "updateComponents", "updateDataModel"]);
    expect(ui.view.messages).toContainEqual({ deleteSurface: { surfaceId: COLLECT } });

    const update = ui.view.messages.find(
      (m) => "updateComponents" in m && m.updateComponents.surfaceId === REVIEW,
    );
    const components = (update as { updateComponents: { components: Component[] } })
      .updateComponents.components;
    expect(components[0]?.id).toBe("root");
    const ids = new Set(components.map((c) => c.id));
    for (const c of components) {
      for (const child of (c.children as string[] | undefined) ?? [])
        expect(ids.has(child)).toBe(true);
      if (c.child) expect(ids.has(c.child as string)).toBe(true);
    }
    expect(components.find((c) => c.id === "field-decision")).toMatchObject({
      component: "ChoicePicker",
      options: [
        { label: "approve", value: "approve" },
        { label: "revise", value: "revise" },
        { label: "reject", value: "reject" },
      ],
      value: { path: "/fields/decision" },
    });
    expect(components.find((c) => c.id === "field-comment")).toMatchObject({
      component: "TextField",
      value: { path: "/fields/comment" },
    });
    expect(components.find((c) => c.id === "action-submit")).toMatchObject({
      component: "Button",
      enabled: { path: "/actions/submit/enabled" },
      action: { name: "submit", context: { version: { path: "/version" } } },
    });

    ui.client.setValue(REVIEW, "/fields/decision", "reject");
    ui.client.setValue(REVIEW, "/fields/comment", "no receipt");
    const version = engine.get(REVIEW)?.version;
    const action = ui.client.click(REVIEW, "action-submit");
    expect(action).toEqual({
      action: {
        surfaceId: REVIEW,
        name: "submit",
        sourceComponentId: "action-submit",
        context: { version },
      },
    });
    expect((await ui.view.handleAction(action)).accepted).toBe(true);
    expect(ui.view.messages).toContainEqual({ deleteSurface: { surfaceId: REVIEW } });
    expect(ui.client.surfaces.has("exp-1/3/Rejected/result")).toBe(true);
  });

  it("toPlatformA2ui gives system.a2ui's process() its messages and an onAction", async () => {
    const engine = await startExpense();
    const collect = form(engine, COLLECT);
    const { messages, onAction, subscribe } = toPlatformA2ui(collect, alice);
    const page = new A2uiClient(); // stands in for the platform's renderer
    for (const m of messages) page.apply(m);
    const off = subscribe((ms) => {
      for (const m of ms) page.apply(m);
    });
    for (const [k, v] of Object.entries(expenseAnswer)) await collect.fields[k]?.set(v, bob);
    expect(page.get(COLLECT, "/fields")).toEqual(expenseAnswer);
    expect(page.get(COLLECT, "/actions/submit/enabled")).toBe(true);
    expect((await onAction(page.click(COLLECT, "action-submit").action)).accepted).toBe(true);
    expect(engine.states).toEqual(["expense", "Review"]);
    off();
  });
});

describe("6. display-only progress", () => {
  it("a progress block updated three times shows in both views", async () => {
    let progress: ShowHandle | undefined;
    const upload = await Engine.start(
      {
        config: { key: "upload", transitions: [["", "*", "Upload"]], states: [{ key: "Upload" }] },
        states: {
          Upload: {
            enter(ctx) {
              progress = ctx.show("progress", [{ kind: "progress", text: "0%", value: 0 }]);
            },
          },
        },
      },
      "up-1",
      { now },
    );
    const address = "up-1/1/Upload/progress";
    const t = text(upload.slots);
    const ui = a2ui(upload.slots);
    for (const step of [1, 2, 3]) {
      progress?.update([{ kind: "progress", text: `${step * 33}%`, value: step * 0.33 }]);
      expect(t.render()).toContain(`${step * 33}%`);
      expect(ui.client.get(address, "/blocks/0/text")).toBe(`${step * 33}%`);
    }
    expect(t.render()).toBe(`${address} (v4)\n  [##########] 99%`);
    const forSurface = ui.view.messages.filter((m) => JSON.stringify(m).includes(address));
    expect(forSurface.map((m) => Object.keys(m)[0])).toEqual([
      "createSurface",
      "updateComponents",
      "updateDataModel",
      ...[1, 2, 3].flatMap(() => ["updateDataModel", "updateDataModel"]), // /version, /blocks
    ]);
    const root = ui.client.surfaces.get(address)?.components.root;
    expect(root?.children).toEqual(["block-0"]); // blocks only: no inputs, no buttons
  });
});

describe("7. drafts propagate to every render", () => {
  it("typing in A2UI shows in the text view and a remote view before any submit", async () => {
    const engine = await startExpense();
    const t = text(engine.slots);
    const ui = a2ui(engine.slots);
    const r = await remote(engine.slots);
    const tr = text(r.slots, carol);
    const ar = a2ui(r.slots, carol);

    ui.client.setValue(COLLECT, "/fields/title", "Taxi");
    expect(t.render()).toContain(`- Title (string) * = "Taxi"`);
    await settle();
    expect(tr.render()).toContain(`- Title (string) * = "Taxi"`);
    expect(ar.client.get(COLLECT, "/fields/title")).toBe("Taxi");
    expect(form(engine, COLLECT).status).toBe("open");
    expect(tr.render()).toBe(t.render());
  });

  it("two concurrent edits of one field end with the last one, everywhere", async () => {
    const engine = await startExpense();
    const t = text(engine.slots);
    const ui = a2ui(engine.slots);
    const r = await remote(engine.slots);
    const ar = a2ui(r.slots, carol);
    ui.client.setValue(COLLECT, "/fields/title", "Taxi");
    ar.client.setValue(COLLECT, "/fields/title", "Train"); // arrives after Taxi
    await settle();
    for (const c of [ui.client, ar.client]) expect(c.get(COLLECT, "/fields/title")).toBe("Train");
    expect(t.render()).toContain(`= "Train"`);
    expect(form(engine, COLLECT).fields.title?.value).toBe("Train");
    r.close();
  });
});

describe("8. restart mid-draft", () => {
  it("the typed values come back", async () => {
    const first = await startExpense();
    const t1 = text(first.slots);
    const a1 = a2ui(first.slots);
    a1.client.setValue(COLLECT, "/fields/title", "Hotel");
    a1.client.setValue(COLLECT, "/fields/amount", 120);
    const second = await restoreExpense(await first.stop());
    const t2 = text(second.slots);
    const a2 = a2ui(second.slots);
    expect(t2.render()).toBe(t1.render());
    expect(surfacesOf(a2.client)).toBe(surfacesOf(a1.client));
    expect(a2.client.get(COLLECT, "/fields")).toEqual({
      title: "Hotel",
      amount: 120,
      receipt: null,
    });
    a2.client.setValue(COLLECT, "/fields/receipt", "run:files/r.pdf");
    expect((await a2.view.handleAction(a2.client.click(COLLECT, "action-submit"))).accepted).toBe(
      true,
    );
    expect(second.states).toEqual(["expense", "Review"]);
  });
});

describe("9. enabled follows the rule; a refused run shows failed everywhere", () => {
  it("comment required unless approve", async () => {
    const engine = await startExpense();
    await form(engine, COLLECT).actions.submit?.run(expenseAnswer, alice);
    const t = text(engine.slots);
    const ui = a2ui(engine.slots);
    const r = await remote(engine.slots);
    const tr = text(r.slots, carol);
    const enabled = () => [
      engine.get(REVIEW)?.actions.submit?.enabled,
      ui.client.get(REVIEW, "/actions/submit/enabled"),
      r.slots.get(modelSlot, REVIEW)?.actions.submit?.enabled,
    ];
    expect(enabled()).toEqual([false, false, false]); // no decision yet

    ui.client.setValue(REVIEW, "/fields/decision", "reject");
    await settle();
    expect(enabled()).toEqual([false, false, false]);
    expect(ui.client.get(REVIEW, "/errors/comment")).toBe("comment is required unless approve");
    expect(() => ui.client.click(REVIEW, "action-submit")).toThrow("disabled");

    await t.set(REVIEW, "comment", "no receipt");
    await settle();
    expect(enabled()).toEqual([true, true, true]);
    await t.set(REVIEW, "comment", "");
    ui.client.setValue(REVIEW, "/fields/decision", "approve");
    await settle();
    expect(enabled()).toEqual([true, true, true]);

    // A run that is refused (here a CLI forcing a reject without a comment) shows `failed`.
    ui.client.setValue(REVIEW, "/fields/decision", "reject");
    await settle();
    const refused = await t.run(REVIEW, "submit");
    expect(refused).toEqual({
      accepted: false,
      refusal: "invalid",
      detail: "comment is required unless approve",
    });
    await settle();
    const reason = "invalid: comment is required unless approve";
    expect(t.render()).toContain(`> submit: Submit [disabled, failed: ${reason}]`);
    expect(tr.render()).toBe(t.render());
    expect(ui.client.get(REVIEW, "/actions/submit")).toMatchObject({
      status: "failed",
      error: reason,
    });

    // So is a refusal by addressee, sent from the remote side.
    const viaRemote = await r.slots
      .get(modelSlot, REVIEW)
      ?.actions.submit?.run({ comment: "x" }, robot);
    expect(viaRemote).toMatchObject({ refusal: "not-writable" });
    await settle();
    expect(ui.client.get(REVIEW, "/actions/submit/error")).toBe("not-writable: for person");
    expect(tr.render()).toContain("failed: not-writable: for person");
    r.close();
  });
});
