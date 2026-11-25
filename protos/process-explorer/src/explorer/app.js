// PROTOTYPE generic explorer page: loads a process package (configs + handler maps) into the
// engine and renders what the layers hold. It knows nothing about the process itself:
//   left    the tree of states, each worker as its own sub-tree under the state that runs it
//   centre  nested state panels with charts (viz layer), then the mounted widgets (UI layer)
//   right   held and possible events (debugger), the inspected state, the log, the model
import { loadProcess } from "../engine/load.js";
import { configAt, stateLabel } from "../engine/runtime.js";
import { esc, isActivePath, renderPanels } from "./panels.js";

const PRESETS = {
  "Debug everything": { viz: true, debugger: true, actions: true, triggers: true, ui: true, autopilot: false },
  "App only (no charts)": { viz: false, debugger: false, actions: true, triggers: true, ui: true, autopilot: false },
  "Charts only (fire events by hand)": { viz: true, debugger: true, actions: false, triggers: false, ui: false, autopilot: false },
  "Actions only (decide by hand)": { viz: true, debugger: true, actions: true, triggers: false, ui: true, autopilot: false },
  "Automatic run": { viz: true, debugger: false, actions: true, triggers: true, ui: true, autopilot: true },
};

export function mountExplorer(pkg) {
  const view = { pace: 150, level: 0, inspect: undefined, tab: "events", event: undefined, flash: "", toggles: new Map() };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let engine;
  // Opening state: the most detailed level, the app running on its own (no chart, no debugger),
  // not started until the user presses Start.
  let layerFlags = { viz: false, debugger: false, actions: true, triggers: true, ui: true, autopilot: true };
  let started = false;
  const $ = (id) => document.getElementById(id);
  const on = (id) => engine.layer(id).enabled;
  const isOpen = (id, dflt) => view.toggles.get(id) ?? dflt;

  function load(level) {
    engine?.stopAll();
    for (const [key, h] of hosts) dropHost(key, h); // mount ids restart with the new engine
    view.level = level;
    engine = loadProcess(pkg, { level, layers: layerFlags, delay: (units) => sleep(view.pace * units), autopilotDelay: () => sleep(view.pace * 3) });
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

  function start() {
    started = true;
    view.inspect = view.event = undefined;
    view.flash = "";
    view.toggles.clear();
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
  const factsTable = (facts) => `<table class="facts">${Object.entries(facts ?? {}).map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(typeof v === "object" ? JSON.stringify(v) : v)}</td></tr>`).join("")}</table>`;
  const ancestors = (run) => {
    const list = [];
    for (let r = run; r; r = r.parent) list.unshift(r);
    return list;
  };
  const isEditing = (el) => el.contains(document.activeElement) && (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.activeElement.isContentEditable);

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
      h.ctl.render({ world: engine.world, mount, intent: (name, ...args) => callIntent(ph.dataset.mount, name, args) });
    }
    for (const [key, h] of hosts) if (!seen.has(key)) dropHost(key, h);
  }
  function dropHost(key, h) {
    h.ctl.destroy();
    hosts.delete(key);
  }

  // ── render ──
  let lastWhere = "";
  function render() {
    document.body.classList.toggle("no-charts", !on("viz"));
    document.body.classList.toggle("no-inspector", !on("viz") && !on("debugger"));
    $("top").innerHTML = renderTop();
    $("side").innerHTML = renderTree();
    if (on("viz")) {
      const charts = $("charts");
      const scroll = charts.scrollTop;
      const boxScroll = new Map([...charts.querySelectorAll(".chart-box")].map((b) => [b.closest("details")?.dataset.id, b.scrollLeft]));
      charts.innerHTML = renderCharts();
      charts.scrollTop = scroll;
      for (const b of charts.querySelectorAll(".chart-box")) b.scrollLeft = boxScroll.get(b.closest("details")?.dataset.id) ?? 0;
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
    if (!isEditing($("inspector"))) $("inspector").innerHTML = on("viz") || on("debugger") ? renderInspector() : "";
    if (!isEditing($("workspace"))) {
      $("workspace").innerHTML = renderWorkspace();
      attachHosts($("workspace"));
    }
  }

  function renderTop() {
    const pending = [...engine.runs.values()].reduce((n, r) => n + r.pending.length, 0);
    const dbg = engine.layer("debugger");
    return `
      <div class="brand"><b>${esc(pkg.title)}</b> <span class="proto">PROTOTYPE</span><div class="question">${esc(pkg.question)}</div></div>
      <div class="controls">
        <div class="group"><span class="glabel">Model</span>${pkg.levels.map((l, i) => `<button class="seg ${i === view.level ? "on" : ""}" data-act="level" data-level="${i}" title="${esc(l.note)}">${esc(l.name)}</button>`).join("")}</div>
        <div class="group"><span class="glabel">Layers</span>${engine.layers.map((l) => `<label class="layer ${l.enabled ? "on" : ""}" title="${esc(l.description)}"><input type="checkbox" data-act="layer" data-layer="${l.id}" ${l.enabled ? "checked" : ""}>${esc(l.label)}</label>`).join("")}
          <select data-act="preset"><option value="">Presets…</option>${Object.keys(PRESETS).map((p) => `<option>${esc(p)}</option>`).join("")}</select></div>
        <div class="group">
          <button class="primary" data-act="start">${engine.root ? "Restart" : "Start"}</button>
          ${on("debugger") ? `<select data-act="mode" title="When the debugger holds proposed events"><option value="step" ${dbg.mode === "step" ? "selected" : ""}>Hold every event</option><option value="selected" ${dbg.mode === "selected" ? "selected" : ""}>Hold in selected process</option><option value="watch" ${dbg.mode === "watch" ? "selected" : ""}>Hold nothing (watch)</option></select>
          <button data-act="continue-all" ${pending ? "" : "disabled"}>Release all (${pending})</button>` : ""}
          <label class="pace" title="Fake latency per unit of work">Pace <input type="range" min="0" max="1200" step="50" value="${view.pace}" data-act="pace"> ${view.pace} ms</label>
        </div>
      </div>
      ${view.flash ? `<div class="flash">${esc(view.flash)}</div>` : ""}`;
  }

  /** Left: the state tree. Each worker is its own sub-tree under the state that runs it. */
  function renderTree() {
    const level = pkg.levels[view.level];
    const stateNode = (run, path) => {
      const c = configAt(run.config, path);
      const id = `t:${run.id}:${path.join("/")}`;
      const active = isActivePath(run, path);
      const children = c.states ?? [];
      const workers = run.children.filter((w) => w.parentState === c.key);
      const expandable = children.length || workers.length;
      const open = path.length === 1 || isOpen(id, active || workers.includes(engine.selected) || workers.some((w) => ancestors(engine.selected).includes(w)));
      const inspected = view.inspect?.runId === run.id && view.inspect.path.join("/") === path.join("/");
      const cls = ["t-state", active && "active", !active && run.visited.has(c.key) && "visited", c.actor === "user" && "user", inspected && "inspected"].filter(Boolean).join(" ");
      return `<li><div class="${cls}">${expandable && path.length > 1 ? `<button class="caret" data-act="toggle" data-id="${esc(id)}" data-open="${open}">${open ? "▾" : "▸"}</button>` : '<span class="caret"></span>'}
          <span class="t-name" data-act="inspect" data-run="${run.id}" data-path="${esc(path.join("/"))}" title="${esc(c.key)}">${esc(stateLabel(c))}</span>${workers.length ? `<span class="t-count">⇉ ${workers.filter((w) => w.status === "done").length}/${workers.length}</span>` : ""}</div>
        ${open && expandable ? `<ul>${children.map((ch) => stateNode(run, [...path, ch.key])).join("")}${workers.map((w) => workerNode(w)).join("")}</ul>` : ""}</li>`;
    };
    /** A run's row stands for its root state: list the root's sub-states directly. */
    const rootChildren = (run) => `<ul>${(run.config.states ?? []).map((ch) => stateNode(run, [run.config.key, ch.key])).join("")}</ul>`;
    const workerNode = (w) => {
      const sel = w === engine.selected;
      const id = `w:${w.id}`;
      const open = isOpen(id, sel || ancestors(engine.selected).includes(w) || w.status === "running");
      return `<li class="t-worker"><div class="t-run ${sel ? "sel" : ""} ${w.status}"><button class="caret" data-act="toggle" data-id="${id}" data-open="${open}">${open ? "▾" : "▸"}</button><span class="dot"></span><span data-act="select-run" data-run="${w.id}">${esc(w.label.split(" · ").slice(1).join(" · ") || w.label)}</span>${w.pending.length ? ` <span class="badge">${w.pending.length}</span>` : ""}<span class="t-leaf">${w.status === "running" ? esc(w.stateLabel(w.leaf?.key)) : w.status}</span></div>
        ${open ? rootChildren(w) : ""}</li>`;
    };
    const root = engine.root;
    return `<div class="level-note"><b>${esc(level.name)}</b><p>${esc(level.note)}</p>${view.level ? '<p class="hint">States tagged <span class="n-tag new-tag">new</span> appear at this level.</p>' : ""}</div>
      <h4>States and workers</h4>
      ${root ? `<div class="t-run ${root === engine.selected ? "sel" : ""} ${root.status}" data-act="select-run" data-run="${root.id}"><span class="dot"></span>${esc(root.label)}${root.pending.length ? ` <span class="badge">${root.pending.length}</span>` : ""}<span class="t-leaf">${root.status === "running" ? esc(root.stateLabel(root.leaf?.key)) : root.status}</span></div><div class="tree">${rootChildren(root)}</div>` : ""}`;
  }

  /** Centre top: the selected run as nested state panels. */
  function renderCharts() {
    const run = engine.selected;
    if (!run) return "";
    const crumbs = ancestors(run)
      .map((r) => (r === run ? `<b>${esc(r.label)}</b>` : `<a data-act="select-run" data-run="${r.id}">${esc(r.label)}</a>${r.children.includes(ancestors(run)[ancestors(run).indexOf(r) + 1]) ? ` › ${esc(r.stateLabel(ancestors(run)[ancestors(run).indexOf(r) + 1].parentState))} ⇉` : ""}`))
      .join(" ");
    return `<div class="charts-head"><div class="crumbs">${crumbs}</div><div class="legend"><span class="lg active">active</span><span class="lg visited">visited</span><span class="lg cand">possible event</span><span class="lg pend">held event: click to release</span><span class="lg last">last event</span></div></div>
      ${renderPanels(run, { isOpen, newKeys: newKeys(), inspected: view.inspect ? `${view.inspect.runId}:${view.inspect.path.join("/")}` : undefined, lit: true })}`;
  }

  function renderInspector() {
    const run = engine.selected;
    const tabs = [on("debugger") && ["events", "Events"], on("viz") && ["state", "State"], ["log", "Log"], on("viz") && ["model", "Model"]].filter(Boolean);
    if (!tabs.some(([id]) => id === view.tab)) view.tab = tabs[0][0];
    const body = !run ? '<div class="hint">No run.</div>' : { events: inspectEvents, state: inspectState, log: inspectLog, model: inspectModel }[view.tab](run);
    return `<div class="tabs">${tabs.map(([id, l]) => `<button class="tab ${view.tab === id ? "on" : ""}" data-act="tab" data-tab="${id}">${l}</button>`).join("")}</div><div class="ibody">${body}</div>`;
  }

  function eventCard(run, t, { pending, selected }) {
    const info = t.info ?? {};
    const chain = t.chain.map((s) => `${esc(run.stateLabel(s.from))} → ${esc(run.stateLabel(s.to))}`).join(" ⟶ ");
    return `<div class="ecard ${pending ? "pending" : ""} ${selected ? "selected" : ""}">
      <div class="ehead"><b title="${esc(t.event)}">${esc(run.eventLabel(t.event))}</b> <span class="src">${esc(info.source ?? "?")}</span> <span class="chain">${chain}</span></div>
      <div class="cond"><span class="k">when</span> ${esc(info.condition ?? "no condition recorded")}</div>
      ${info.trigger ? `<div class="cond"><span class="k">trigger</span> ${esc(info.trigger)}</div>` : ""}
      ${pending ? `<div class="why"><span class="k">why now</span> proposed by <b>${esc(pending.by)}</b>${factsTable(pending.facts)}</div><button class="primary" data-act="release" data-run="${run.id}" data-proposal="${pending.id}">Release ${esc(run.eventLabel(t.event))}</button>` : `<button class="ghost" data-act="fire" data-run="${run.id}" data-event="${esc(t.event)}" title="Dispatch it now, whatever the condition">Force</button>`}
    </div>`;
  }

  function inspectEvents(run) {
    if (run.status !== "running") return `<div class="hint">${esc(run.label)} is ${run.status}.</div>`;
    const leafDepth = run.path.length - 1;
    const cands = run.candidates().filter((c) => !run.pending.some((p) => p.event === c.event));
    const own = cands.filter((c) => c.chain[0].parentPath.length === leafDepth);
    const outer = cands.filter((c) => c.chain[0].parentPath.length !== leafDepth);
    const others = [...engine.runs.values()].filter((r) => r !== run && r.pending.length);
    const signals = run.leaf?.signals ?? [];
    return `<div class="sub">In <b>${esc(run.path.map((k) => run.stateLabel(k)).join(" › "))}</b></div>
      ${run.pending.length ? `<h4>Held events (${run.pending.length})</h4>${run.pending.map((p) => eventCard(run, p, { pending: p })).join("")}` : `<div class="hint">No event proposed yet.${on("triggers") ? "" : " Triggers are off: force an event below."}</div>`}
      ${signals.length ? `<h4>Signals in this state</h4>${signals.map((s) => `<details class="sig"><summary><code>${esc(s.type)}</code>${s.name ? ` ${esc(s.name)}` : ""} <span class="hint">from ${esc(s.by)}</span></summary>${factsTable(s.result?.facts ?? s.result ?? { error: s.error })}</details>`).join("")}` : ""}
      <h4>Possible from ${esc(run.stateLabel(run.leaf?.key))}</h4>${own.map((c) => eventCard(run, c, { selected: c.event === view.event })).join("") || '<div class="hint">None.</div>'}
      ${outer.length ? `<h4>Possible from an enclosing state</h4>${outer.map((c) => eventCard(run, c, { selected: c.event === view.event })).join("")}` : ""}
      ${others.length ? `<h4>Held in other processes</h4>${others.map((r) => `<div class="run-link" data-act="select-run" data-run="${r.id}">${esc(r.label)} · ${r.pending.map((p) => esc(r.eventLabel(p.event))).join(", ")}</div>`).join("")}` : ""}`;
  }

  function inspectState(run) {
    const path = view.inspect?.runId === run.id ? view.inspect.path : run.path.length ? run.path : [run.config.key];
    const c = configAt(run.config, path);
    const out = run.outputs[c.key];
    const workers = run.children.filter((r) => r.parentState === c.key);
    const handlers = engine.layers.filter((l) => l.handlersFor({ key: c.key, path, isLeaf: !c.states?.length, config: c, run }).length).map((l) => l.label);
    return `<div class="sub">${esc(path.map((k) => run.stateLabel(k)).join(" › "))}</div><h3>${esc(stateLabel(c))}</h3>
      <dl>${[["Key", c.key], ["Actor", c.actor], ["Summary", c.summary], ["Goal", c.goal], ["Outcome", c.outcome], ["Sub-process", c.process], ["Visits", run.visited.get(c.key) ?? 0], ["Handlers", handlers.join(", ") || "none"]]
        .filter(([, v]) => v !== undefined && v !== "")
        .map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`)
        .join("")}</dl>
      ${out ? `<h4>Data produced</h4><div>${out.chips.map((x) => `<span class="chip">${esc(x)}</span>`).join(" ")}</div>` : ""}
      ${workers.length ? `<h4>Workers</h4>${workers.map((r) => `<div class="run-link" data-act="select-run" data-run="${r.id}">${esc(r.label)} · ${esc(r.status)}</div>`).join("")}` : ""}
      ${c.events ? `<h4>Events it can raise</h4>${Object.entries(c.events).map(([e, i]) => `<div class="cond"><b title="${esc(e)}">${esc(run.eventLabel(e))}</b> <span class="src">${esc(i.source)}</span> ${esc(i.condition)}</div>`).join("")}` : ""}
      ${c.transitions ? `<h4>Transitions inside</h4><pre>${c.transitions.map((t) => esc(`${t[0] ? run.stateLabel(t[0]) : "(initial)"} —${t[1] === "*" ? "" : ` ${run.eventLabel(t[1])} `}→ ${t[2] ? run.stateLabel(t[2]) : "(final)"}`)).join("\n")}</pre>` : ""}`;
  }

  function inspectLog(run) {
    return `<div class="log">${[...run.log]
      .reverse()
      .slice(0, 300)
      .map((l) => (l.proposal && l.kind === "event" ? `<details class="l ${l.kind}"><summary>${esc(l.text)}</summary>${factsTable(l.proposal.facts)}</details>` : `<div class="l ${l.kind}">${esc(l.text)}</div>`))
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
    if (!on("ui")) return `<div class="card"><div class="card-head">UI layer is off</div><p class="hint">The process runs without its widgets. Its data so far:</p><pre class="world">${esc(JSON.stringify(pkg.describeWorld(w), null, 1))}</pre></div>`;
    const shown = new Set(ancestors(engine.selected));
    const cards = engine
      .layer("ui")
      .mounted.filter((m) => shown.has(m.run))
      .map((m) => `<div class="card ${m.stop ? "stop" : ""}"><div class="card-head">${esc(m.title)}<span class="by">${m.run === root ? "" : `${esc(m.run.label)} · `}${esc(m.run.stateLabel(m.stateKey))}</span></div>${m.render(m)}</div>`);
    if (root.status !== "running") cards.push(...pkg.renderEnded(w).map((c) => `<div class="card ${c.className ?? ""}"><div class="card-head">${esc(c.title)}</div>${c.html}</div>`));
    return cards.join("") || '<div class="hint pad">No widget for this state.</div>';
  }

  // ── interaction ──
  function runIntent(el, value) {
    const a = JSON.parse(el.dataset.args || "[]");
    const name = el.dataset.intent;
    if (name === "requestRedraft") a.push(document.getElementById(`redraft-note-${el.dataset.mount}`)?.value ?? "");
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
    else if (act === "continue-all") engine.continueAll();
    else if (act === "select-run") {
      view.inspect = undefined;
      engine.select(el.dataset.run);
    } else if (act === "tab") {
      view.tab = el.dataset.tab;
      render();
    } else if (act === "release") run.commit(run.pending.find((p) => p.id === el.dataset.proposal));
    else if (act === "fire") run.force(el.dataset.event);
    else if (act === "edge") {
      e.preventDefault();
      const p = el.dataset.proposal && run.pending.find((x) => x.id === el.dataset.proposal);
      if (p) run.commit(p);
      else {
        view.event = el.dataset.event;
        if (on("debugger")) view.tab = "events";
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
      // Open the state's panel (and its parents') and show it.
      for (let i = 2; i <= path.length; i++) view.toggles.set(`p:${run.id}:${path.slice(0, i).join("/")}`, true);
      if (on("viz")) view.tab = "state";
      render();
      document.querySelector(`#charts details[data-id="${CSS.escape(`p:${run.id}:${path.join("/")}`)}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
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
    } else if (act === "mode") {
      engine.layer("debugger").mode = el.value;
      if (el.value === "watch") engine.continueAll();
      engine.changed();
    } else if (act === "pace") {
      view.pace = Number(el.value);
      render();
    } else if (act === "intent") {
      if (el.type === "checkbox") runIntent(el, el.dataset.noValue !== undefined ? undefined : el.checked ? el.dataset.checkedValue : "");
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

  document.addEventListener("focusout", () => setTimeout(() => engine.changed(), 0));

  load(pkg.levels.length - 1);
}
