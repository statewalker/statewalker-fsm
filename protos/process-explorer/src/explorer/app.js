// PROTOTYPE generic explorer page: loads a process package (configs + handler maps) into the
// engine and renders what the layers hold. It knows nothing about the process itself:
//   left    the debugger, as in a browser's sources panel: run / pause / step / restart, then the
//           processes (states, each worker as its own sub-tree), call stack, breakpoints, events
//   centre  nested state panels with charts (viz layer), then the mounted widgets (UI layer)
//   right   the inspected state, the log, the model (with the chart layer)
import { loadProcess } from "../engine/load.js";
import { configAt, stateLabel } from "../engine/runtime.js";
import { bpToggle } from "./chart.js";
import { esc, isActivePath, renderPanels } from "./panels.js";

const PRESETS = {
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

export function mountExplorer(pkg) {
  const view = {
    pace: 150,
    level: 0,
    inspect: undefined,
    tab: "state",
    event: undefined,
    flash: "",
    toggles: new Map(),
    seenBreak: undefined,
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let engine;
  // Opening state: the most detailed level, the app's layers on (no chart), and the process loaded
  // paused, as a debugger loads a program: Resume (F8) runs it, Pause stops it again.
  let layerFlags = { viz: false, actions: true, triggers: true, ui: true, autopilot: true };
  let started = true;
  const $ = (id) => document.getElementById(id);
  const on = (id) => engine.layer(id).enabled;
  const isOpen = (id, dflt) => view.toggles.get(id) ?? dflt;

  function load(level) {
    engine?.stopAll();
    for (const [key, h] of hosts) dropHost(key, h); // mount ids restart with the new engine
    view.level = level;
    engine = loadProcess(pkg, {
      level,
      layers: layerFlags,
      delay: (units) => sleep(view.pace * units),
      autopilotDelay: () => sleep(view.pace * 3),
    });
    let frame = 0;
    engine.onChange(() => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        render();
      });
    });
    if (started) start();
    else render();
  }

  /** (Re)start in debug mode: the first event waits for Resume or Step. */
  function start() {
    started = true;
    view.inspect = view.event = undefined;
    view.flash = "";
    for (const id of [...view.toggles.keys()]) if (!id.startsWith("sec:")) view.toggles.delete(id); // keep folded sections
    engine.pause();
    engine.start(pkg.newWorld());
  }

  // ── helpers ──
  const allKeys = (level) => {
    const keys = new Set();
    const visit = (c) => {
      keys.add(c.key);
      for (const child of c.states ?? []) visit(child);
    };
    visit(level.root);
    Object.values(level.processes).forEach(visit);
    return keys;
  };
  const newKeys = () => {
    if (!view.level) return new Set();
    const before = allKeys(pkg.levels[view.level - 1]);
    return new Set([...allKeys(pkg.levels[view.level])].filter((k) => !before.has(k)));
  };
  const factsTable = (facts) =>
    `<table class="facts">${Object.entries(facts ?? {})
      .map(
        ([k, v]) =>
          `<tr><th>${esc(k)}</th><td>${esc(typeof v === "object" ? JSON.stringify(v) : v)}</td></tr>`,
      )
      .join("")}</table>`;
  const ancestors = (run) => {
    const list = [];
    for (let r = run; r; r = r.parent) list.unshift(r);
    return list;
  };
  const isEditing = (el) =>
    el.contains(document.activeElement) &&
    (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) ||
      document.activeElement.isContentEditable);

  // Package hosts (pkg.hosts[name](el) → { render(ctx), destroy() }) fill `[data-host]` placeholders
  // that widgets leave. A host's element is kept across re-renders and moved into the new
  // placeholder, so whatever lives in it (a React root, an editor with its selection) survives.
  const hosts = new Map(); // "mountId:name" → { el, ctl }
  function attachHosts(container) {
    const seen = new Set();
    for (const ph of container.querySelectorAll("[data-host]")) {
      const make = pkg.hosts?.[ph.dataset.host];
      if (!make) continue;
      const key = `${ph.dataset.mount}:${ph.dataset.host}`;
      seen.add(key);
      let h = hosts.get(key);
      if (!h) {
        const el = document.createElement("div");
        el.className = "host";
        h = { el, ctl: make(el) };
        hosts.set(key, h);
      }
      ph.replaceWith(h.el);
      const mount = engine.layer("ui").mounted.find((x) => x.id === ph.dataset.mount);
      h.ctl.render({
        world: engine.world,
        mount,
        intent: (name, ...args) => callIntent(ph.dataset.mount, name, args),
      });
    }
    for (const [key, h] of hosts) if (!seen.has(key)) dropHost(key, h);
  }
  function dropHost(key, h) {
    h.ctl.destroy();
    hosts.delete(key);
  }

  // ── render ──
  let lastWhere = "";
  /** Live runs in debug mode (paused, or stopped at a breakpoint). */
  const paused = () =>
    [...engine.runs.values()].filter((r) => r.debugging && r.status === "running");

  function render() {
    // A new breakpoint hit: select the paused run and show its held events.
    const hit = engine.lastBreak;
    if (hit && hit !== view.seenBreak) {
      view.seenBreak = hit;
      engine.selectedRunId = hit.runId;
      view.inspect = undefined;
      view.toggles.set("sec:events", true);
    }
    document.body.classList.toggle("no-charts", !on("viz"));
    document.body.classList.toggle("no-inspector", !on("viz"));
    $("top").innerHTML = renderTop();
    const side = $("side");
    const sideScroll = side.scrollTop;
    side.innerHTML = renderSide();
    side.scrollTop = sideScroll;
    if (on("viz")) {
      const charts = $("charts");
      const scroll = charts.scrollTop;
      const boxScroll = new Map(
        [...charts.querySelectorAll(".chart-box")].map((b) => [
          b.closest("details")?.dataset.id,
          b.scrollLeft,
        ]),
      );
      charts.innerHTML = renderCharts();
      charts.scrollTop = scroll;
      for (const b of charts.querySelectorAll(".chart-box"))
        b.scrollLeft = boxScroll.get(b.closest("details")?.dataset.id) ?? 0;
      // Keep the active state in view: after a transition (or a run switch), bring the deepest
      // active node on the charts into view, vertically in the panel and horizontally in its chart.
      const run = engine.selected;
      const where = run ? `${run.id}:${run.path.join("/")}` : "";
      if (where !== lastWhere) {
        lastWhere = where;
        const nodes = charts.querySelectorAll(".node.active");
        nodes[nodes.length - 1]?.scrollIntoView({ block: "nearest", inline: "center" });
      }
    } else $("charts").innerHTML = "";
    if (!isEditing($("inspector"))) $("inspector").innerHTML = on("viz") ? renderInspector() : "";
    if (!isEditing($("workspace"))) {
      $("workspace").innerHTML = renderWorkspace();
      attachHosts($("workspace"));
    }
  }

  function renderTop() {
    return `
      <div class="brand"><b>${esc(pkg.title)}</b> <span class="proto">PROTOTYPE</span><div class="question">${esc(pkg.question)}</div></div>
      <div class="controls">
        <div class="group"><span class="glabel">Model</span>${pkg.levels.map((l, i) => `<button class="seg ${i === view.level ? "on" : ""}" data-act="level" data-level="${i}" title="${esc(l.note)}">${esc(l.name)}</button>`).join("")}</div>
        <div class="group"><span class="glabel">Layers</span>${engine.layers.map((l) => `<label class="layer ${l.enabled ? "on" : ""}" title="${esc(l.description)}"><input type="checkbox" data-act="layer" data-layer="${l.id}" ${l.enabled ? "checked" : ""}>${esc(l.label)}</label>`).join("")}
          <select data-act="preset"><option value="">Presets…</option>${Object.keys(PRESETS)
            .map((p) => `<option>${esc(p)}</option>`)
            .join("")}</select></div>
        <div class="group">
          <label class="pace" title="Fake latency per unit of work">Pace <input type="range" min="0" max="1200" step="50" value="${view.pace}" data-act="pace"> ${view.pace} ms</label>
        </div>
      </div>
      ${view.flash ? `<div class="flash">${esc(view.flash)}</div>` : ""}`;
  }

  /** Left: the debugger. A toolbar, then folding sections, as in a browser's sources panel. */
  function renderSide() {
    const root = engine.root;
    const run = engine.selected;
    const live = root?.status === "running";
    const stopped = paused();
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
    const bar = `<div class="dbg-bar">
        ${canResume || !live ? `<button class="dbg resume" data-act="resume-all" ${live ? "" : "disabled"} title="Resume: run automatically (F8)">▶</button>` : `<button class="dbg" data-act="pause-all" title="Pause: every process stops at its next event (F8)">⏸</button>`}
        <button class="dbg" data-act="step" ${canStep ? "" : "disabled"} title="Step: let the next event of the selected process through (F9)">⤼</button>
        <button class="dbg" data-act="start" title="Restart, paused (Ctrl+R)">↻</button>
        <button class="dbg ${engine.breakpointsActive ? "" : "on"}" data-act="bp-active" title="${engine.breakpointsActive ? "Deactivate breakpoints" : "Activate breakpoints"} (Ctrl+F8)">⊘</button>
        <span class="dbg-state ${state === "Running" ? "running" : live ? "paused" : ""}">${esc(state)}</span>
      </div>`;
    const section = (id, title, body, open = true) =>
      `<details class="sec" ${isOpen(`sec:${id}`, open) ? "open" : ""}><summary data-act="panel" data-id="sec:${id}">${title}</summary><div class="sec-body">${body}</div></details>`;
    return (
      bar +
      section("processes", "Processes", renderTree()) +
      section("stack", "Call stack", renderStack(run)) +
      section(
        "breakpoints",
        `Breakpoints${engine.breakpoints.size ? ` <span class="count">${engine.breakpoints.size}</span>` : ""}`,
        renderBreakpoints(),
      ) +
      section(
        "events",
        `Events${run?.pending.length ? ` <span class="badge">${run.pending.length}</span>` : ""}`,
        run ? inspectEvents(run) : '<div class="hint">No process.</div>',
      ) +
      section("level", `Model · ${esc(pkg.levels[view.level].name)}`, renderLevelNote(), false)
    );
  }

  function renderLevelNote() {
    const level = pkg.levels[view.level];
    return `<div class="level-note"><p>${esc(level.note)}</p>${view.level ? '<p class="hint">States tagged <span class="n-tag new-tag">new</span> appear at this level.</p>' : ""}</div>`;
  }

  /** The selected process's active states, innermost first, then the process that spawned it. */
  function renderStack(run) {
    if (!run || run.status !== "running")
      return `<div class="hint">${run ? `${esc(run.label)} is ${run.status}.` : "No process."}</div>`;
    const frames = [];
    for (let r = run; r; r = r.parent) {
      const path = r.status === "running" ? r.path : [];
      for (let i = path.length - 1; i >= 0; i--)
        frames.push(
          `<div class="frame ${r === run && i === path.length - 1 ? "top" : ""}" data-act="inspect" data-run="${r.id}" data-path="${esc(path.slice(0, i + 1).join("/"))}"><span>${esc(r.stateLabel(path[i]))}</span><span class="f-run">${esc(r.label)}</span></div>`,
        );
      if (r.parent) frames.push(`<div class="frame-sep">⇉ spawned by</div>`);
    }
    return frames.join("");
  }

  /**
   * The run a breakpoint's state is shown in: the root for its own states, else a worker of that
   * type — one paused in that state first, then a running one, then the latest.
   */
  function runForBreakpoint(path) {
    const key = path.split("/")[0];
    const runs = [...engine.runs.values()].filter((r) => r.config.key === key);
    return (
      runs.find((r) => r.debugging && r.status === "running" && r.path.join("/") === path) ??
      runs.find((r) => r.status === "running" && r.path.join("/").startsWith(path)) ??
      runs.find((r) => r.status === "running") ??
      runs.at(-1)
    );
  }

  /**
   * Every breakpoint, in the hierarchy of its states: a process type, then the states that hold
   * the breakpointed ones, in chart order. The dot removes a breakpoint, a name shows its state.
   */
  function renderBreakpoints() {
    if (!engine.breakpoints.size)
      return '<div class="hint">None. Click the dot before a state to add one.</div>';
    const level = pkg.levels[view.level];
    const configOf = (key) => (level.root.key === key ? level.root : level.processes[key]);
    const tree = new Map(); // key → { path, children }
    for (const p of engine.breakpoints) {
      let nodes = tree;
      p.split("/").forEach((k, i, parts) => {
        if (!nodes.has(k)) nodes.set(k, { path: parts.slice(0, i + 1), children: new Map() });
        nodes = nodes.get(k).children;
      });
    }
    const row = (n, config, depth) => {
      const path = n.path.join("/");
      const c = config && configAt(config, n.path);
      const label = c ? stateLabel(c) : n.path.at(-1);
      const run = runForBreakpoint(path);
      const target = run
        ? `data-act="inspect" data-run="${run.id}" data-path="${esc(path)}" title="Show ${esc(label)} in ${esc(run.label)}"`
        : `title="No ${esc(n.path[0])} process has started yet"`;
      const dot = engine.breakpoints.has(path)
        ? `<button class="bp on" data-act="bp" data-path="${esc(path)}" title="Remove the breakpoint"></button>`
        : '<span class="bp-gap">▾</span>';
      const order = (k) => c?.states?.findIndex((s) => s.key === k) ?? 0;
      const kids = [...n.children.entries()].sort(([a], [b]) => order(a) - order(b));
      const sub = kids.length
        ? `<div class="bp-kids">${kids.map(([, k]) => row(k, config, depth + 1)).join("")}</div>`
        : "";
      return `<div class="bp-row ${engine.breakpointsActive ? "" : "inactive"} ${run ? "linked" : ""} ${depth ? "" : "bp-proc"}">${dot}<span class="bp-name" ${target}>${esc(label)}</span></div>${sub}`;
    };
    return [...tree.values()].map((n) => row(n, configOf(n.path[0]), 0)).join("");
  }

  /** The state tree. Each worker is its own sub-tree under the state that runs it. */
  function renderTree() {
    const stateNode = (run, path) => {
      const c = configAt(run.config, path);
      const id = `t:${run.id}:${path.join("/")}`;
      const active = isActivePath(run, path);
      const children = c.states ?? [];
      const workers = run.children.filter((w) => w.parentState === c.key);
      const expandable = children.length || workers.length;
      const open =
        path.length === 1 ||
        isOpen(
          id,
          active ||
            workers.includes(engine.selected) ||
            workers.some((w) => ancestors(engine.selected).includes(w)),
        );
      const inspected =
        view.inspect?.runId === run.id && view.inspect.path.join("/") === path.join("/");
      const cls = [
        "t-state",
        active && "active",
        !active && run.visited.has(c.key) && "visited",
        c.actor === "user" && "user",
        inspected && "inspected",
      ]
        .filter(Boolean)
        .join(" ");
      return `<li><div class="${cls}">${expandable && path.length > 1 ? `<button class="caret" data-act="toggle" data-id="${esc(id)}" data-open="${open}">${open ? "▾" : "▸"}</button>` : '<span class="caret"></span>'}
          ${bpToggle(engine.breakpoints, path.join("/"), run)}<span class="t-name" data-act="inspect" data-run="${run.id}" data-path="${esc(path.join("/"))}" title="${esc(c.key)}">${esc(stateLabel(c))}</span>${workers.length ? `<span class="t-count">⇉ ${workers.filter((w) => w.status === "done").length}/${workers.length}</span>` : ""}</div>
        ${open && expandable ? `<ul>${children.map((ch) => stateNode(run, [...path, ch.key])).join("")}${workers.map((w) => workerNode(w)).join("")}</ul>` : ""}</li>`;
    };
    /** A run's row stands for its root state: list the root's sub-states directly. */
    const rootChildren = (run) =>
      `<ul>${(run.config.states ?? []).map((ch) => stateNode(run, [run.config.key, ch.key])).join("")}</ul>`;
    const workerNode = (w) => {
      const sel = w === engine.selected;
      const id = `w:${w.id}`;
      const open = isOpen(
        id,
        sel || ancestors(engine.selected).includes(w) || w.status === "running",
      );
      return `<li class="t-worker"><div class="t-run ${sel ? "sel" : ""} ${w.status} ${w.debugging ? "paused" : ""}"><button class="caret" data-act="toggle" data-id="${id}" data-open="${open}">${open ? "▾" : "▸"}</button><span class="dot"></span><span data-act="select-run" data-run="${w.id}">${esc(w.label.split(" · ").slice(1).join(" · ") || w.label)}</span>${w.pending.length ? ` <span class="badge">${w.pending.length}</span>` : ""}<span class="t-leaf">${w.status === "running" ? esc(w.stateLabel(w.leaf?.key)) : w.status}</span>${continueBtn(w)}</div>
        ${open ? rootChildren(w) : ""}</li>`;
    };
    const continueBtn = (r) =>
      r.status === "running" && r.debugging
        ? `<button class="mini" data-act="resume" data-run="${r.id}" title="Resume this process only">▶</button>`
        : "";
    const root = engine.root;
    return `${root ? `<div class="t-run ${root === engine.selected ? "sel" : ""} ${root.status} ${root.debugging ? "paused" : ""}" data-act="select-run" data-run="${root.id}"><span class="dot"></span>${esc(root.label)}${root.pending.length ? ` <span class="badge">${root.pending.length}</span>` : ""}<span class="t-leaf">${root.status === "running" ? esc(root.stateLabel(root.leaf?.key)) : root.status}</span>${continueBtn(root)}</div><div class="tree">${rootChildren(root)}</div>` : '<div class="hint">Not loaded.</div>'}`;
  }

  /** Centre top: the selected run as nested state panels. */
  function renderCharts() {
    const run = engine.selected;
    if (!run) return "";
    const crumbs = ancestors(run)
      .map((r) =>
        r === run
          ? `<b>${esc(r.label)}</b>`
          : `<a data-act="select-run" data-run="${r.id}">${esc(r.label)}</a>${r.children.includes(ancestors(run)[ancestors(run).indexOf(r) + 1]) ? ` › ${esc(r.stateLabel(ancestors(run)[ancestors(run).indexOf(r) + 1].parentState))} ⇉` : ""}`,
      )
      .join(" ");
    return `<div class="charts-head"><div class="crumbs">${crumbs}</div><div class="legend"><span class="lg active">active</span><span class="lg visited">visited</span><span class="lg cand">possible event</span><span class="lg pend">held event: click to release</span><span class="lg last">last event</span></div></div>
      ${renderPanels(run, { isOpen, newKeys: newKeys(), inspected: view.inspect ? `${view.inspect.runId}:${view.inspect.path.join("/")}` : undefined, lit: true, breakpoints: engine.breakpoints })}`;
  }

  function renderInspector() {
    const run = engine.selected;
    const tabs = [
      ["state", "State"],
      ["log", "Log"],
      ["model", "Model"],
    ];
    if (!tabs.some(([id]) => id === view.tab)) view.tab = tabs[0][0];
    const body = !run
      ? '<div class="hint">No run.</div>'
      : { state: inspectState, log: inspectLog, model: inspectModel }[view.tab](run);
    return `<div class="tabs">${tabs.map(([id, l]) => `<button class="tab ${view.tab === id ? "on" : ""}" data-act="tab" data-tab="${id}">${l}</button>`).join("")}</div><div class="ibody">${body}</div>`;
  }

  function eventCard(run, t, { pending, selected }) {
    const info = t.info ?? {};
    const chain = t.chain
      .map((s) => `${esc(run.stateLabel(s.from))} → ${esc(run.stateLabel(s.to))}`)
      .join(" ⟶ ");
    return `<div class="ecard ${pending ? "pending" : ""} ${selected ? "selected" : ""}">
      <div class="ehead"><b title="${esc(t.event)}">${esc(run.eventLabel(t.event))}</b> <span class="src">${esc(info.source ?? "?")}</span> <span class="chain">${chain}</span></div>
      <div class="cond"><span class="k">when</span> ${esc(info.condition ?? "no condition recorded")}</div>
      ${info.trigger ? `<div class="cond"><span class="k">trigger</span> ${esc(info.trigger)}</div>` : ""}
      ${pending ? `<div class="why"><span class="k">why now</span> proposed by <b>${esc(pending.by)}</b>${factsTable(pending.facts)}</div><button class="primary" data-act="release" data-run="${run.id}" data-proposal="${pending.id}">Release ${esc(run.eventLabel(t.event))}</button>` : `<button class="ghost" data-act="fire" data-run="${run.id}" data-event="${esc(t.event)}" title="Dispatch it now, whatever the condition">Force</button>`}
    </div>`;
  }

  function inspectEvents(run) {
    if (run.status !== "running")
      return `<div class="hint">${esc(run.label)} is ${run.status}.</div>`;
    const atBreak = engine.lastBreak?.runId === run.id && !engine.paused;
    const brk = run.debugging
      ? `<div class="paused-note"><b>${atBreak ? "Paused at a breakpoint" : "Paused"}</b> in ${esc(run.label)}. Step (F9) lets the next event through; Resume (F8) runs on.</div>`
      : "";
    const leafDepth = run.path.length - 1;
    const cands = run.candidates().filter((c) => !run.pending.some((p) => p.event === c.event));
    const own = cands.filter((c) => c.chain[0].parentPath.length === leafDepth);
    const outer = cands.filter((c) => c.chain[0].parentPath.length !== leafDepth);
    const others = [...engine.runs.values()].filter((r) => r !== run && r.pending.length);
    const signals = run.leaf?.signals ?? [];
    return `${brk}<div class="sub">In <b>${esc(run.path.map((k) => run.stateLabel(k)).join(" › "))}</b></div>
      ${run.pending.length ? `<h4>Held events (${run.pending.length})</h4>${run.pending.map((p) => eventCard(run, p, { pending: p })).join("")}` : `<div class="hint">No event proposed yet.${on("triggers") ? "" : " Triggers are off: force an event below."}</div>`}
      ${signals.length ? `<h4>Signals in this state</h4>${signals.map((s) => `<details class="sig"><summary><code>${esc(s.type)}</code>${s.name ? ` ${esc(s.name)}` : ""} <span class="hint">from ${esc(s.by)}</span></summary>${factsTable(s.result?.facts ?? s.result ?? { error: s.error })}</details>`).join("")}` : ""}
      <h4>Possible from ${esc(run.stateLabel(run.leaf?.key))}</h4>${own.map((c) => eventCard(run, c, { selected: c.event === view.event })).join("") || '<div class="hint">None.</div>'}
      ${outer.length ? `<h4>Possible from an enclosing state</h4>${outer.map((c) => eventCard(run, c, { selected: c.event === view.event })).join("")}` : ""}
      ${others.length ? `<h4>Held in other processes</h4>${others.map((r) => `<div class="run-link" data-act="select-run" data-run="${r.id}">${esc(r.label)} · ${r.pending.map((p) => esc(r.eventLabel(p.event))).join(", ")}</div>`).join("")}` : ""}`;
  }

  function inspectState(run) {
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
        (l) =>
          l.handlersFor({ key: c.key, path, isLeaf: !c.states?.length, config: c, run }).length,
      )
      .map((l) => l.label);
    return `<div class="sub">${esc(path.map((k) => run.stateLabel(k)).join(" › "))}</div><h3>${esc(stateLabel(c))}</h3>
      <dl>${[
        ["Key", c.key],
        ["Actor", c.actor],
        ["Summary", c.summary],
        ["Goal", c.goal],
        ["Outcome", c.outcome],
        ["Sub-process", c.process],
        ["Visits", run.visited.get(c.key) ?? 0],
        ["Handlers", handlers.join(", ") || "none"],
      ]
        .filter(([, v]) => v !== undefined && v !== "")
        .map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`)
        .join("")}</dl>
      ${out ? `<h4>Data produced</h4><div>${out.chips.map((x) => `<span class="chip">${esc(x)}</span>`).join(" ")}</div>` : ""}
      ${workers.length ? `<h4>Workers</h4>${workers.map((r) => `<div class="run-link" data-act="select-run" data-run="${r.id}">${esc(r.label)} · ${esc(r.status)}</div>`).join("")}` : ""}
      ${
        c.events
          ? `<h4>Events it can raise</h4>${Object.entries(c.events)
              .map(
                ([e, i]) =>
                  `<div class="cond"><b title="${esc(e)}">${esc(run.eventLabel(e))}</b> <span class="src">${esc(i.source)}</span> ${esc(i.condition)}</div>`,
              )
              .join("")}`
          : ""
      }
      ${c.transitions ? `<h4>Transitions inside</h4><pre>${c.transitions.map((t) => esc(`${t[0] ? run.stateLabel(t[0]) : "(initial)"} —${t[1] === "*" ? "" : ` ${run.eventLabel(t[1])} `}→ ${t[2] ? run.stateLabel(t[2]) : "(final)"}`)).join("\n")}</pre>` : ""}`;
  }

  function inspectLog(run) {
    return `<div class="log">${[...run.log]
      .reverse()
      .slice(0, 300)
      .map((l) =>
        l.proposal && l.kind === "event"
          ? `<details class="l ${l.kind}"><summary>${esc(l.text)}</summary>${factsTable(l.proposal.facts)}</details>`
          : `<div class="l ${l.kind}">${esc(l.text)}</div>`,
      )
      .join("")}</div>`;
  }

  function inspectModel(run) {
    return `<div class="hint">Edit the ${run.parent ? "sub-process" : "level"} model and apply: the run restarts with it. Detail a state by giving it <code>states</code> and <code>transitions</code>.</div>
      <textarea id="model-json" spellcheck="false">${esc(JSON.stringify(run.config, null, 1))}</textarea>
      <div class="actions"><button class="primary" data-act="apply-model" data-run="${run.id}">Apply and restart</button></div>`;
  }

  /** Centre bottom: the widgets the UI layer mounted for the selected run and its parents. */
  function renderWorkspace() {
    const root = engine.root;
    const w = engine.world;
    if (!root) return '<div class="hint pad">The process is not started. Press <b>Start</b>.</div>';
    if (!on("ui"))
      return `<div class="card"><div class="card-head">UI layer is off</div><p class="hint">The process runs without its widgets. Its data so far:</p><pre class="world">${esc(JSON.stringify(pkg.describeWorld(w), null, 1))}</pre></div>`;
    const shown = new Set(ancestors(engine.selected));
    const cards = engine
      .layer("ui")
      .mounted.filter((m) => shown.has(m.run))
      .map(
        (m) =>
          `<div class="card ${m.stop ? "stop" : ""}"><div class="card-head">${esc(m.title)}<span class="by">${m.run === root ? "" : `${esc(m.run.label)} · `}${esc(m.run.stateLabel(m.stateKey))}</span></div>${m.render(m)}</div>`,
      );
    if (root.status !== "running")
      cards.push(
        ...pkg
          .renderEnded(w)
          .map(
            (c) =>
              `<div class="card ${c.className ?? ""}"><div class="card-head">${esc(c.title)}</div>${c.html}</div>`,
          ),
      );
    return cards.join("") || '<div class="hint pad">No widget for this state.</div>';
  }

  // ── interaction ──
  function runIntent(el, value) {
    const a = JSON.parse(el.dataset.args || "[]");
    const name = el.dataset.intent;
    if (name === "requestRedraft")
      a.push(document.getElementById(`redraft-note-${el.dataset.mount}`)?.value ?? "");
    else if (value !== undefined) a.push(value);
    callIntent(el.dataset.mount, name, a);
  }

  function callIntent(mountId, name, args) {
    const m = engine.layer("ui").mounted.find((x) => x.id === mountId);
    // Widgets shown after the run ended have no state to report to: their intents only edit the world.
    const result = m ? m.intent(name, ...args) : pkg.handlers.intents[name](engine.world, ...args);
    view.flash = result?.error ?? "";
    engine.changed();
  }

  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (!el) return;
    const act = el.dataset.act;
    const run = el.dataset.run && engine.runs.get(el.dataset.run);
    if (act === "panel") {
      // <summary> toggles its <details>; record the choice so re-renders keep it.
      e.preventDefault();
      const details = el.parentElement;
      view.toggles.set(el.dataset.id, !details.open);
      render();
    } else if (act === "toggle") {
      view.toggles.set(el.dataset.id, el.dataset.open !== "true");
      render();
    } else if (act === "level") load(Number(el.dataset.level));
    else if (act === "start") start();
    else if (act === "resume-all") engine.resume();
    else if (act === "pause-all") engine.pause();
    else if (act === "step") engine.selected?.step();
    else if (act === "bp-active") engine.setBreakpointsActive(!engine.breakpointsActive);
    else if (act === "select-run") {
      view.inspect = undefined;
      engine.select(el.dataset.run);
    } else if (act === "tab") {
      view.tab = el.dataset.tab;
      render();
    } else if (act === "release") run.commit(run.pending.find((p) => p.id === el.dataset.proposal));
    else if (act === "fire") run.force(el.dataset.event);
    else if (act === "resume") run.resume();
    else if (act === "bp") {
      e.preventDefault(); // inside <summary>: do not fold the panel
      engine.toggleBreakpoint(el.dataset.path);
    } else if (act === "edge") {
      e.preventDefault();
      const p = el.dataset.proposal && run.pending.find((x) => x.id === el.dataset.proposal);
      if (p) run.commit(p);
      else {
        view.event = el.dataset.event;
        view.toggles.set("sec:events", true);
        render();
      }
    } else if (act === "workers") {
      const first = run.children.find((c) => c.parentState === el.dataset.state);
      if (first) engine.select(first.id);
    } else if (act === "state" || act === "inspect") {
      e.preventDefault();
      const path = el.dataset.path.split("/");
      view.inspect = { runId: run.id, path };
      if (run !== engine.selected) engine.selectedRunId = run.id;
      // Open the state's panel (and its parents') and its branch of the tree (with the workers
      // above it), then bring its node on the parent's chart into view.
      for (let i = 2; i <= path.length; i++)
        view.toggles.set(`p:${run.id}:${path.slice(0, i).join("/")}`, true);
      for (let i = 2; i < path.length; i++)
        view.toggles.set(`t:${run.id}:${path.slice(0, i).join("/")}`, true);
      for (let r = run; r?.parent; r = r.parent) {
        view.toggles.set(`w:${r.id}`, true);
        view.toggles.set(
          `t:${r.parent.id}:${r.parent.path.slice(0, r.parent.path.indexOf(r.parentState) + 1).join("/")}`,
          true,
        );
      }
      if (on("viz")) view.tab = "state";
      render();
      const sel = (s) => document.querySelector(s);
      const node = sel(
        `#charts .node[data-run="${run.id}"][data-path="${CSS.escape(path.join("/"))}"]`,
      );
      (
        node ?? sel(`#charts details[data-id="${CSS.escape(`p:${run.id}:${path.join("/")}`)}"]`)
      )?.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" });
      node?.classList.add("flash-focus");
      const row = sel("#side .t-state.inspected");
      row?.scrollIntoView({ block: "center", behavior: "smooth" });
      row?.classList.add("flash-focus");
    } else if (act === "intent" && el.tagName !== "INPUT" && el.tagName !== "SELECT") runIntent(el);
    else if (act === "apply-model") {
      try {
        const config = JSON.parse($("model-json").value);
        const level = pkg.levels[view.level];
        if (run.parent) level.processes[config.key] = config;
        else level.root = config;
        load(view.level);
      } catch (error) {
        view.flash = `Model not applied: ${error.message}`;
        render();
      }
    }
  });

  document.addEventListener("change", (e) => {
    const el = e.target.closest("[data-act]");
    if (!el) return;
    const act = el.dataset.act;
    if (act === "layer") {
      engine.setLayer(el.dataset.layer, el.checked);
      layerFlags = Object.fromEntries(engine.layers.map((l) => [l.id, l.enabled]));
    } else if (act === "preset" && el.value) {
      for (const [id, enabled] of Object.entries(PRESETS[el.value])) engine.setLayer(id, enabled);
      layerFlags = Object.fromEntries(engine.layers.map((l) => [l.id, l.enabled]));
    } else if (act === "pace") {
      view.pace = Number(el.value);
      render();
    } else if (act === "intent") {
      if (el.type === "checkbox")
        runIntent(
          el,
          el.dataset.noValue !== undefined ? undefined : el.checked ? el.dataset.checkedValue : "",
        );
      else runIntent(el, el.value);
    }
  });

  document.addEventListener("submit", (e) => {
    const form = e.target.closest("[data-act=chat]");
    if (!form) return;
    e.preventDefault();
    const m = engine.layer("ui").mounted.find((x) => x.id === form.dataset.mount);
    const text = form.elements.text.value.trim();
    if (!m || !text) return;
    m.intent("steer", form.dataset.state, text);
    form.elements.text.value = "";
  });

  // Debugger keys, as in browser dev tools: F8 resume/pause, F9 or F10 step, Ctrl+F8 breakpoints.
  document.addEventListener("keydown", (e) => {
    if (isEditing(document.body)) return;
    const live = engine.root?.status === "running";
    if (e.key === "F8" && e.ctrlKey) engine.setBreakpointsActive(!engine.breakpointsActive);
    else if (e.key === "F8" && live)
      engine.paused || paused().length ? engine.resume() : engine.pause();
    else if (e.key === "F9" || e.key === "F10") engine.selected?.step();
    else if (e.key === "r" && e.ctrlKey) start();
    else return;
    e.preventDefault();
  });

  document.addEventListener("focusout", () => setTimeout(() => engine.changed(), 0));

  load(pkg.levels.length - 1);
}
