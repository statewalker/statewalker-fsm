// PROTOTYPE layout of a nested state chart, the look of variant D drawn as SVG. Every composite
// stacks its children top to bottom in declaration order (the main flow). Its transitions are
// classified by where they go:
//   next      to the next sibling           a straight arrow down the gap between them
//   shortcut  to a later sibling or the exit  routed in a lane on the RIGHT of the column
//   back      to an earlier sibling or itself routed in a lane on the LEFT of the column
// Each shortcut and back link has its own lane; shorter spans take the inner lanes.

import type { ProcessNode } from "@/process/model";

export const LEAF_W = 184;
export const LEAF_H = 50;
const GAP = 34;
const PAD = 12;
const HEAD = 26;
const INIT_H = 26;
const FINAL_H = 30;
export const LANE = 16;

export type EdgeKind = "initial" | "next" | "shortcut" | "back" | "exit";

export interface Point {
  x: number;
  y: number;
}

export interface LEdge {
  kind: EdgeKind;
  from: string;
  /** "" = the composite's final point */
  to: string;
  events: string[];
  points: Point[];
  /** where the label goes; `vertical` labels run along a lane */
  label: Point & { vertical?: boolean };
}

export interface LNode {
  node: ProcessNode;
  x: number;
  y: number;
  w: number;
  h: number;
  collapsed: boolean;
  children: LNode[];
  edges: LEdge[];
  /** the initial dot and final ring of an expanded composite (relative to it) */
  initial?: Point;
  final?: Point;
}

/** Lays out `node`; `expanded(n)` says whether a composite shows its children. */
export function layoutChart(node: ProcessNode, expanded: (n: ProcessNode) => boolean): LNode {
  const kids = node.children ?? [];
  if (!kids.length || !expanded(node)) return { node, x: 0, y: 0, w: LEAF_W, h: LEAF_H, collapsed: kids.length > 0, children: [], edges: [] };

  const laid = kids.map((k) => layoutChart(k, expanded));
  const idx = new Map(kids.map((k, i) => [k.key, i]));

  // group the transitions by (from, to) and classify them
  const groups = new Map<string, { kind: EdgeKind; from: string; to: string; events: string[] }>();
  for (const [from, event, to] of node.transitions ?? []) {
    let kind: EdgeKind;
    if (from === "") kind = "initial";
    else if (to === "") kind = idx.get(from) === kids.length - 1 ? "exit" : "shortcut";
    else {
      const i = idx.get(from) ?? 0;
      const j = idx.get(to) ?? 0;
      kind = j === i + 1 ? "next" : j > i ? "shortcut" : "back";
    }
    const id = `${from}|${to}`;
    const g = groups.get(id) ?? { kind, from, to, events: [] };
    g.events.push(event);
    groups.set(id, g);
  }
  const all = [...groups.values()];
  const span = (g: { from: string; to: string }) => Math.abs((g.to === "" ? kids.length : (idx.get(g.to) ?? 0)) - (idx.get(g.from) ?? 0));
  const backs = all.filter((g) => g.kind === "back").sort((a, b) => span(a) - span(b));
  const shortcuts = all.filter((g) => g.kind === "shortcut").sort((a, b) => span(a) - span(b));
  const hasExit = all.some((g) => g.kind === "exit" || (g.kind === "shortcut" && g.to === ""));

  const innerW = Math.max(...laid.map((l) => l.w));
  const x0 = PAD + backs.length * LANE;
  const cx = x0 + innerW / 2;
  let y = HEAD + INIT_H;
  for (const l of laid) {
    l.x = x0 + (innerW - l.w) / 2;
    l.y = y;
    y += l.h + GAP;
  }
  y -= GAP;
  const final = hasExit ? { x: cx, y: y + FINAL_H - 6 } : undefined;
  const h = y + (hasExit ? FINAL_H + PAD : PAD);
  const w = x0 + innerW + shortcuts.length * LANE + PAD + 8;
  const initial = { x: cx, y: HEAD + 6 };

  const at = (key: string) => laid[idx.get(key) ?? 0];
  const edges: LEdge[] = [];
  for (const g of all) {
    if (g.kind === "initial") {
      const t = at(g.to);
      edges.push({ ...g, points: [initial, { x: cx, y: t.y }], label: { x: cx + 6, y: (initial.y + t.y) / 2 + 3 } });
    } else if (g.kind === "next") {
      const s = at(g.from);
      const t = at(g.to);
      edges.push({
        ...g,
        points: [
          { x: cx, y: s.y + s.h },
          { x: cx, y: t.y },
        ],
        label: { x: cx + 6, y: (s.y + s.h + t.y) / 2 + 3 },
      });
    } else if (g.kind === "exit" && final) {
      const s = at(g.from);
      edges.push({
        ...g,
        points: [
          { x: cx, y: s.y + s.h },
          { x: cx, y: final.y - 6 },
        ],
        label: { x: cx + 6, y: (s.y + s.h + final.y) / 2 + 3 },
      });
    } else if (g.kind === "back") {
      const lane = x0 - 8 - backs.indexOf(g) * LANE;
      const s = at(g.from);
      const t = at(g.to);
      const self = g.from === g.to;
      const sy = s.y + s.h * (self ? 0.75 : 0.62);
      const ty = t.y + t.h * (self ? 0.25 : 0.38);
      edges.push({
        ...g,
        points: [
          { x: s.x, y: sy },
          { x: lane, y: sy },
          { x: lane, y: ty },
          { x: t.x, y: ty },
        ],
        label: { x: lane - 4, y: (sy + ty) / 2, vertical: true },
      });
    } else if (g.kind === "shortcut") {
      const lane = x0 + innerW + 8 + shortcuts.indexOf(g) * LANE;
      const s = at(g.from);
      const sy = s.y + s.h * 0.5;
      const end =
        g.to === "" && final
          ? [
              { x: lane, y: final.y },
              { x: final.x + 7, y: final.y },
            ]
          : (() => {
              const t = at(g.to);
              return [
                { x: lane, y: t.y + t.h * 0.5 },
                { x: t.x + t.w, y: t.y + t.h * 0.5 },
              ];
            })();
      edges.push({ ...g, points: [{ x: s.x + s.w, y: sy }, { x: lane, y: sy }, ...end], label: { x: lane + 4, y: (sy + end[0].y) / 2, vertical: true } });
    }
  }
  return { node, x: 0, y: 0, w, h, collapsed: false, children: laid, edges, initial, final };
}
