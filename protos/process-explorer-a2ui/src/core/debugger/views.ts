// PROTOTYPE the explorer's screens as A2UI component trees, built from the engine and the view
// state. Pure functions: no DOM, no React. Every control sends a `dbg.*` action (handled by
// explorer-backend.ts) or, inside a process widget, an `intent` action.
//
//   toolbar     title, model level, layers, presets, pace
//   debugger    run / pause / step / restart, processes, call stack, breakpoints, events, level note
//   chart       the selected run as nested state panels, each composite with its StateChart
//   inspector   state · log · model of the selected run
//   workspace   the widgets the UI layer mounted (process-specific), or the ended view

import type { UiNode } from "../../a2ui/protocol";
import {
  action,
  type BadgeSpec,
  type ChartEdgeSpec,
  type StateChartSpec,
  type TreeNodeSpec,
  ui,
} from "../../a2ui/ui";
import { uiLayerOf } from "../engine/load";
import {
  configAt,
  eventLabelOf,
  findEventInfo,
  type ProcessEngine,
  type Proposal,
  type Resolved,
  type Run,
  stateLabel,
} from "../engine/runtime";
import type { Level, ProcessPackage, StateConfig, WidgetDef } from "../engine/types";

export const PRESETS: Record<string, Record<string, boolean>> = {
  "Debug everything": { viz: true, actions: true, triggers: true, ui: true, autopilot: false },
  "App only (no charts)": { viz: false, actions: true, triggers: true, ui: true, autopilot: false },
  "Charts only (fire events by hand)": {
    viz: true,
    actions: false,
    triggers: false,
    ui: false,
    autopilot: false,
  },
  "Actions only (decide by hand)": {
    viz: true,
    actions: true,
    triggers: false,
    ui: true,
    autopilot: false,
  },
  "Automatic run": { viz: true, actions: true, triggers: true, ui: true, autopilot: true },
};

export const PACES = [0, 50, 150, 300, 600, 1200];

export interface ViewState {
  pace: number;
  level: number;
  inspect?: { runId: string; path: string[] };
  tab: string;
  event?: string;
  flash: string;
  toggles: Map<string, boolean>;
  seenBreak?: unknown;
}

export interface ViewContext {
  engine: ProcessEngine;
  view: ViewState;
  pkg: ProcessPackage;
  /** The catalog the explorer can launch (key and title), and the key of the loaded package. */
  processes: { value: string; label: string }[];
  process: string;
}

const dbg = (name: string, context?: Record<string, unknown>) => action(`dbg.${name}`, context);
const isOpen = (v: ViewState, id: string, dflt: boolean) => v.toggles.get(id) ?? dflt;
const toggle = (id: string) => dbg("toggle", { id });

export const isActivePath = (run: Run, path: string[]) =>
  run.status === "running" &&
  run.path.length >= path.length &&
  run.path.slice(0, path.length).join("/") === path.join("/");

export const ancestors = (run?: Run) => {
  const list: Run[] = [];
  for (let r = run; r; r = r.parent) list.unshift(r);
  return list;
};

/** Live runs in debug mode (paused, or stopped at a breakpoint). */
export const pausedRuns = (engine: ProcessEngine) =>
  [...engine.runs.values()].filter((r) => r.debugging && r.status === "running");

const shortLabel = (r: Run) => r.label.split(" · ").slice(1).join(" · ") || r.label;
const facts = (f: Record<string, unknown> = {}) =>
  ui.keyValue(
    Object.entries(f).map(([key, v]) => ({
      key,
      value: typeof v === "object" ? JSON.stringify(v) : String(v),
    })),
  );

function allKeys(level: Level) {
  const keys = new Set<string>();
  const visit = (c: StateConfig) => {
    keys.add(c.key);
    for (const child of c.states ?? []) visit(child);
  };
  visit(level.root);
  Object.values(level.processes).forEach(visit);
  return keys;
}

/** State keys that appear at the current level and not at the one before. */
const USER_BADGE: BadgeSpec = {
  icon: "user",
  text: "",
  tone: "user",
  tooltip: "Waits for the user: a form, a review or a confirmation",
};
const NEW_BADGE: BadgeSpec = {
  icon: "new",
  text: "",
  tone: "accent",
  tooltip: "New at this model level: not in the level before",
};
const SPAWN_TIP = "Spawns sub-processes: one worker per item, in parallel";
const GROUP_TIP =
  "Groups its sub-states and has no handler of its own: entering it enters one of them";

/** A composite state that only groups its children: no layer but the chart's own handles it. */
const isGroup = (engine: ProcessEngine, run: Run, path: string[], c: StateConfig) =>
  Boolean(c.states?.length) &&
  !engine.layers.some(
    (l) =>
      l.id !== "viz" && l.handlersFor({ key: c.key, path, isLeaf: false, config: c, run }).length,
  );

function newKeys({ pkg, view }: ViewContext) {
  if (!view.level) return new Set<string>();
  const before = allKeys(pkg.levels[view.level - 1]);
  return new Set([...allKeys(pkg.levels[view.level])].filter((k) => !before.has(k)));
}

