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
    ["C", "retry", "A"],
    ["B", "abort", ""],
    ["C", "done", ""],
  ],
  children: [leaf("A"), leaf("B"), leaf("C")],
};

describe("layoutChart", () => {
  const lay = layoutChart(flow, () => true);
  const edge = (from: string, to: string) => lay.edges.find((e) => e.from === from && e.to === to);
  const [a, , c] = lay.children;
  const columnLeft = a.x;
  const columnRight = a.x + a.w;

  it("stacks the children top to bottom in declaration order", () => {
    expect(lay.children.map((l) => l.node.key)).toEqual(["A", "B", "C"]);
    expect(lay.children.every((l, i, all) => i === 0 || l.y > all[i - 1].y)).toBe(true);
  });

  it("draws transitions to the next sibling and the last exit as straight arrows down the column", () => {
    expect(edge("A", "B")?.kind).toBe("next");
    expect(edge("C", "")?.kind).toBe("exit");
    expect(edge("A", "B")?.points.every((p) => p.x === edge("A", "B")?.points[0].x)).toBe(true);
  });

  it("routes shortcuts (to a later sibling or an early exit) on the right of the column", () => {
    for (const e of [edge("A", "C"), edge("B", "")]) {
      expect(e?.kind).toBe("shortcut");
      expect(Math.max(...(e?.points.map((p) => p.x) ?? []))).toBeGreaterThan(columnRight);
    }
  });

  it("routes back links on the left of the column, into the left side of the target", () => {
    const e = edge("C", "A");
    expect(e?.kind).toBe("back");
    expect(Math.min(...(e?.points.map((p) => p.x) ?? []))).toBeLessThan(columnLeft);
    expect(e?.points.at(-1)).toMatchObject({ x: a.x });
    expect(e?.points[0]).toMatchObject({ x: c.x });
  });

  it("gives every shortcut its own lane, the shorter span inside", () => {
    const lanes = [edge("A", "C"), edge("B", "")].map((e) => e?.points[1].x ?? 0);
    expect(new Set(lanes).size).toBe(2);
    expect(lanes[0]).toBeLessThan(lanes[1]); // equal spans (2 and 2) keep declaration order
  });

  it("collapses a composite the predicate does not expand", () => {
    const outer: ProcessNode = { key: "R", label: "R", transitions: [["", "*", "P"]], children: [flow] };
    const l = layoutChart(outer, (n) => n.key === "R");
    expect(l.children[0].collapsed).toBe(true);
    expect(l.children[0].children).toEqual([]);
  });
});
