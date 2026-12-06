// PROTOTYPE nested state panels, after @statewalker/fsm-viewer: every state is a collapsible panel
// that holds its description, its chart (when it has sub-states), its workers, and the panels of
// its sub-states. The active path is open and drawn in the accent colour, at every level.
import { configAt, stateLabel } from "../engine/runtime.js";
import { bpToggle, chipsFor, renderChart } from "./chart.js";

export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );

export const isActivePath = (run, path) =>
  run.status === "running" &&
  run.path.length >= path.length &&
  run.path.slice(0, path.length).join("/") === path.join("/");

/**
 * @param ctx { isOpen(id, defaultOpen) → bool, newKeys: Set, inspected: "run:path", lit: bool,
 *              breakpoints?: Set of state paths (shows breakpoint toggles when given) }
 */
export function renderPanels(run, ctx) {
  return panel(run, [run.config.key], ctx);
}

function panel(run, path, ctx) {
  const config = configAt(run.config, path);
  const id = `p:${run.id}:${path.join("/")}`;
  const active = isActivePath(run, path);
  const composite = Boolean(config.states?.length);
  const workers = run.children.filter((c) => c.parentState === config.key);
  const visited = run.visited.has(config.key);
  const open = path.length === 1 || ctx.isOpen(id, active);
  const cls = [
    "spanel",
    ctx.lit && active && "active",
    ctx.lit && !active && visited && "visited",
    config.actor === "user" && "user",
    ctx.inspected === `${run.id}:${path.join("/")}` && "inspected",
  ]
    .filter(Boolean)
    .join(" ");
  const chips = chipsFor(run, config);
  const summary =
    `<summary data-act="panel" data-id="${esc(id)}">${ctx.breakpoints ? bpToggle(ctx.breakpoints, path.join("/"), run) : ""}<span class="p-name" title="${esc(config.key)}">${esc(stateLabel(config))}</span>` +
    `${config.actor === "user" ? '<span class="n-tag user-tag">user</span>' : ""}${ctx.newKeys?.has(config.key) ? '<span class="n-tag new-tag">new</span>' : ""}` +
    `${chips.map((c) => `<span class="chip">${esc(c)}</span>`).join("")}` +
    `${config.process ? `<span class="chip proc">⇉ ${workers.length} × ${esc(stateLabel(run.explorer.level.processes?.[config.process] ?? { key: config.process }))}</span>` : ""}` +
    `${run.visited.get(config.key) > 1 ? `<span class="p-visits">visited ${run.visited.get(config.key)}×</span>` : ""}` +
    `<button class="p-inspect ghost" data-act="inspect" data-run="${run.id}" data-path="${esc(path.join("/"))}" title="Show in the inspector">ⓘ</button></summary>`;
  if (!open) return `<details class="${cls}" data-id="${esc(id)}">${summary}</details>`;
  const body = [
    config.summary || config.goal
      ? `<div class="p-desc">${esc(config.summary ?? "")}${config.goal ? ` <span class="p-goal">Goal: ${esc(config.goal)}</span>` : ""}</div>`
      : "",
    composite
      ? `<div class="chart-box">${renderChart(run, path, { newKeys: ctx.newKeys, inspected: ctx.inspected?.startsWith(`${run.id}:`) ? ctx.inspected.slice(run.id.length + 1) : undefined, showLights: ctx.lit, breakpoints: ctx.breakpoints })}</div>`
      : "",
    workers.length
      ? `<div class="p-workers"><span class="k">workers</span>${workers.map((w) => `<button class="worker ${w.status}" data-act="select-run" data-run="${w.id}" title="Open this worker's own chart"><span class="dot"></span>${esc(w.label.split(" · ").slice(1).join(" · ") || w.label)}${w.pending.length ? ` <span class="badge">${w.pending.length}</span>` : ""}</button>`).join("")}</div>`
      : "",
    composite
      ? `<div class="p-children">${config.states.map((child) => panel(run, [...path, child.key], ctx)).join("")}</div>`
      : "",
  ].join("");
  return `<details class="${cls}" data-id="${esc(id)}" open>${summary}<div class="p-body">${body}</div></details>`;
}