/** Chips for a state: its own output, else the latest output of a state inside it. */
function chipsFor(run: Run, config: StateConfig) {
  let best = run.outputs[config.key];
  const visit = (c: StateConfig) => {
    for (const child of c.states ?? []) {
      const o = run.outputs[child.key];
      if (o && (!best || o.at > best.at)) best = o;
      visit(child);
    }
  };
  if (!best) visit(config);
  return best?.chips ?? [];
}

function breakpointOf(engine: ProcessEngine, run: Run, path: string) {
  const hit =
    run.debugging && engine.lastBreak?.runId === run.id && engine.lastBreak.path.join("/") === path;
  return { on: engine.breakpoints.has(path), hit, action: dbg("bp", { path }) };
}

// ── toolbar ─────────────────────────────────────────────────────────────────────────────────────

export function toolbarView({ engine, view, pkg, processes, process }: ViewContext): UiNode {
  return ui.column(
    [
      ui.row(
        [
          // with a catalog of several packages the title is the choice of the launched one
          ui.row(
            [
              processes.length > 1
                ? ui.select(process, processes, dbg("process"))
                : ui.text(pkg.title, "title"),
              ui.badge("PROTOTYPE", "warn", { tooltip: pkg.question }),
            ],
            {
              gap: "sm",
              align: "center",
            },
          ),
          ui.row(
            [
              ui.text("Model", "label"),
              ui.toggleGroup(
                "single",
                String(view.level),
                pkg.levels.map((l, i) => ({ value: String(i), label: l.name, tooltip: l.note })),
                dbg("level"),
              ),
              ui.text("Layers", "label"),
              ui.toggleGroup(
                "multiple",
                engine.layers.filter((l) => l.enabled).map((l) => l.id),
                engine.layers.map((l) => ({ value: l.id, label: l.label, tooltip: l.description })),
                dbg("layers"),
              ),
              ui.select(
                "",
                Object.keys(PRESETS).map((p) => ({ value: p, label: p })),
                dbg("preset"),
                { placeholder: "Presets…" },
              ),
              ui.text("Pace", "label"),
              ui.select(
                String(view.pace),
                PACES.map((p) => ({ value: String(p), label: `${p} ms` })),
                dbg("pace"),
              ),
            ],
            { gap: "sm", align: "center", wrap: true },
          ),
        ],
        { align: "between", wrap: true, gap: "md" },
      ),
      Boolean(view.flash) && ui.alert(view.flash, "warn"),
    ],
    { gap: "sm" },
  );
}

// ── debugger (left) ─────────────────────────────────────────────────────────────────────────────

export function debuggerView(ctx: ViewContext): UiNode {
  const { engine, view, pkg } = ctx;
  const root = engine.root;
  const run = engine.selected;
  const live = root?.status === "running";
  const stopped = pausedRuns(engine);
  const state = !root
    ? "Not loaded"
    : !live
      ? "Ended"
      : engine.paused
        ? "Paused"
        : stopped.length
          ? `Paused at a breakpoint (${stopped.length})`
          : "Running";
  const canResume = live && (engine.paused || stopped.length > 0);
  const canStep = run?.status === "running" && run.debugging;
  const bar = ui.row(
    [
      canResume || !live
        ? ui.button("Resume", dbg("resumeAll"), {
            icon: "play",
            size: "icon",
            disabled: !live,
            tooltip: "Resume: run automatically (F8)",
          })
        : ui.button("Pause", dbg("pauseAll"), {
            icon: "pause",
            size: "icon",
            variant: "secondary",
            tooltip: "Pause: every process stops at its next event (F8)",
          }),
      ui.button("Step", dbg("step"), {
        icon: "step",
        size: "icon",
        variant: "outline",
        disabled: !canStep,
        tooltip: "Step: let the next event of the selected process through (F9)",
      }),
      ui.button("Restart", dbg("restart"), {
        icon: "restart",
        size: "icon",
        variant: "outline",
        tooltip: "Restart, paused (Ctrl+R)",
      }),
      ui.button(
        engine.breakpointsActive ? "Deactivate breakpoints" : "Activate breakpoints",
        dbg("bpActive"),
        {
          icon: engine.breakpointsActive ? "breakpoints" : "breakpoints-off",
          size: "icon",
          variant: engine.breakpointsActive ? "outline" : "secondary",
          tooltip: `${engine.breakpointsActive ? "Deactivate" : "Activate"} breakpoints (Ctrl+F8)`,
        },
      ),
      ui.badge(state, state === "Running" ? "busy" : live ? "warn" : "neutral"),
    ],
    { gap: "xs", align: "center", wrap: true },
  );
  const section = (
    id: string,
    title: string,
    children: Array<UiNode | false>,
    open = true,
    badges?: BadgeSpec[],
  ) =>
    ui.section(title, children, {
      id: `sec-${id}`,
      open: isOpen(view, `sec:${id}`, open),
      toggle: toggle(`sec:${id}`),
      badges,
      flat: true,
    });
  return ui.column(
    [
      bar,
      section("processes", "Processes", [processTree(ctx)]),
      section("stack", "Call stack", stackView(run)),
      section(
        "breakpoints",
        "Breakpoints",
        [breakpointTree(ctx)],
        true,
        engine.breakpoints.size
          ? [{ text: String(engine.breakpoints.size), tone: "bad" }]
          : undefined,
      ),
      section(
        "events",
        "Events",
        run ? eventsView(ctx, run) : [ui.text("No process.", "muted")],
        true,
        run?.pending.length ? [{ text: String(run.pending.length), tone: "accent" }] : undefined,
      ),
      section(
        "level",
        `Model · ${pkg.levels[view.level].name}`,
        [
          ui.text(pkg.levels[view.level].note, "muted"),
          view.level > 0 && ui.text("States marked with sparkles are new at this level.", "muted"),
        ],
        false,
      ),
    ],
    { gap: "sm" },
  );
}

