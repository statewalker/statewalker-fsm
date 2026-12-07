import { Slots } from "@statewalker/shared-slots";
import { describe, expect, it } from "vitest";
import type { Component } from "../src/a2ui-protocol.ts";
import { intentCommandKey, mirrorStateData, stateDataSlot } from "../src/adapter.ts";
import { approvalSchema, questionsSchema } from "../src/expense.ts";
import { RemoteStateData, serveStateData } from "../src/remote.ts";
import { TextView } from "../src/text-view.ts";
import {
  a2ui,
  alice,
  bob,
  expenseAnswer,
  restoreExpense,
  robot,
  settle,
  startExpense,
  submitCollect,
  surfacesOf,
  text,
} from "./support.ts";

const COLLECT = "exp-1/1/Collect/form";
const REVIEW = "exp-1/2/Review/review";
const DONE = "exp-1/3/Done/result";

describe("1. declare: requests are declared by the process, as data", () => {
  it("the engine and the slot hold plain JSON requests", async () => {
    const { engine, slots } = await startExpense();
    const form = engine.get(COLLECT);
    expect(form?.request).toMatchObject({
      id: "questions",
      kind: "questions",
      status: "open",
      schema: questionsSchema,
    });
    expect(JSON.parse(JSON.stringify(form))).toEqual(form);
    expect(slots.get(stateDataSlot, COLLECT)?.data).toBe(form);

    expect((await slots.get(stateDataSlot, COLLECT)?.answer(expenseAnswer, alice))?.accepted).toBe(
      true,
    );
    const review = engine.get(REVIEW);
    expect(review?.request).toMatchObject({
      kind: "approval",
      schema: approvalSchema,
      addressee: { kind: "person" },
    });
    expect(review?.blocks[0]?.text).toContain("**Lunch**: 42");
  });

  it("an intent is a command declaration whose call performs the write; withdrawn on exit", async () => {
    const { engine, commands, registry } = await startExpense();
    const key = intentCommandKey(COLLECT, "cancel");
    const decl = registry.get(key);
    expect(decl?.label).toBe("Cancel the expense");
    const result = await commands.call(decl as never, { input: { reason: "duplicate" }, by: alice })
      .promise;
    expect(result).toEqual({ accepted: true, version: 2 });
    expect(engine.states).toEqual(["expense", "Rejected"]);
    expect(registry.get(key)).toBeUndefined();
  });
});

describe("2. many places at once", () => {
  it("text and A2UI views show the request; A2UI answers; a second answer is refused", async () => {
    const { engine, slots } = await startExpense();
    const t = text(slots);
    const { view, client } = a2ui(slots);
    await settle();
    expect(t.render()).toContain(`? questions "Describe the expense" [open]`);
    expect(client.surfaces.has(COLLECT)).toBe(true);

    expect(await submitCollect(view, client, COLLECT)).toEqual({ accepted: true, version: 2 });
    expect(t.log).toContain(`${COLLECT}: answered by alice`);
    expect(t.render()).toContain(`? approval "Approve this expense?" [open] for person`);
    expect(client.surfaces.has(COLLECT)).toBe(false);
    expect(client.surfaces.has(REVIEW)).toBe(true);

    // A cross-field rule the schema cannot carry: refused as invalid, shown on the surface.
    client.setValue(REVIEW, "/answer/decision", "reject");
    expect(await view.handleAction(client.click(REVIEW, "submit"))).toMatchObject({
      refusal: "invalid",
    });
    await settle();
    expect(client.get(REVIEW, "/error")).toBe("invalid");

    client.setValue(REVIEW, "/answer/decision", "approve");
    expect((await view.handleAction(client.click(REVIEW, "submit"))).accepted).toBe(true);
    await settle();
    expect(engine.states).toEqual(["expense", "Done"]);
    expect(t.log).toContain(`${REVIEW}: answered by alice`);
    expect(t.render()).not.toContain("approval");
    expect(t.render()).toContain("## Approved");

    const second = await t.answer(REVIEW, { decision: "reject", comment: "too late" });
    expect(second).toEqual({ accepted: false, refusal: "gone" });
  });

  it("two answers in the same tick: the first wins, the other sender sees the refusal", async () => {
    const { slots } = await startExpense();
    const t = text(slots);
    const { view, client } = a2ui(slots);
    await settle();
    await submitCollect(view, client, COLLECT);
    client.setValue(REVIEW, "/answer/decision", "approve");
    const [fromA2ui, fromText] = await Promise.all([
      view.handleAction(client.click(REVIEW, "submit")),
      t.answer(REVIEW, { decision: "revise", comment: "lower it" }),
    ]);
    expect(fromA2ui.accepted).toBe(true);
    // The text view wrote on the version it showed: refused as stale, or gone once Review exited.
    expect(fromText.accepted).toBe(false);
    expect(["stale", "gone"]).toContain(!fromText.accepted && fromText.refusal);
  });

  it("the addressee is enforced: an agent may not approve", async () => {
    const { slots } = await startExpense();
    await slots.get(stateDataSlot, COLLECT)?.answer(expenseAnswer, alice);
    const r = await slots.get(stateDataSlot, REVIEW)?.answer({ decision: "approve" }, robot);
    expect(r).toMatchObject({ accepted: false, refusal: "not-writable" });
  });
});

