import { describe, expect, it } from "vitest";
import { press, startWithViews, surface } from "./support.ts";

describe("5. A2UI", () => {
  it("generates v0.9-shaped messages from the request schema", async () => {
    const { a2ui } = await startWithViews();
    const id = "expense/Collect#1/questions";
    const forRequest = a2ui.messages.filter((m) => JSON.stringify(m).includes(`"${id}"`));
    expect(forRequest.map((m) => Object.keys(m)[0])).toEqual([
      "createSurface",
      "updateComponents",
      "updateDataModel",
    ]);
    expect(forRequest[0]).toEqual({
      createSurface: { surfaceId: id, slot: "requests", title: "Describe the expense" },
    });
    const s = surface(a2ui, id);
    const root = s.components.find((c) => c.id === "root");
    expect(root).toMatchObject({ component: "Column" });
    // Flat list: every child id names a component of the list.
    const ids = new Set(s.components.map((c) => c.id));
    for (const c of s.components) {
      for (const child of (c.children as string[] | undefined) ?? [])
        expect(ids.has(child)).toBe(true);
    }
    expect(s.components.find((c) => c.id === "field-amount")).toMatchObject({
      component: "TextField",
      value: { path: "/amount" },
      textFieldType: "number",
    });
    expect(s.components.find((c) => c.id === "field-receipt")).toMatchObject({
      textFieldType: "url",
    });
  });

  it("enum fields become a ChoicePicker; an action becomes the answer; withdrawal deletes the surface", async () => {
    const { engine, text, a2ui } = await startWithViews();
    const collect = surface(a2ui, "expense/Collect#1/questions");
    // The client's TextField gives strings: the view reads them back as the schema's types.
    const result = a2ui.handleAction(
      press(collect, "submit", { title: "Taxi", amount: "42.5", receipt: "run:files/r.pdf" }),
    );
    expect(result).toEqual({ ok: true });
    await engine.idle();
    expect(a2ui.messages).toContainEqual({
      deleteSurface: { surfaceId: "expense/Collect#1/questions" },
    });
    expect(text.screen()).toContain("| Taxi | 42.5 | run:files/r.pdf |");

    const review = surface(a2ui, "expense/Review#1/approval");
    expect(review.components.find((c) => c.id === "field-decision")).toMatchObject({
      component: "ChoicePicker",
      value: { path: "/decision" },
    });
    expect(a2ui.handleAction(press(review, "decline", { _reason: "not mine" }))).toEqual({
      ok: false,
      reason: "an approval cannot be declined; answer reject instead",
    });
    a2ui.handleAction(press(review, "submit", { decision: "reject", comment: "personal trip" }));
    await engine.idle();
    expect(engine.stateKey).toBe("Rejected");
    expect(text.screen()).toContain("## Rejected: personal trip");
  });

  it("decline of the questions request ends in Rejected", async () => {
    const { engine, a2ui, text } = await startWithViews();
    const collect = surface(a2ui, "expense/Collect#1/questions");
    expect(a2ui.handleAction(press(collect, "decline", { _reason: "duplicate" }))).toEqual({
      ok: true,
    });
    await engine.idle();
    expect(engine.stateKey).toBe("Rejected");
    expect(text.screen()).toContain("Declined: duplicate");
  });
});