function processTree(ctx: ViewContext): UiNode {
  const { engine, view } = ctx;
  const selected = engine.selected;
  const selectedLine = ancestors(selected);
  const fresh = newKeys(ctx);
  const runExtra = (r: Run) =>
    r.status === "running" && r.debugging
      ? { icon: "play", tooltip: "Resume this process only", action: dbg("resume", { run: r.id }) }
      : undefined;
  const runBadges = (r: Run): BadgeSpec[] =>
    r.pending.length
      ? [{ text: String(r.pending.length), tone: "accent", tooltip: "held events" }]
      : [];
  const runStatus = (r: Run) =>
    r.status === "running"
      ? r.debugging
        ? "paused"
        : "running"
      : r.status === "done"
        ? "done"
        : "stopped";

  const stateNode = (run: Run, path: string[]): TreeNodeSpec => {
    const c = configAt(run.config, path);
    const id = `t:${run.id}:${path.join("/")}`;
    const active = isActivePath(run, path);
    const workers = run.children.filter((w) => w.parentState === c.key);
    const expandable = Boolean(c.states?.length || workers.length);
    const open = isOpen(view, id, active || workers.some((w) => selectedLine.includes(w)));
    const inspected =
      view.inspect?.runId === run.id && view.inspect.path.join("/") === path.join("/");
    return {
      id,
      label: stateLabel(c),
      tooltip: c.key,
      tone: inspected
        ? "inspected"
        : active
          ? "active"
          : run.visited.has(c.key)
            ? "visited"
            : c.actor === "user"
              ? "user"
              : undefined,
      breakpoint: breakpointOf(engine, run, path.join("/")),
      action: dbg("inspect", { run: run.id, path: path.join("/") }),
      badges: [
        ...(fresh.has(c.key) ? [NEW_BADGE] : []),
        ...(c.actor === "user" ? [USER_BADGE] : []),
        ...(isGroup(engine, run, path, c)
          ? [{ icon: "group", text: "", tone: "outline" as const, tooltip: GROUP_TIP }]
          : []),
        ...(c.process
          ? [
              {
                icon: "spawn",
                text: workers.length
                  ? `${workers.filter((w) => w.status === "done").length}/${workers.length}`
                  : "",
                tone: "outline" as const,
                tooltip: SPAWN_TIP,
              },
            ]
          : []),
      ],
      open: expandable ? open : undefined,
      toggle: expandable ? toggle(id) : undefined,
      children:
        expandable && open
          ? [
              ...(c.states ?? []).map((ch) => stateNode(run, [...path, ch.key])),
              ...workers.map(workerNode),
            ]
          : undefined,
    };
  };
  const rootChildren = (run: Run) =>
    (run.config.states ?? []).map((ch) => stateNode(run, [run.config.key, ch.key]));
  const workerNode = (w: Run): TreeNodeSpec => {
    const id = `w:${w.id}`;
    const open = isOpen(
      view,
      id,
      w === selected || selectedLine.includes(w) || w.status === "running",
    );
    return {
      id,
      label: shortLabel(w),
      status: runStatus(w),
      tone: w === selected ? "selected" : undefined,
      detail: w.status === "running" ? w.stateLabel(w.leaf?.key) : w.status,
      badges: runBadges(w),
      action: dbg("select", { run: w.id }),
      extra: runExtra(w),
      open,
      toggle: toggle(id),
      children: open ? rootChildren(w) : undefined,
    };
  };
  const root = engine.root;
  if (!root) return ui.text("Not loaded.", "muted");
  return ui.tree([
    {
      id: `r:${root.id}`,
      label: root.label,
      status: runStatus(root),
      tone: root === selected ? "selected" : undefined,
      detail: root.status === "running" ? root.stateLabel(root.leaf?.key) : root.status,
      badges: runBadges(root),
      action: dbg("select", { run: root.id }),
      extra: runExtra(root),
      children: rootChildren(root),
    },
  ]);
}

