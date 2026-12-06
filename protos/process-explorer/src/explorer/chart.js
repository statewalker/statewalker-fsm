// PROTOTYPE chart renderer: one composite state's transitions as SVG, laid out by fsm-charts (dagre).
import { buildFlatCharts } from "@statewalker/fsm-charts/layout";
import * as lodash from "lodash-es";
import { configAt, eventLabelOf, stateLabel } from "../engine/runtime.js";

const NODE_W = 210;
const NODE_H = 92;
const PSEUDO = 16;
// The node's foreignObject reaches RING px beyond the node on every side: a foreignObject clips its
// content, and the active glow, the selection outline and the focus flash are drawn outside the node.
const RING = 8;
const INITIAL = "<initial>";
const FINAL = "<final>";

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const layouts = new WeakMap();

function layout(config, root) {
  if (layouts.has(config)) return layouts.get(config);
  let n = 0;
  const g = buildFlatCharts({
    lodash,
    newId: (p) => `${p}${++n}`,
    direction: "lr",
    padding: [18, 18],
    transitions: config.transitions ?? [],
    getStateParams: (key) =>
      key === INITIAL || key === FINAL
        ? { width: PSEUDO, height: PSEUDO, key, text: key }
        : { width: NODE_W, height: NODE_H, key, text: key },
    getTransitionParams: (from, event, to) => ({
      width: from === INITIAL ? 4 : Math.max(34, eventLabelOf(root, event).length * 6.6 + 16),
      height: 20,
      from,
      event,
      to,
      text: event,
    }),
  });
  layouts.set(config, g);
  return g;
}

