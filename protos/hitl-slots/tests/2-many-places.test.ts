import { describe, expect, it } from "vitest";
import { type RequestElement, uiElementsSlot } from "../src/elements.ts";
import { press, startWithViews, surface, toReview } from "./support.ts";

const approval = "expense/Review#1/approval";

describe("2. many places at once", () => {
  it("a text view and an A2UI view show the request; the A2UI view answers; a second answer is refused", async () => {
    const { slots, engine, text, a2ui } = await startWithViews();
    await toReview(engine, text);

    expect(text.screen()).toContain(`? ${approval} (approval for person)`);
    expect(text.screen()).toContain("decision*: approve | revise | reject");
    const s = surface(a2ui, approval);
    expect(s.slot).toBe("requests");

    // A view holding the element (as a renderer would) tries again after the answer.
    const held = slots.get(uiElementsSlot, approval) as RequestElement;

    // The comment rule is checked by the state: refused, still open.
    expect(a2ui.handleAction(press(s, "submit", { decision: "reject" }))).toEqual({
      ok: false,
      reason: "comment is required unless approve",
    });
    expect(a2ui.handleAction(press(s, "submit", { decision: "approve" }))).toEqual({ ok: true });
    await engine.idle();
    expect(engine.stateKey).toBe("Done");

    expect(text.log).toContain(`- withdrawn ${approval}`);
    expect(text.screen()).not.toContain(approval);
    expect(a2ui.messages).toContainEqual({ deleteSurface: { surfaceId: approval } });

    // Second answers: through the text view (looks the address up), and through a stale reference.
    expect(text.answer(approval, { decision: "reject", comment: "no" })).toEqual({
      ok: false,
      reason: `${approval} is not an open request`,
    });
    expect(text.log.at(-1)).toBe(`! refused ${approval}: ${approval} is not an open request`);
    expect(held.answer({ decision: "reject", comment: "no" })).toEqual({
      ok: false,
      reason: `${approval} is already answered`,
    });
    expect(engine.stateKey).toBe("Done");
  });

  it("the request is addressed to persons: an agent's answer is refused", async () => {
    const { slots, engine, text } = await startWithViews();
    await toReview(engine, text);
    const el = slots.get(uiElementsSlot, approval) as RequestElement;
    expect(el.answer({ decision: "approve" }, { kind: "agent" })).toEqual({
      ok: false,
      reason: `${approval} is for answerers of kind person`,
    });
  });

  it("revise goes back to Collect, prefilled, under a new address", async () => {
    const { engine, text, a2ui } = await startWithViews();
    await toReview(engine, text);
    const s = surface(a2ui, approval);
    a2ui.handleAction(press(s, "submit", { decision: "revise", comment: "amount?" }));
    await engine.idle();
    expect(engine.stateKey).toBe("Collect");
    const again = surface(a2ui, "expense/Collect#2/questions");
    expect(again.data).toEqual({ title: "Taxi", amount: 42.5, receipt: "run:files/receipt-1.pdf" });
    expect(text.screen()).toContain("amount*: number [42.5]");
    // An answer to the first visit's request cannot land on the second.
    expect(text.answer("expense/Collect#1/questions", {}).ok).toBe(false);
  });
});