/** The selected process's active states, innermost first, then the process that spawned it. */
function stackView(run?: Run): UiNode[] {
  if (run?.status !== "running")
    return [ui.text(run ? `${run.label} is ${run.status}.` : "No process.", "muted")];
  const frames: UiNode[] = [];
  for (let r: Run | undefined = run; r; r = r.parent) {
    const path = r.status === "running" ? r.path : [];
    for (let i = path.length - 1; i >= 0; i--)
      frames.push(
        ui.row(
          [
            ui.text(r.stateLabel(path[i]), r === run && i === path.length - 1 ? "strong" : "body", {
              action: dbg("inspect", { run: r.id, path: path.slice(0, i + 1).join("/") }),
            }),
            ui.text(shortLabel(r), "muted"),
          ],
          { align: "between", gap: "sm" },
        ),
      );
    if (r.parent) frames.push(ui.text("⇉ spawned by", "muted"));
  }
  return [ui.column(frames, { gap: "xs" })];
}

/** The run a breakpoint's state is shown in: the root for its own states, else a worker of that type. */
function runForBreakpoint(engine: ProcessEngine, path: string) {
  const key = path.split("/")[0];
  const runs = [...engine.runs.values()].filter((r) => r.config.key === key);
  return (
    runs.find((r) => r.debugging && r.status === "running" && r.path.join("/") === path) ??
    runs.find((r) => r.status === "running" && r.path.join("/").startsWith(path)) ??
    runs.find((r) => r.status === "running") ??
    runs.at(-1)
  );
}

/** Every breakpoint as a tree: a process type, then the states that hold it, in chart order. */
function breakpointTree({ engine, pkg, view }: ViewContext): UiNode {
  if (!engine.breakpoints.size)
    return ui.text("None. Click the dot before a state to add one.", "muted");
  const level = pkg.levels[view.level];
  const configOf = (key: string) => (level.root.key === key ? level.root : level.processes[key]);
  type N = { path: string[]; children: Map<string, N> };
  const tree = new Map<string, N>();
  for (const p of engine.breakpoints) {
    let nodes = tree;
    p.split("/").forEach((k, i, parts) => {
      if (!nodes.has(k)) nodes.set(k, { path: parts.slice(0, i + 1), children: new Map() });
      nodes = (nodes.get(k) as N).children;
    });
  }
  const node = (n: N, config: StateConfig | undefined): TreeNodeSpec => {
    const path = n.path.join("/");
    const c = config && configAt(config, n.path);
    const label = c ? stateLabel(c) : (n.path.at(-1) ?? "");
    const run = runForBreakpoint(engine, path);
    const order = (k: string) => c?.states?.findIndex((s) => s.key === k) ?? 0;
    const kids = [...n.children.entries()].sort(([a], [b]) => order(a) - order(b));
    return {
      id: `bp:${path}`,
      label,
      tone: engine.breakpointsActive ? undefined : "muted",
      tooltip: run ? `Show ${label} in ${run.label}` : `No ${n.path[0]} process has started yet`,
      breakpoint: engine.breakpoints.has(path)
        ? { on: true, action: dbg("bp", { path }) }
        : undefined,
      action: run ? dbg("inspect", { run: run.id, path }) : undefined,
      children: kids.length ? kids.map(([, k]) => node(k, config)) : undefined,
    };
  };
  return ui.tree([...tree.values()].map((n) => node(n, configOf(n.path[0]))));
}

function eventCard(
  run: Run,
  t: Resolved,
  opts: { pending?: Proposal; selected?: boolean },
): UiNode {
  const info = t.info ?? {};
  const chain = t.chain
    .map((s) => `${s.from ? run.stateLabel(s.from) : "(loaded)"} → ${run.stateLabel(s.to)}`)
    .join(" ⟶ ");
  const p = opts.pending;
  return ui.card(
    run.eventLabel(t.event),
    [
      ui.text(chain, "muted"),
      ui.keyValue([
        { key: "when", value: info.condition ?? "no condition recorded" },
        ...(info.trigger ? [{ key: "trigger", value: info.trigger }] : []),
      ]),
      p && ui.text(`Why now — proposed by ${p.by}`, "label"),
      p && facts(p.facts),
      p
        ? ui.button(
            `Release ${run.eventLabel(t.event)}`,
            dbg("release", { run: run.id, proposal: p.id }),
            { size: "sm" },
          )
        : ui.button("Force", dbg("force", { run: run.id, event: t.event }), {
            size: "sm",
            variant: "ghost",
            tooltip: "Dispatch it now, whatever the condition",
          }),
    ],
    {
      tone: p ? "stop" : opts.selected ? "final" : "default",
      badges: [{ text: info.source ?? "?", tone: "outline" }],
      id: `ev-${p ? p.id : t.event}`,
    },
  );
}

