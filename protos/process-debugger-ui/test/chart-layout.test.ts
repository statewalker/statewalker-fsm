import { describe, expect, it } from "vitest";
import { layoutChart } from "@/chart/layout";
import type { ProcessNode } from "@/process/model";

const leaf = (key: string): ProcessNode => ({ key, label: key });
const flow: ProcessNode = {
  key: "P",
  label: "P",
  transitions: [
    ["", "*", "A"],
    ["A", "ok", "B"],
    ["A", "skip", "C"],
    ["B", "ok", "C"],
    ["B", "fast", "C"],
    ["B", "faster", "C"],
    ["C", "retry", "A"],
    ["B", "abort", ""],
    ["C", "done", ""],
  ],
  children: [leaf("A"), leaf("B"), leaf("C")],
};

describe("layoutChart", () => {
  const lay = layoutChart(flow, () => true);
  const edge = (from: string, to: string) => lay.edges.find((e) => e.from === from && e.to === to);
  const [a, b, c] = lay.children;
  const rowTop = Math.min(...lay.children.map((l) => l.y));
  const rowBottom = Math.max(...lay.children.map((l) => l.y + l.h));

  it("lines the children up left to right in declaration order, on one axis", () => {
    expect(lay.children.map((l) => l.node.key)).toEqual(["A", "B", "C"]);
    expect(lay.children.every((l, i, all) => i === 0 || l.x > all[i - 1].x + all[i - 1].w)).toBe(
      true,
    );
    expect(new Set(lay.children.map((l) => l.y + l.h / 2)).size).toBe(1);
  });

  it("draws transitions to the next sibling and the last exit as straight arrows right", () => {
    expect(edge("A", "B")?.kind).toBe("next");
    expect(edge("C", "")?.kind).toBe("exit");
    const pts = edge("A", "B")?.points ?? [];
    expect(pts.every((p) => p.y === pts[0].y)).toBe(true);
    expect(pts.at(-1)?.x).toBeGreaterThan(pts[0].x);
  });

  it("gives the events from one state to the same target one arrow, labelled with their number", () => {
    const e = edge("B", "C");
    expect(e?.events).toEqual(["ok", "fast", "faster"]);
    expect(e?.label.text).toBe("3 events");
    expect(edge("A", "B")?.label.text).toBe("ok");
    expect(edge("", "A")?.label.text).toBe("");
  });

  it("widens a gap to fit the label of the arrow across it", () => {
    expect(c.x - (b.x + b.w)).toBeGreaterThanOrEqual(edge("B", "C")?.label.w ?? 0);
  });

  it("routes shortcuts (to a later sibling or an early exit) in lanes above the row", () => {
    for (const e of [edge("A", "C"), edge("B", "")]) {
      expect(e?.kind).toBe("shortcut");
      expect(Math.min(...(e?.points.map((p) => p.y) ?? []))).toBeLessThan(rowTop);
    }
  });

  it("routes back links in lanes below the row, into the bottom of the target", () => {
    const e = edge("C", "A");
    expect(e?.kind).toBe("back");
    expect(Math.max(...(e?.points.map((p) => p.y) ?? []))).toBeGreaterThan(rowBottom);
    expect(e?.points[0]).toMatchObject({ y: c.y + c.h });
    expect(e?.points.at(-1)).toMatchObject({ y: a.y + a.h });
  });

  it("gives every shortcut its own lane, the shorter span inside", () => {
    const lanes = [edge("A", "C"), edge("B", "")].map((e) => e?.points[1].y ?? 0);
    expect(new Set(lanes).size).toBe(2);
    expect(lanes[0]).toBeGreaterThan(lanes[1]); // equal spans (2 and 2) keep declaration order, the first nearer the row
  });

  it("collapses a composite the predicate does not expand", () => {
    const outer: ProcessNode = {
      key: "R",
      label: "R",
      transitions: [["", "*", "P"]],
      children: [flow],
    };
    const l = layoutChart(outer, (n) => n.key === "R");
    expect(l.children[0].collapsed).toBe(true);
    expect(l.children[0].children).toEqual([]);
  });
});