describe("3. late joiner", () => {
  it("views attached after the request opened (in process and over a MessageChannel) render the same", async () => {
    const { engine, slots } = await startExpense();
    const t1 = text(slots);
    const a1 = a2ui(slots);
    await settle();
    await submitCollect(a1.view, a1.client, COLLECT);

    const t3 = text(slots, alice);
    const a3 = a2ui(slots, bob);
    await settle();
    expect(t3.render()).toBe(t1.render());
    expect(surfacesOf(a3.client)).toBe(surfacesOf(a1.client));

    // Remote: the protocol feeds a slot on the other side; the same views attach to it.
    const channel = new MessageChannel();
    const stop = serveStateData(engine, channel.port1);
    const remote = new RemoteStateData(channel.port2);
    await remote.ready;
    const remoteSlots = new Slots();
    mirrorStateData(remote, remoteSlots);
    const tr = new TextView(remoteSlots, alice);
    const ar = a2ui(remoteSlots, alice);
    await settle();
    expect(tr.render()).toBe(t1.render());
    expect(surfacesOf(ar.client)).toBe(surfacesOf(a1.client));

    ar.client.setValue(REVIEW, "/answer/decision", "approve");
    expect((await ar.view.handleAction(ar.client.click(REVIEW, "submit"))).accepted).toBe(true);
    await settle();
    expect(engine.states).toEqual(["expense", "Done"]);
    expect(tr.render()).toBe(t1.render());
    expect(await tr.answer(REVIEW, { decision: "approve" })).toEqual({
      accepted: false,
      refusal: "gone",
    });
    stop();
    remote.close();
  });
});

