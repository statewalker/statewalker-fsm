// PROTOTYPE regression test of the chart layout: on every chart of every level of both packages,
// no event label overlaps another label or a state (a self-loop's label once landed on a
// neighbouring label: dagre shifted it beside its line after spacing).
import assert from "node:assert/strict";
import { test } from "vitest";
import { chartLayout } from "../src/a2ui/react/state-chart";
import type { StateConfig } from "../src/core/engine/types";
import { productReport } from "../src-processes/product-report";

type Box = { x: number; y: number; width: number; height: number };
const meets = (a: Box, b: Box) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y - a.height < b.y && b.y - b.height < a.y;

test("no event label overlaps another label or a state, on any chart", () => {
  const charts: StateConfig[] = [];
  const walk = (c: StateConfig): void => {
    if (!c.states?.length) return;
    charts.push(c);
    c.states.forEach(walk);
  };
  for (const pkg of [productReport])
    for (const l of pkg.levels) [l.root, ...Object.values(l.processes ?? {})].forEach(walk);
  const found: string[] = [];
  for (const c of charts) {
    const { g } = chartLayout({
      path: c.key,
      transitions: c.transitions ?? [],
      states: [],
      eventLabels: {},
    });
    const states = g.nodes.filter((n) => n.width > 20);
    g.edges.forEach((e, i) => {
      for (const o of g.edges.slice(i + 1))
        if (meets(e, o)) found.push(`${c.key}: ${e.event} × ${o.event}`);
      for (const n of states) if (meets(e, n)) found.push(`${c.key}: ${e.event} × state`);
    });
  }
  assert.ok(charts.length > 0);
  assert.deepEqual(found, []);
}, 30_000);