function eventsView({ engine, view }: ViewContext, run: Run): UiNode[] {
  if (run.status !== "running") return [ui.text(`${run.label} is ${run.status}.`, "muted")];
  const atBreak = engine.lastBreak?.runId === run.id && !engine.paused;
  const leafDepth = run.path.length - 1;
  const cands = run.candidates().filter((c) => !run.pending.some((p) => p.event === c.event));
  const own = cands.filter((c) => c.chain[0].parentPath.length === leafDepth);
  const outer = cands.filter((c) => c.chain[0].parentPath.length !== leafDepth);
  const others = [...engine.runs.values()].filter((r) => r !== run && r.pending.length);
  const signals = run.leaf?.signals ?? [];
  const triggersOn = engine.layer("triggers")?.enabled;
  return [
    run.debugging &&
      ui.alert(
        `${run.label}. Step (F9) lets the next event through; Resume (F8) runs on.`,
        "info",
        { title: atBreak ? "Paused at a breakpoint" : "Paused" },
      ),
    ui.text(
      run.path.length
        ? `In ${run.path.map((k) => run.stateLabel(k)).join(" › ")}`
        : "Not started: no state entered yet.",
      "muted",
    ),
    ...(run.pending.length
      ? [
          ui.text(`Held events (${run.pending.length})`, "label"),
          ...run.pending.map((p) => eventCard(run, p, { pending: p })),
        ]
      : [
          ui.text(
            `No event proposed yet.${triggersOn ? "" : " Triggers are off: force an event below."}`,
            "muted",
          ),
        ]),
    ...(signals.length
      ? [
          ui.text("Signals in this state", "label"),
          ...signals.map((s, i) =>
            ui.section(
              `${s.type}${s.name ? ` ${s.name}` : ""} · from ${s.by}`,
              [facts(s.result?.facts ?? s.result ?? { error: s.error })],
              {
                id: `sig-${i}`,
                open: false,
                flat: true,
              },
            ),
          ),
        ]
      : []),
    run.leaf && ui.text(`Possible from ${run.stateLabel(run.leaf.key)}`, "label"),
    ...(!run.leaf
      ? []
      : own.length
        ? own.map((c) => eventCard(run, c, { selected: c.event === view.event }))
        : [ui.text("None.", "muted")]),
    ...(outer.length
      ? [
          ui.text("Possible from an enclosing state", "label"),
          ...outer.map((c) => eventCard(run, c, { selected: c.event === view.event })),
        ]
      : []),
    ...(others.length
      ? [
          ui.text("Held in other processes", "label"),
          ...others.map((r) =>
            ui.text(
              `${r.label} · ${r.pending.map((p) => r.eventLabel(p.event)).join(", ")}`,
              "body",
              { action: dbg("select", { run: r.id }) },
            ),
          ),
        ]
      : []),
  ].filter(Boolean) as UiNode[];
}

// ── chart (centre) ──────────────────────────────────────────────────────────────────────────────

const keyOf = (from: string, event: string, to: string) => `${from}|${event}|${to}`;

function chartSpec(
  ctx: ViewContext,
  run: Run,
  chartPath: string[],
  fresh: Set<string>,
): StateChartSpec {
  const { engine, view } = ctx;
  const config = configAt(run.config, chartPath);
  const pathStr = chartPath.join("/");
  const onPath = run.path.slice(0, chartPath.length).join("/") === pathStr;
  const steps = (list: Resolved[]) =>
    list.flatMap((t) => t.chain.map((step) => ({ ...step, owner: t })));
  const edges: Record<string, ChartEdgeSpec> = {};
  const edge = (k: string) => {
    edges[k] ??= {};
    return edges[k];
  };
  // Every transition's condition (each label's event list shows them). An event is declared by the
  // state that emits it: below the arrow's source, or, for an entry (from ""), outside this chart's
  // state: the nearest enclosing state that declares it.
  const declared = (event: string) => {
    for (let i = chartPath.length - 1; i >= 0; i--) {
      const info = findEventInfo(configAt(run.config, chartPath.slice(0, i)), event);
      if (info) return info;
    }
  };
  for (const [from, event, to] of config.transitions ?? []) {
    const condition = (
      from ? findEventInfo(configAt(run.config, [...chartPath, from]), event) : declared(event)
    )?.condition;
    if (condition) edge(keyOf(from, event, to)).condition = condition;
  }
  for (const s of steps(run.candidates()).filter((s) => s.parentPath.join("/") === pathStr))
    Object.assign(edge(keyOf(s.from, s.event, s.to)), {
      candidate: true,
      condition: s.info?.condition,
    });
  for (const s of steps(run.pending).filter((s) => s.parentPath.join("/") === pathStr))
    edge(keyOf(s.from, s.event, s.to)).pending = (s.owner as Proposal).id;
  for (const s of run.lastTaken?.chain.filter((s) => s.parentPath.join("/") === pathStr) ?? [])
    edge(keyOf(s.from, s.event, s.to)).last = true;
  for (const [k, n] of run.taken)
    if (k.startsWith(`${pathStr}|`)) edge(k.slice(pathStr.length + 1)).taken = n;

  const eventLabels: Record<string, string> = {};
  for (const [, e] of config.transitions ?? [])
    if (e && e !== "*") eventLabels[e] = eventLabelOf(run.config, e);
  const inspected = view.inspect?.runId === run.id ? view.inspect.path.join("/") : undefined;
  return {
    path: pathStr,
    transitions: config.transitions ?? [],
    states: (config.states ?? []).map((st) => {
      const workers = run.children.filter((c) => c.parentState === st.key);
      return {
        key: st.key,
        label: stateLabel(st),
        summary: st.summary,
        actor: st.actor,
        composite: Boolean(st.states?.length),
        group: isGroup(engine, run, [...chartPath, st.key], st) ? st.states?.length : undefined,
        workers: st.process
          ? {
              process: [st.process].flat().join(" + "),
              total: workers.length,
              running: workers.filter((c) => c.status === "running").length,
            }
          : undefined,
        chips: chipsFor(run, st),
        isNew: fresh.has(st.key),
      };
    }),
    eventLabels,
    active: onPath && run.status === "running" ? run.path[chartPath.length] : undefined,
    visited: [...run.visited.keys()],
    edges,
    breakpoints: Object.fromEntries(
      (config.states ?? []).map((st) => {
        const b = breakpointOf(engine, run, `${pathStr}/${st.key}`);
        return [st.key, { on: b.on, hit: b.hit }];
      }),
    ),
    inspected:
      inspected?.startsWith(`${pathStr}/`) && inspected.split("/").length === chartPath.length + 1
        ? inspected.split("/").at(-1)
        : undefined,
    focus: inspected?.startsWith(`${pathStr}/`)
      ? inspected.split("/")[chartPath.length]
      : undefined,
    actions: {
      state: dbg("inspect", { run: run.id, chartPath: pathStr }),
      edge: dbg("edge", { run: run.id }),
      breakpoint: dbg("bp", { chartPath: pathStr }),
      workers: dbg("workers", { run: run.id }),
    },
  };
}

