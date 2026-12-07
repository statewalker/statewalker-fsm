import { describe, expect, it } from "vitest";
import { A2uiView } from "../src/a2ui-view.ts";
import { TextView } from "../src/text-view.ts";
import { startWithViews, toReview } from "./support.ts";

describe("3. late joiner", () => {
  it("a view attached after the request opened shows it, identical to the others", async () => {
    const { slots, engine, text, a2ui } = await startWithViews();
    await toReview(engine, text);

    const lateText = new TextView(slots);
    const lateA2ui = new A2uiView(slots);
    expect(lateText.screen()).toBe(text.screen());
    expect(lateText.screen()).toContain("? expense/Review#1/approval");
    expect(lateA2ui.surfaces()).toEqual(a2ui.surfaces());
    // It never saw Collect's surfaces, so its messages are only the open ones.
    expect(lateA2ui.messages.some((m) => "deleteSurface" in m)).toBe(false);
  });
});
