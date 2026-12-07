import { Slots } from "@statewalker/shared-slots";
import { describe, expect, it } from "vitest";
import { A2uiView } from "../src/a2ui-view.ts";
import { SlotsEngine } from "../src/engine.ts";
import { expenseProcess } from "../src/expense.ts";
import { TextView } from "../src/text-view.ts";
import { press, startWithViews, surface, toReview } from "./support.ts";

describe("4. stop and restart with the UI serialized", () => {
  it("one JSON string brings back the same UI, still answerable", async () => {
    const { engine, text, a2ui } = await startWithViews();
    await toReview(engine, text);
    const before = { text: text.screen(), a2ui: a2ui.surfaces() };

    const json = await engine.snapshot();
    await engine.stop();
    expect(text.screen()).toBe(""); // the stopped engine withdrew everything
    expect(typeof json).toBe("string");
    expect(json).not.toMatch(/"(answer|decline|address)":/); // declarations only
    expect(JSON.stringify(JSON.parse(json))).toBe(json);

    // A new bus, a new engine, fresh views: nothing shared with the old run but the string.
    const slots = new Slots();
    const restarted = await SlotsEngine.restore(expenseProcess, slots, json);
    const text2 = new TextView(slots);
    const a2ui2 = new A2uiView(slots);
    expect(restarted.stateKey).toBe("Review");
    expect(text2.screen()).toBe(before.text);
    expect(a2ui2.surfaces()).toEqual(before.a2ui);

    const s = surface(a2ui2, "expense/Review#1/approval");
    expect(a2ui2.handleAction(press(s, "submit", { decision: "approve" }))).toEqual({ ok: true });
    await restarted.idle();
    expect(restarted.stateKey).toBe("Done");
    expect(text2.screen()).toContain("## Approved");
  });
});
