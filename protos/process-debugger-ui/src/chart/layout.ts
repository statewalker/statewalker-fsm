// PROTOTYPE layout of a nested state chart, the look of variant D drawn as SVG. Every composite
// lines its children up left to right in declaration order (the main flow), on one axis. Its
// transitions are grouped by (from, to), one arrow per pair, and classified by where they go:
//   next      to the next sibling            a straight arrow right, across the gap between them
//   shortcut  to a later sibling or the exit  routed in a lane ABOVE the row
//   back      to an earlier sibling or itself routed in a lane BELOW the row
// Each shortcut and back link has its own lane; shorter spans take the inner lanes. An arrow that
// several events take is labelled with their number ("3 events"); the chart lists them on demand.

import type { ProcessNode } from "@/process/model";

export const LEAF_W = 184;
export const LEAF_H = 50;
/** the narrowest gap between two siblings; a gap widens to fit its arrow's label */
const GAP = 40;
const PAD = 12;
const HEAD = 26;
/** room between the initial dot and the first child, and between the last child and the final ring */
const END_GAP = 30;
export const LANE = 18;
/** the label font: monospace, about this wide per character */
const CHAR_W = 6;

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
  /** every event that takes this arrow, in declaration order */
  events: string[];
  points: Point[];
  /** the label: the event, or the number of events; its centre and width */
  label: Point & { text: string; w: number };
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

/** What an arrow says: its event, "N events" when several take it, nothing for a default entry. */
export function edgeText(events: string[]) {
  if (events.length > 1) return `${events.length} events`;
  return events[0] === "*" ? "" : events[0];
}

const textW = (text: string) => (text ? text.length * CHAR_W + 10 : 0);

/** Lays out `node`; `expanded(n)` says whether a composite shows its children. */
export function layoutChart(node: ProcessNode, expanded: (n: ProcessNode) => boolean): LNode {
  const kids = node.children ?? [];
  if (!kids.length || !expanded(node))
    return {
      node,
      x: 0,
      y: 0,
      w: LEAF_W,
      h: LEAF_H,
      collapsed: kids.length > 0,
      children: [],
      edges: [],
    };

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
  const span = (g: { from: string; to: string }) =>
    Math.abs((g.to === "" ? kids.length : (idx.get(g.to) ?? 0)) - (idx.get(g.from) ?? 0));
  const backs = all.filter((g) => g.kind === "back").sort((a, b) => span(a) - span(b));
  const shortcuts = all.filter((g) => g.kind === "shortcut").sort((a, b) => span(a) - span(b));
  const hasExit = all.some((g) => g.kind === "exit" || (g.kind === "shortcut" && g.to === ""));
  const labelOf = (kind: EdgeKind, at?: number) =>
    all.find((g) => g.kind === kind && (at === undefined || idx.get(g.from) === at));

  // the row: children on one axis, each gap wide enough for the label of the arrow across it
  const rowH = Math.max(...laid.map((l) => l.h));
  const top = HEAD + (shortcuts.length ? shortcuts.length * LANE + 8 : 0);
  const axis = top + rowH / 2;
  const initial = { x: PAD + 5, y: axis };
  let x = initial.x + Math.max(END_GAP, textW(edgeText(labelOf("initial")?.events ?? [])) + 12);
  laid.forEach((l, i) => {
    l.x = x;
    l.y = axis - l.h / 2;
    x += l.w;
    if (i < laid.length - 1)
      x += Math.max(GAP, textW(edgeText(labelOf("next", i)?.events ?? [])) + 12);
  });
  const rowEnd = x;
  const final = hasExit
    ? {
        x: rowEnd + Math.max(END_GAP, textW(edgeText(labelOf("exit")?.events ?? [])) + 12) + 7,
        y: axis,
      }
    : undefined;
  const w = (final ? final.x + 7 : rowEnd) + PAD;
  const bottom = top + rowH;
  const h = bottom + (backs.length ? backs.length * LANE + 8 : 0) + PAD;

  const at = (key: string) => laid[idx.get(key) ?? 0];
  const label = (events: string[], cx: number, cy: number) => {
    const text = edgeText(events);
    return { x: cx, y: cy, text, w: textW(text) };
  };
  const edges: LEdge[] = [];
  for (const g of all) {
    if (g.kind === "initial") {
      const t = at(g.to);
      edges.push({
        ...g,
        points: [initial, { x: t.x, y: axis }],
        label: label(g.events, (initial.x + t.x) / 2, axis - 7),
      });
    } else if (g.kind === "next") {
      const s = at(g.from);
      const t = at(g.to);
      const a = s.x + s.w;
      edges.push({
        ...g,
        points: [
          { x: a, y: axis },
          { x: t.x, y: axis },
        ],
        label: label(g.events, (a + t.x) / 2, axis - 7),
      });
    } else if (g.kind === "exit" && final) {
      const s = at(g.from);
      const a = s.x + s.w;
      edges.push({
        ...g,
        points: [
          { x: a, y: axis },
          { x: final.x - 7, y: axis },
        ],
        label: label(g.events, (a + final.x) / 2, axis - 7),
      });
    } else if (g.kind === "shortcut") {
      const lane = top - 10 - shortcuts.indexOf(g) * LANE;
      const s = at(g.from);
      const sx = s.x + s.w * 0.62;
      const end =
        g.to === "" && final
          ? [
              { x: final.x, y: lane },
              { x: final.x, y: final.y - 7 },
            ]
          : (() => {
              const t = at(g.to);
              const tx = t.x + t.w * 0.38;
              return [
                { x: tx, y: lane },
                { x: tx, y: t.y },
              ];
            })();
      edges.push({
        ...g,
        points: [{ x: sx, y: s.y }, { x: sx, y: lane }, ...end],
        label: label(g.events, (sx + end[0].x) / 2, lane - 4),
      });
    } else if (g.kind === "back") {
      const lane = bottom + 10 + backs.indexOf(g) * LANE;
      const s = at(g.from);
      const t = at(g.to);
      const self = g.from === g.to;
      const sx = s.x + s.w * (self ? 0.75 : 0.38);
      const tx = t.x + t.w * (self ? 0.25 : 0.62);
      edges.push({
        ...g,
        points: [
          { x: sx, y: s.y + s.h },
          { x: sx, y: lane },
          { x: tx, y: lane },
          { x: tx, y: t.y + t.h },
        ],
        label: label(g.events, (sx + tx) / 2, lane + 12),
      });
    }
  }
  return { node, x: 0, y: 0, w, h, collapsed: false, children: laid, edges, initial, final };
}