function panel(ctx: ViewContext, run: Run, path: string[], fresh: Set<string>): UiNode {
  const { view, engine } = ctx;
  const config = configAt(run.config, path);
  const id = `p:${run.id}:${path.join("/")}`;
  const active = isActivePath(run, path);
  const composite = Boolean(config.states?.length);
  const workers = run.children.filter((c) => c.parentState === config.key);
  const visited = run.visited.has(config.key);
  const open = path.length === 1 || isOpen(view, id, active);
  const inspected =
    view.inspect?.runId === run.id && view.inspect.path.join("/") === path.join("/");
  const badges: BadgeSpec[] = [
    ...(config.actor === "user" ? [USER_BADGE] : []),
    ...(fresh.has(config.key) ? [NEW_BADGE] : []),
    ...chipsFor(run, config).map((c) => ({ text: c, tone: "outline" as const })),
    ...(config.process
      ? [
          {
            icon: "spawn",
            text: `${workers.length} × ${[config.process]
              .flat()
              .map((k) => stateLabel(engine.level.processes?.[k] ?? { key: k }))
              .join(" + ")}`,
            tone: "neutral" as const,
            tooltip: SPAWN_TIP,
          },
        ]
      : []),
    ...((run.visited.get(config.key) ?? 0) > 1
      ? [{ text: `visited ${run.visited.get(config.key)}×`, tone: "outline" as const }]
      : []),
  ];
  return ui.section(
    stateLabel(config),
    open
      ? [
          (config.summary || config.goal) &&
            ui.text(
              `${config.summary ?? ""}${config.goal ? ` Goal: ${config.goal}` : ""}`,
              "muted",
            ),
          composite && ui.stateChart(chartSpec(ctx, run, path, fresh), { id: `chart-${id}` }),
          workers.length > 0 &&
            ui.row(
              [
                ui.text("workers", "label"),
                ...workers.map((w) =>
                  ui.button(
                    `${shortLabel(w)}${w.pending.length ? ` (${w.pending.length})` : ""}`,
                    dbg("select", { run: w.id }),
                    {
                      size: "xs",
                      variant: w.status === "running" ? "secondary" : "outline",
                      tooltip: `${w.status}: open this worker's own chart`,
                    },
                  ),
                ),
              ],
              { gap: "xs", wrap: true, align: "center" },
            ),
          ...(composite
            ? (config.states ?? []).map((child) => panel(ctx, run, [...path, child.key], fresh))
            : []),
        ]
      : [],
    {
      id,
      badges,
      open,
      toggle: path.length === 1 ? undefined : toggle(id),
      tone: inspected
        ? "inspected"
        : active
          ? "active"
          : visited
            ? "visited"
            : config.actor === "user"
              ? "user"
              : "default",
      breakpoint: breakpointOf(engine, run, path.join("/")),
      inspect: dbg("inspect", { run: run.id, path: path.join("/") }),
      tooltip: config.key,
    },
  );
}

