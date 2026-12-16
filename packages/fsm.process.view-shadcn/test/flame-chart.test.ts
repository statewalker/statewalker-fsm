// The timeline's labels and zoom window (the flame chart): a label is fitted to the visible part
// of its bar, so neighbours never overlap; the zoom window stays within the run's span.
import { describe, expect, it } from "vitest";
import {
  axisTicks,
  fitLabel,
  formatDuration,
  layoutLabels,
  panned,
  placeTicks,
  shareOf,
  zoomed,
} from "../src/debugger/flame-chart.tsx";

describe("the flame chart's labels", () => {
  it("are whole when they fit, cut with an ellipsis when four characters fit, else left out", () => {
    // 10 px font: about 6 viewBox units a character
    expect(fitLabel("Gather", 60, 10)).toBe("Gather");
    expect(fitLabel("DocSection", 30, 10)).toBe("DocS…");
    expect(fitLabel("DocSection", 20, 10)).toBe("");
    expect(fitLabel("Draft", 0, 10)).toBe("");
  });
});

describe("the flame chart's labels on a row", () => {
  const slot = (key: string, x: number, width: number, text = key) => ({ key, text, x, width });

  it("fits each label to its bar when it can", () => {
    const out = layoutLabels([slot("Gather", 0, 60), slot("DocSection", 60, 36)], 10);
    expect([...out]).toEqual([
      ["Gather", "Gather"],
      ["DocSection", "DocS…"],
    ]);
  });

  it("lets a tiny bar's label run past its end, and keeps the earlier label where two overlap", () => {
    // Draft's bar is 4 units: its label runs past it at its shortest ("Dra…", 24 units)…
    const out = layoutLabels([slot("Draft", 0, 4), slot("Check", 6, 4), slot("Stuck", 40, 30)], 10);
    // …so Check's, which would start over it, is left out; Stuck, past it, fits its bar.
    expect([...out]).toEqual([
      ["Draft", "Dra…"],
      ["Stuck", "Stu…"],
    ]);
  });

  it("lays labels out left to right, whatever order the bars come in", () => {
    const out = layoutLabels([slot("B", 100, 50), slot("A", 0, 50)], 10);
    expect([...out.keys()]).toEqual(["A", "B"]);
  });
});

describe("the flame chart's zoom window", () => {
  const full = { from: 0, to: 1 };
  it("zooms around the share it is given, and never past the run's span", () => {
    expect(zoomed(full, 0.5, 0.5)).toEqual({ from: 0.25, to: 0.75 });
    expect(zoomed(full, 0.5, 0)).toEqual({ from: 0, to: 0.5 });
    expect(zoomed({ from: 0.25, to: 0.75 }, 4, 0.5)).toEqual(full);
    const deep = zoomed(full, 1e-6, 1);
    expect(deep.to).toBe(1);
    expect(deep.to - deep.from).toBeCloseTo(1 / 64);
  });

  it("pans by a share of its own span, within the run's span", () => {
    expect(panned({ from: 0.25, to: 0.75 }, 0.5)).toEqual({ from: 0.5, to: 1 });
    expect(panned({ from: 0.25, to: 0.75 }, -2)).toEqual({ from: 0, to: 0.5 });
    expect(panned(full, 0.3)).toEqual(full);
  });
});

describe("the flame chart's scales", () => {
  // events at 0, 10, 1000 and 1010 ms: two quick pairs, a long wait between them
  const events = [0, 10, 1000, 1010];

  it("in real time, place a time by its offset in the span", () => {
    expect(shareOf(505, "time", 0, 1010, events)).toBeCloseTo(0.5);
    expect(shareOf(10, "time", 0, 1010, events)).toBeCloseTo(0.0099, 3);
  });

  it("in events, put every two neighbouring events the same distance apart", () => {
    const at = events.map((t) => shareOf(t, "events", 0, 1010, events));
    expect(at).toEqual([0, 1 / 3, 2 / 3, 1]);
    // between two events, a time is placed by its share of that gap
    expect(shareOf(505, "events", 0, 1010, events)).toBeCloseTo(0.5);
  });

  it("tick the window in round durations, or in event numbers", () => {
    const time = axisTicks("time", { from: 0, to: 1 }, 0, 1010, events, 5);
    expect(time.map((t) => t.label)).toEqual([
      "0 ms",
      "200 ms",
      "400 ms",
      "600 ms",
      "800 ms",
      "1 s",
    ]);
    const steps = axisTicks("events", { from: 0, to: 1 }, 0, 1010, events, 5);
    expect(steps.map((t) => t.label)).toEqual(["#0", "#1", "#2", "#3"]);
  });

  it("write durations as ms, seconds or minutes", () => {
    expect(formatDuration(250)).toBe("250 ms");
    expect(formatDuration(1500)).toBe("1.5 s");
    expect(formatDuration(12_500)).toBe("12.5 s");
    expect(formatDuration(185_000)).toBe("3:05");
  });
});

describe("placeTicks", () => {
  const w = 9 * 0.6; // a 9 px label's character width
  it("starts a tick's label at its tick, and ends it there near the right edge", () => {
    const out = placeTicks(
      [
        { x: 10, label: "0 ms" },
        { x: 95, label: "1:40" },
      ],
      100,
      9,
    );
    expect(out.map((t) => t.anchor)).toEqual(["start", "end"]);
    expect(out[0].x).toBe(13);
    expect(out[1].x).toBe(92);
  });
  it("leaves out a label that would print over the one before it", () => {
    // "366:40" starts after its tick (300 + 3) and reaches 303 + 6w; "400:00" at 330 must end at
    // its tick near the right edge, so it would start at 327 - 6w, over the label before it
    const out = placeTicks(
      [
        { x: 300, label: "366:40" },
        { x: 330, label: "400:00" },
      ],
      340,
      9,
    );
    expect(303 + 6 * w).toBeGreaterThan(327 - 6 * w);
    expect(out).toEqual([{ x: 303, label: "366:40", anchor: "start" }]);
  });
});