/** Smooth path through dagre's points (Catmull-Rom → cubic Bézier). */
function curve(points) {
  if (points.length < 3) return `M${points.map((p) => `${p.x},${p.y}`).join(" L")}`;
  let d = `M${points[0].x},${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    d += ` C${p1.x + (p2.x - p0.x) / 6},${p1.y + (p2.y - p0.y) / 6} ${p2.x - (p3.x - p1.x) / 6},${p2.y - (p3.y - p1.y) / 6} ${p2.x},${p2.y}`;
  }
  return d;
}

const keyOf = (from, event, to) =>
  `${from === INITIAL ? "" : from}|${event}|${to === FINAL ? "" : to}`;

/** The breakpoint toggle of a state (path within the run's config). */
export function bpToggle(breakpoints, path, run) {
  const on = breakpoints.has(path);
  const hit =
    run.debugging &&
    run.explorer.lastBreak?.runId === run.id &&
    run.explorer.lastBreak.path.join("/") === path;
  return `<button class="bp ${on ? "on" : ""} ${hit ? "hit" : ""}" data-act="bp" data-path="${esc(path)}" title="${on ? "Remove the breakpoint" : "Breakpoint: pause the process when it enters this state"}"></button>`;
}

/** Chips for a state: its own output, else the latest output of a state inside it. */
export function chipsFor(run, config) {
  let best = run.outputs[config.key];
  const visit = (c) => {
    for (const child of c.states ?? []) {
      const o = run.outputs[child.key];
      if (o && (!best || o.at > best.at)) best = o;
      visit(child);
    }
  };
  if (!best) visit(config);
  return best?.chips ?? [];
}

/**
 * @param run       the run drawn
 * @param chartPath path of the composite state whose children are drawn
 * @param opts      { newKeys: Set, inspected: path string, showLights: bool, breakpoints: Set of
 *                  state paths (shows the breakpoint toggle on every node when given) }
 */
export function renderChart(run, chartPath, opts) {
  const config = configAt(run.config, chartPath);
  const g = layout(config, run.config);
  const pathStr = chartPath.join("/");
  const onPath = run.path.slice(0, chartPath.length).join("/") === pathStr;
  const activeKey = onPath ? run.path[chartPath.length] : undefined;
  const lit = opts.showLights;

  const steps = (list) => list.flatMap((t) => t.chain.map((step) => ({ ...step, owner: t })));
  const candidates = new Map(
    lit
      ? steps(run.candidates())
          .filter((s) => s.parentPath.join("/") === pathStr)
          .map((s) => [keyOf(s.from, s.event, s.to), s])
      : [],
  );
  const pending = new Map(
    lit
      ? steps(run.pending)
          .filter((s) => s.parentPath.join("/") === pathStr)
          .map((s) => [keyOf(s.from, s.event, s.to), s.owner])
      : [],
  );
  const last = new Set(
    lit && run.lastTaken
      ? run.lastTaken.chain
          .filter((s) => s.parentPath.join("/") === pathStr)
          .map((s) => keyOf(s.from, s.event, s.to))
      : [],
  );

  const out = [];
  out.push(
    `<svg class="chart" viewBox="0 0 ${g.width} ${g.height}" width="${g.width}" height="${g.height}" xmlns="http://www.w3.org/2000/svg">`,
  );
  out.push(
    `<defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="context-stroke"/></marker></defs>`,
  );

  for (const e of g.edges) {
    const k = keyOf(e.from, e.event, e.to);
    const taken = run.taken.get(`${pathStr}|${k}`) ?? 0;
    const cls = [
      "edge",
      pending.has(k) && "pending",
      candidates.has(k) && "candidate",
      last.has(k) && "last",
      taken && "taken",
    ]
      .filter(Boolean)
      .join(" ");
    out.push(`<path class="${cls}" d="${curve(e.points)}" marker-end="url(#arr)"/>`);
  }
  for (const e of g.edges) {
    if (e.from === INITIAL) continue;
    const k = keyOf(e.from, e.event, e.to);
    const p = pending.get(k);
    const cand = candidates.get(k);
    const taken = run.taken.get(`${pathStr}|${k}`) ?? 0;
    const cls = [
      "elabel",
      p && "pending",
      cand && "candidate",
      last.has(k) && "last",
      taken && "taken",
    ]
      .filter(Boolean)
      .join(" ");
    const label = run.eventLabel(e.event);
    const title = `${label} (${e.event})${cand?.info?.condition ? `: ${cand.info.condition}` : ""}`;
    const top = e.y - e.height;
    out.push(
      `<g class="${cls}" data-act="edge" data-run="${run.id}" data-event="${esc(e.event)}" ${p ? `data-proposal="${p.id}"` : ""}><title>${esc(title)}</title>` +
        `<rect x="${e.x}" y="${top}" width="${e.width}" height="${e.height}" rx="9"/>` +
        `<text x="${e.x + e.width / 2}" y="${top + 14}">${esc(label)}${taken > 1 ? ` ×${taken}` : ""}</text></g>`,
    );
  }

  for (const n of g.nodes) {
    const top = n.y - n.height;
    if (n.key === INITIAL || n.key === FINAL) {
      const cx = n.x + PSEUDO / 2;
      const cy = top + PSEUDO / 2;
      out.push(
        n.key === INITIAL
          ? `<circle class="pseudo" cx="${cx}" cy="${cy}" r="6"/>`
          : `<circle class="pseudo-final" cx="${cx}" cy="${cy}" r="7"/><circle class="pseudo" cx="${cx}" cy="${cy}" r="4"/>`,
      );
      continue;
    }
    const state = config.states?.find((s) => s.key === n.key) ?? { key: n.key };
    const composite = Boolean(state.states?.length);
    const workers = run.children.filter((c) => c.parentState === n.key);
    const running = workers.filter((c) => c.status === "running").length;
    const statePath = [...chartPath, n.key].join("/");
    const cls = [
      "node",
      lit && n.key === activeKey && "active",
      lit && run.visited.has(n.key) && "visited",
      composite && "composite",
      state.actor === "user" && "user",
      opts.newKeys?.has(n.key) && "new",
      opts.inspected === statePath && "inspected",
    ]
      .filter(Boolean)
      .join(" ");
    const chips = chipsFor(run, state);
    out.push(
      `<foreignObject x="${n.x - RING}" y="${top - RING}" width="${n.width + 2 * RING}" height="${n.height + 2 * RING}">` +
        `<div xmlns="http://www.w3.org/1999/xhtml" class="${cls}" data-act="state" data-run="${run.id}" data-path="${esc(statePath)}">` +
        `<div class="n-head">${opts.breakpoints ? bpToggle(opts.breakpoints, statePath, run) : ""}<span class="n-name" title="${esc(n.key)}">${esc(stateLabel(state))}</span>` +
        `${state.actor === "user" ? '<span class="n-tag user-tag" title="User stop">user</span>' : ""}` +
        `${opts.newKeys?.has(n.key) ? '<span class="n-tag new-tag" title="New at this level">new</span>' : ""}` +
        `${composite ? '<span class="n-tag" title="Has sub-states: click to open">▸</span>' : ""}</div>` +
        `<div class="n-sum">${esc(state.summary ?? "")}</div>` +
        `<div class="n-foot">${chips.map((c) => `<span class="chip">${esc(c)}</span>`).join("")}` +
        `${state.process ? `<span class="chip proc" data-act="workers" data-run="${run.id}" data-state="${esc(n.key)}" title="Sub-process ${esc(state.process)}">⇉ ${workers.length}${running ? ` (${running} running)` : ""}</span>` : ""}</div>` +
        `</div></foreignObject>`,
    );
  }
  out.push("</svg>");
  return out.join("");
}