export function chartView(ctx: ViewContext): UiNode {
  const run = ctx.engine.selected;
  if (!run) return ui.text("No run.", "muted");
  const line = ancestors(run);
  const crumbs = line.flatMap((r, i): UiNode[] => {
    const next = line[i + 1];
    if (r === run) return [ui.text(r.label, "strong")];
    return [
      ui.text(r.label, "body", { action: dbg("select", { run: r.id }) }),
      ui.text(next?.parentState ? `› ${r.stateLabel(next.parentState)} ⇉` : "›", "muted"),
    ];
  });
  return ui.column(
    [
      ui.row(
        [
          ui.row(crumbs, { gap: "xs", wrap: true, align: "center" }),
          ui.row(
            [
              ui.badge("active", "accent"),
              ui.badge("visited", "neutral"),
              ui.badge("possible event", "outline"),
              ui.badge("held event: click to release", "accent"),
              ui.badge("user stop", "user", { icon: "user" }),
              ui.badge("spawns sub-processes", "outline", { icon: "spawn" }),
              ui.badge("groups sub-states (dashed)", "outline", { icon: "group" }),
              ui.badge("new at this level", "outline", { icon: "new" }),
            ],
            { gap: "xs", wrap: true },
          ),
        ],
        { align: "between", wrap: true, gap: "sm" },
      ),
      panel(ctx, run, [run.config.key], newKeys(ctx)),
    ],
    { gap: "sm" },
  );
}

// ── inspector (right) ───────────────────────────────────────────────────────────────────────────

export function inspectorView(ctx: ViewContext): UiNode {
  const run = ctx.engine.selected;
  if (!run) return ui.text("No run.", "muted");
  return ui.tabs(
    [
      { value: "state", label: "State", child: inspectState(ctx, run) },
      { value: "log", label: "Log", child: inspectLog(run) },
      { value: "model", label: "Model", child: inspectModel(run) },
    ],
    { value: ctx.view.tab, action: dbg("tab") },
  );
}

function inspectState({ engine, view }: ViewContext, run: Run): UiNode {
  const path =
    view.inspect?.runId === run.id
      ? view.inspect.path
      : run.path.length
        ? run.path
        : [run.config.key];
  const c = configAt(run.config, path);
  const out = run.outputs[c.key];
  const workers = run.children.filter((r) => r.parentState === c.key);
  const handlers = engine.layers
    .filter(
      (l) => l.handlersFor({ key: c.key, path, isLeaf: !c.states?.length, config: c, run }).length,
    )
    .map((l) => l.label);
  const rows: Array<[string, unknown]> = [
    ["Key", c.key],
    ["Actor", c.actor],
    ["Summary", c.summary],
    ["Goal", c.goal],
    ["Outcome", c.outcome],
    ["Sub-process", [c.process ?? []].flat().join(", ") || undefined],
    ["Visits", run.visited.get(c.key) ?? 0],
    ["Handlers", handlers.join(", ") || "none"],
  ];
  return ui.column([
    ui.text(path.map((k) => run.stateLabel(k)).join(" › "), "muted"),
    ui.text(stateLabel(c), "heading"),
    ui.keyValue(
      rows
        .filter(([, v]) => v !== undefined && v !== "")
        .map(([key, v]) => ({ key, value: String(v) })),
    ),
    out && ui.text("Data produced", "label"),
    out &&
      ui.row(
        out.chips.map((x) => ui.badge(x, "outline")),
        { gap: "xs", wrap: true },
      ),
    workers.length > 0 && ui.text("Workers", "label"),
    ...workers.map((r) =>
      ui.text(`${r.label} · ${r.status}`, "body", { action: dbg("select", { run: r.id }) }),
    ),
    c.events && ui.text("Events it can raise", "label"),
    ...Object.entries(c.events ?? {}).map(([e, i]) =>
      ui.row(
        [
          ui.text(run.eventLabel(e), "strong", { tooltip: e }),
          ui.badge(i.source ?? "?", "outline"),
          ui.text(i.condition ?? "", "small"),
        ],
        { gap: "sm", wrap: true },
      ),
    ),
    c.transitions && ui.text("Transitions inside", "label"),
    c.transitions &&
      ui.code(
        c.transitions
          .map(
            (t) =>
              `${t[0] ? run.stateLabel(t[0]) : "(initial)"} —${t[1] === "*" ? "" : ` ${run.eventLabel(t[1])} `}→ ${t[2] ? run.stateLabel(t[2]) : "(final)"}`,
          )
          .join("\n"),
      ),
  ]);
}

function inspectLog(run: Run): UiNode {
  return ui.column(
    [...run.log]
      .reverse()
      .slice(0, 300)
      .map((l, i) => {
        const tone =
          l.kind === "error"
            ? "bad"
            : l.kind === "break"
              ? "bad"
              : l.kind === "event"
                ? "accent"
                : l.kind === "ignored"
                  ? "warn"
                  : "outline";
        const id = `log-${run.log.length - i}`;
        return l.proposal && l.kind === "event"
          ? ui.section(l.text, [facts(l.proposal.facts)], {
              id,
              open: false,
              flat: true,
              badges: [{ text: l.kind, tone }],
            })
          : ui.row([ui.badge(l.kind, tone), ui.text(l.text, "small")], { gap: "sm", id });
      }),
    { gap: "xs" },
  );
}