describe("4. stop and restart with the UI serialized", () => {
  it("one JSON string is enough to bring the same UI back", async () => {
    const first = await startExpense();
    const t1 = text(first.slots);
    const a1 = a2ui(first.slots);
    await settle();
    await submitCollect(a1.view, a1.client, COLLECT);
    const textBefore = t1.render();
    const surfacesBefore = surfacesOf(a1.client);

    const snapshot: string = await first.engine.stop();
    expect(typeof snapshot).toBe("string");
    first.unmirror();

    const second = await restoreExpense(snapshot);
    expect(second.engine.states).toEqual(["expense", "Review"]);
    const t2 = text(second.slots);
    const a2 = a2ui(second.slots);
    await settle();
    expect(t2.render()).toBe(textBefore);
    expect(surfacesOf(a2.client)).toBe(surfacesBefore);
    expect(second.engine.get(REVIEW)?.request?.status).toBe("open");

    a2.client.setValue(REVIEW, "/answer/decision", "approve");
    expect((await a2.view.handleAction(a2.client.click(REVIEW, "submit"))).accepted).toBe(true);
    await settle();
    expect(second.engine.states).toEqual(["expense", "Done"]);
    expect(second.engine.get(DONE)?.blocks[0]?.text).toContain("## Approved");
    // The old engine is stopped: its views' writes are refused.
    expect(await t1.answer(REVIEW, { decision: "approve" })).toEqual({
      accepted: false,
      refusal: "gone",
    });
  });

  it("revise goes back to Collect, prefilled; survives a restart there too", async () => {
    const first = await startExpense();
    await first.slots.get(stateDataSlot, COLLECT)?.answer(expenseAnswer, alice);
    await first.slots
      .get(stateDataSlot, REVIEW)
      ?.answer({ decision: "revise", comment: "receipt?" }, bob);
    const again = "exp-1/3/Collect/form";
    expect(first.engine.get(again)?.request?.default).toEqual(expenseAnswer);
    const second = await restoreExpense(await first.engine.stop());
    const a = a2ui(second.slots);
    await settle();
    expect(a.client.get(again, "/answer")).toEqual(expenseAnswer);
    a.client.setValue(again, "/answer/amount", 40);
    expect((await a.view.handleAction(a.client.click(again, "submit"))).accepted).toBe(true);
    expect(second.engine.get("exp-1/4/Review/review")?.blocks[0]?.text).toContain("40");
  });
});

describe("5. A2UI", () => {
  it("v0.9-shaped messages generated from the schema; action -> answer; withdrawal -> deleteSurface", async () => {
    const { slots } = await startExpense();
    const { view, client } = a2ui(slots);
    await settle();
    await submitCollect(view, client, COLLECT);
    const kinds = view.messages.map((m) => Object.keys(m)[0]);
    expect(kinds.slice(0, 3)).toEqual(["createSurface", "updateComponents", "updateDataModel"]);
    expect(view.messages).toContainEqual({ deleteSurface: { surfaceId: COLLECT } });

    const update = view.messages.find(
      (m) => "updateComponents" in m && m.updateComponents.surfaceId === REVIEW,
    );
    const components = (update as { updateComponents: { components: Component[] } })
      .updateComponents.components;
    expect(components[0]?.id).toBe("root");
    const ids = new Set(components.map((c) => c.id));
    for (const c of components) {
      for (const child of (c.children as string[] | undefined) ?? [])
        expect(ids.has(child)).toBe(true);
      if (c.child) expect(typeof c.child).toBe("string");
    }
    expect(components.find((c) => c.id === "field-decision")).toMatchObject({
      component: "ChoicePicker",
      options: [
        { label: "approve", value: "approve" },
        { label: "revise", value: "revise" },
        { label: "reject", value: "reject" },
      ],
      value: { path: "/answer/decision" },
    });
    expect(components.find((c) => c.id === "field-comment")).toMatchObject({
      component: "TextField",
      value: { path: "/answer/comment" },
    });

    client.setValue(REVIEW, "/answer/decision", "reject");
    client.setValue(REVIEW, "/answer/comment", "no receipt");
    const action = client.click(REVIEW, "submit");
    expect(action).toEqual({
      action: {
        surfaceId: REVIEW,
        name: "answer",
        sourceComponentId: "submit",
        context: { value: { decision: "reject", comment: "no receipt" } },
      },
    });
    expect((await view.handleAction(action)).accepted).toBe(true);
    await settle();
    expect(view.messages).toContainEqual({ deleteSurface: { surfaceId: REVIEW } });
    expect(client.surfaces.has(REVIEW)).toBe(false);
    expect(client.surfaces.has("exp-1/3/Rejected/result")).toBe(true);
  });
});