function inspectModel(run: Run): UiNode {
  const path = { path: `/model/${run.id}` };
  return ui.column([
    ui.text(
      `Edit the ${run.parent ? "sub-process" : "level"} model and apply: the run restarts with it. Detail a state by giving it states and transitions.`,
      "muted",
    ),
    ui.textField({ value: path, multiline: true, rows: 24, mono: true, id: `model-${run.id}` }),
    ui.row([ui.button("Apply and restart", dbg("applyModel", { run: run.id, value: path }))], {
      align: "end",
    }),
  ]);
}

/** Initial content of the model editor (set in the data model, so typing stays local). */
export const modelJson = (run: Run) => JSON.stringify(run.config, null, 1);

// ── workspace (centre bottom): process-specific widgets ────────────────────────────────────────

/** Give every intent action of a widget its mount, and namespace explicit ids by the mount. */
function bindMount(node: unknown, mountId: string): unknown {
  if (Array.isArray(node)) return node.map((x) => bindMount(x, mountId));
  if (typeof node !== "object" || node === null) return node;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(node)) out[k] = bindMount(v, mountId);
  if (out.name === "intent" && typeof out.context === "object")
    out.context = { ...(out.context as object), mount: mountId };
  if (typeof out.component === "string" && typeof out.id === "string")
    out.id = `${mountId}-${out.id}`;
  return out;
}

function widgetCard(
  w: WidgetDef,
  mountId: string,
  world: unknown,
  item: unknown,
  stateKey: string,
  path: string[],
  by?: string,
  config?: StateConfig,
): UiNode {
  let body: UiNode;
  try {
    body = w.render({
      world,
      item,
      stateKey,
      config,
      active: (key) => path.includes(key),
      bind: (name) => ({ path: `/${mountId}/${name}` }),
    });
  } catch (error) {
    body = ui.alert(String((error as Error)?.message ?? error), "bad", { title: "Widget failed" });
  }
  return ui.card(w.title, [bindMount(body, mountId) as UiNode], {
    subtitle: by,
    tone: w.stop ? "stop" : "default",
    id: `card-${mountId}`,
  });
}

/** The widgets of `selected` and its ancestors (the engine's selected run by default). */
export function workspaceView(
  { engine, pkg }: Pick<ViewContext, "engine" | "pkg">,
  selected = engine.selected,
): UiNode {
  const root = engine.root;
  const world = engine.world;
  if (!root) return ui.text("The process is not started.", "muted");
  if (!engine.layer("ui")?.enabled)
    return ui.card("UI layer is off", [
      ui.text("The process runs without its widgets. Its data so far:", "muted"),
      ui.code(JSON.stringify(pkg.describeWorld?.(world) ?? {}, null, 1)),
    ]);
  const line = ancestors(selected);
  const shown = new Set(line);
  const cards = uiLayerOf(engine)
    .mounted.filter((m) => shown.has(m.run))
    .map((m) => ({
      widget: m.widget,
      node: widgetCard(
        m.widget,
        m.id,
        world,
        m.run.item,
        m.stateKey,
        m.run.path,
        `${m.run === root ? "" : `${m.run.label} · `}${m.run.stateLabel(m.stateKey)}`,
        configAt(m.run.config, m.run.path.slice(0, m.run.path.indexOf(m.stateKey) + 1)),
      ),
    }));
  if (root.status !== "running")
    cards.push(
      ...(pkg.endedWidgets?.(world) ?? []).map((w, i) => ({
        widget: w,
        node: widgetCard(w, `ended${i}`, world, undefined, "", []),
      })),
    );
  if (!cards.length) return ui.text("No widget for this state.", "muted");

  // Regions by `panel`, a user stop first in its region (the sort is stable).
  const regions: Record<string, UiNode[]> = {};
  for (const c of [...cards].sort(
    (a, b) => Number(Boolean(b.widget.stop)) - Number(Boolean(a.widget.stop)),
  ))
    (regions[c.widget.panel ?? "main"] ??= []).push(c.node);
  const column = () =>
    ui.column(
      [
        ...(regions.main ?? []),
        ...Object.entries(regions).flatMap(([k, v]) => (k === "main" ? [] : v)),
      ],
      { gap: "md" },
    );

  // The deepest active state with a layout (the root's once nothing is active) arranges them.
  const layouts = pkg.handlers.layouts ?? {};
  const keys = root.status === "running" ? line.flatMap((r) => r.path) : [root.config.key];
  const key = [...keys].reverse().find((k) => layouts[k]);
  if (!key) return column();
  try {
    return layouts[key](regions, { world });
  } catch (error) {
    return ui.column(
      [
        ui.alert(String((error as Error)?.message ?? error), "bad", {
          title: `Layout of ${key} failed`,
        }),
        column(),
      ],
      { gap: "md" },
    );
  }
}
