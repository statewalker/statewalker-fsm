// Layer 1: empty paths. Walks a library's charts by state and event keys only (no engine, no code).
//   node --experimental-transform-types --no-warnings routes.mjs <work folder> [--json out.json]
// <work>/processes/<P>/process.fsm.json (normalized by the package's normalizeChart, so the engine's
// implicit transitions — a form leaf's reask — are there), <work>/logs/check/*.trace.json (optional:
// the routes today's paths proved, replayed here to show the walker agrees with the engine).
// Semantics = @statewalker/fsm's: (state,event) → (*,event) → (state,*) → (*,*), else the final
// pseudo-state; an exit re-dispatches the same event one level up; entering a composite follows
// ["", event|*, X] down to a leaf; a spawned child is a black box with the ends its own walk reaches.
import fs from "node:fs";
import path from "node:path";

const SRC = "/home/user/statewalker-fsm/packages/fsm.process/src/definitions/index.ts";
const { normalizeChart } = await import(SRC);
const ENGINE_FAILURES = new Set(["failed", "timedOut"]);
const VISIT_CAP = Number(process.env.VISIT_CAP ?? 2); // loops with no bound: taken up to this many extra times

const work = path.resolve(process.argv[2]);
const jsonOut = process.argv.includes("--json")
  ? process.argv[process.argv.indexOf("--json") + 1]
  : undefined;
const t0 = performance.now();

// ---- load
const procs = {};
for (const p of fs.readdirSync(path.join(work, "processes"))) {
  const f = path.join(work, "processes", p, "process.fsm.json");
  if (!fs.existsSync(f)) continue;
  const { chart, problems } = normalizeChart(JSON.parse(fs.readFileSync(f, "utf8")));
  if (problems.length) console.log(`${p}: chart problems`, problems);
  procs[chart.key] = chart;
}

function Machine(chart) {
  const nodes = new Map(); // path string -> node
  const parentOf = new Map();
  const index = (s, parent) => {
    s._parent = parent;
    s._trans = new Map();
    for (const [from, ev, to] of s.transitions ?? []) {
      if (!s._trans.has(from)) s._trans.set(from, new Map());
      s._trans.get(from).set(ev, to);
    }
    s._kids = new Map((s.states ?? []).map((c) => [c.key, c]));
    for (const c of s.states ?? []) index(c, s);
  };
  index(chart);
  const lookup = (parent, key) => {
    for (let p = parent; p; p = p._parent) if (p._kids.has(key)) return p._kids.get(key);
    return undefined;
  };
  const resolve = (parent, from, ev) => {
    for (const [f, e] of [
      [from, ev],
      ["*", ev],
      [from, "*"],
      ["*", "*"],
    ]) {
      const t = parent._trans.get(f)?.get(e);
      if (t !== undefined) return t;
    }
    return "";
  };
  const explicit = (parent, from, ev) =>
    parent._trans.get(from)?.has(ev) || parent._trans.get("*")?.has(ev);
  // stack: array of nodes (root first)
  const descend = (stack, ev, entered) => {
    for (;;) {
      const top = stack.at(-1);
      if (!top.states?.length) return { stack };
      const t = resolve(top, "", ev);
      if (t === "")
        return { stack, problem: `composite ${top.key} has no initial transition for ${ev}` };
      const n = lookup(top, t);
      if (!n) return { stack, problem: `unknown state ${t}` };
      stack = [...stack, n];
      entered.push(t);
    }
  };
  const start = () => {
    const entered = [chart.key];
    return { ...descend([chart], "*", entered), entered };
  };
  // dispatch ev at the leaf of stack: { stack?, end?, entered, exited, implicit: [levels that bubbled without an explicit route] }
  const dispatch = (stack, ev) => {
    const exited = [];
    const implicit = [];
    for (let i = stack.length - 1; i >= 1; i--) {
      const parent = stack[i - 1];
      if (!explicit(parent, stack[i].key, ev) && !explicit(parent, stack[i].key, "*"))
        implicit.push(`${parent.key}/${stack[i].key}:${ev}`);
      const t = resolve(parent, stack[i].key, ev);
      if (t !== "") {
        const n = lookup(parent, t);
        if (!n) return { problem: `unknown target ${t}`, entered: [], exited };
        const entered = [t];
        const r = descend([...stack.slice(0, i), n], ev, entered);
        return { ...r, entered, exited, implicit };
      }
      exited.push(stack[i].key);
    }
    return { end: ev, entered: [], exited, implicit };
  };
  // the events a leaf can emit, by key manipulation only
  const emits = (stack) => {
    const leaf = stack.at(-1);
    const parent = stack.at(-2);
    const evs = new Set();
    for (const [e] of parent?._trans.get(leaf.key) ?? []) if (e !== "*") evs.add(e);
    for (const r of leaf.table ?? []) evs.add(r.event);
    if (leaf.rounds) {
      evs.add(leaf.rounds.event ?? "revise");
      evs.add(leaf.rounds.onExhausted);
    }
    return [...evs];
  };
  return { chart, start, dispatch, emits, lookup };
}

const machines = Object.fromEntries(Object.entries(procs).map(([k, c]) => [k, Machine(c)]));
const keyOf = (stack) => stack.map((s) => s.key).join("/");
const leafPairs = (m) => {
  // every (leaf path, event) the chart gives
  const out = [];
  const walk = (stack) => {
    const top = stack.at(-1);
    if (!top.states?.length) {
      for (const e of m.emits(stack)) out.push(`${keyOf(stack)}:${e}`);
      return;
    }
    for (const c of top.states) walk([...stack, c]);
  };
  walk([m.chart]);
  return out;
};

// Rounds: a counter per visit of a leaf with rounds (or a form reask with rounds), reset by any other event.
function step(m, cfg, ev) {
  const leaf = cfg.stack.at(-1);
  const r = leaf.rounds;
  const loopEv = r ? (r.event ?? "revise") : undefined;
  const reaskBound = r && leaf.asks && !leaf.agent; // a form leaf's rounds bound its re-asks
  const sendEv = reaskBound ? "reask" : loopEv;
  if (r) {
    if (ev === sendEv && cfg.counter >= r.max - 1) return undefined; // the max-th failing call fires onExhausted instead
    if (
      ev === r.onExhausted &&
      cfg.counter !== r.max - 1 &&
      !(m.chart && leaf.table?.some((x) => x.event === ev))
    )
      return undefined;
  }
  const d = m.dispatch(cfg.stack, ev);
  if (d.problem) return { problem: d.problem };
  const counter =
    ev === sendEv && d.stack && keyOf(d.stack) === keyOf(cfg.stack) ? cfg.counter + 1 : 0;
  return {
    cfg: d.end !== undefined ? { end: ev } : { stack: d.stack, counter },
    entered: d.entered,
    implicit: d.implicit,
  };
}
const cfgKey = (c) => (c.end !== undefined ? `END:${c.end}` : `${keyOf(c.stack)}#${c.counter}`);

function explore(m) {
  const s = m.start();
  const init = { stack: s.stack, counter: 0 };
  const nodes = new Map([[cfgKey(init), init]]);
  const edges = new Map(); // key -> [{ev, to, pair}]
  const problems = [];
  const implicit = new Set();
  const q = [init];
  while (q.length) {
    const c = q.shift();
    const k = cfgKey(c);
    if (c.end !== undefined) continue;
    const out = [];
    for (const ev of m.emits(c.stack)) {
      const r = step(m, c, ev);
      if (!r) continue;
      if (r.problem) {
        problems.push(`${keyOf(c.stack)}:${ev}: ${r.problem}`);
        continue;
      }
      for (const i of r.implicit) implicit.add(i);
      const tk = cfgKey(r.cfg);
      out.push({ ev, to: tk, pair: `${keyOf(c.stack)}:${ev}`, entered: r.entered });
      if (!nodes.has(tk)) {
        nodes.set(tk, r.cfg);
        q.push(r.cfg);
      }
    }
    edges.set(k, out);
  }
  return { init: cfgKey(init), nodes, edges, problems, implicit: [...implicit] };
}

// shortest paths
function bfs(g, from, accept, allowed = () => true) {
  const prev = new Map([[from, null]]);
  const q = [from];
  while (q.length) {
    const k = q.shift();
    if (accept(k)) {
      const route = [];
      for (let x = k; prev.get(x); x = prev.get(x).from) route.unshift(prev.get(x).edge);
      return route;
    }
    for (const e of g.edges.get(k) ?? []) {
      if (!allowed(e)) continue;
      if (!prev.has(e.to)) {
        prev.set(e.to, { from: k, edge: e });
        q.push(e.to);
      }
    }
  }
  return undefined;
}
const isEnd = (k) => k.startsWith("END:");

function routesFor(name) {
  const m = machines[name];
  const g = explore(m);
  const allPairs = new Set(leafPairs(m));
  const reachedPairs = new Set();
  for (const es of g.edges.values()) for (const e of es) reachedPairs.add(e.pair);
  const states = new Set();
  const visitAll = (s, p) => {
    states.add(p ? `${p}/${s.key}` : s.key);
    for (const c of s.states ?? []) visitAll(c, p ? `${p}/${s.key}` : s.key);
  };
  visitAll(m.chart, "");
  const entered = new Set();
  for (const k of g.nodes.keys())
    if (!isEnd(k)) {
      const parts = k.split("#")[0].split("/");
      for (let i = 1; i <= parts.length; i++) entered.add(parts.slice(0, i).join("/"));
    }
  const unreachable = [...states].filter((s) => !entered.has(s));
  // dead ends: configs with no way to an end
  const deadEnds = [];
  for (const k of g.nodes.keys()) if (!isEnd(k) && !bfs(g, k, isEnd)) deadEnds.push(k);
  const ends = [...new Set([...g.nodes.keys()].filter(isEnd).map((k) => k.slice(4)))];
  // covering set: every pair once (prefix + suffix), every end, loops 1 and bound times
  const routes = [];
  const seen = new Set();
  const add = (kind, r) => {
    const sig = r.map((e) => e.pair).join(" ");
    if (seen.has(sig)) {
      const o = routes.find((x) => x.route.join(" ") === sig);
      if (!o.kind.includes(kind)) o.kind += `+${kind}`;
      return;
    }
    seen.add(sig);
    routes.push({ kind, route: r.map((e) => e.pair), end: r.at(-1)?.to.slice(4) });
  };
  for (const [k, es] of g.edges) {
    for (const e of es) {
      const pre = bfs(g, g.init, (x) => x === k);
      const suf = isEnd(e.to) ? [] : bfs(g, e.to, isEnd);
      if (pre && suf) add(ENGINE_FAILURES.has(e.ev) ? "failure" : "pair", [...pre, e, ...suf]);
    }
  }
  // rounds loops: exhausting each bounded leaf (the walk's counters already make revise×(max-1) + onExhausted a route)
  for (const [k, c] of g.nodes) {
    if (isEnd(k) || !c.stack.at(-1).rounds || c.counter !== 0) continue;
    const leaf = c.stack.at(-1);
    const ex = leaf.rounds.onExhausted;
    const pre = bfs(g, g.init, (x) => x === k);
    let at = k;
    const loop = [];
    for (;;) {
      const es = g.edges.get(at) ?? [];
      const ee = es.find((e) => e.ev === ex);
      const send = es.find(
        (e) =>
          e.to.split("#")[0] === at.split("#")[0] &&
          e.ev !== ex &&
          Number(e.to.split("#")[1]) > Number(at.split("#")[1]),
      );
      if (ee && !send) {
        loop.push(ee);
        break;
      }
      if (!send) break;
      loop.push(send);
      at = send.to;
    }
    const suf = loop.length && !isEnd(loop.at(-1).to) ? bfs(g, loop.at(-1).to, isEnd) : [];
    if (pre && loop.length && suf) add("bound", [...pre, ...loop, ...suf]);
  }
  // cycles across states (SCCs of the config graph minus self-loops): taken once and VISIT_CAP times
  const sccs = tarjan(g);
  const cycles = [];
  for (const scc of sccs) {
    if (scc.length < 2) continue;
    const set = new Set(scc);
    const back = [];
    for (const k of scc)
      for (const e of g.edges.get(k))
        if (set.has(e.to) && e.to !== k && k.endsWith("#0") && e.to.endsWith("#0"))
          back.push([k, e]);
    const done = new Set();
    for (const [k, e] of back) {
      const ret = bfs(
        g,
        e.to,
        (x) => x === k,
        (x) => set.has(x.to),
      );
      if (!ret) continue;
      const cyc = [e, ...ret];
      const sig = [...new Set(cyc.map((x) => x.pair))].sort().join(" ");
      if (done.has(sig)) continue;
      done.add(sig);
      cycles.push(cyc.map((x) => x.pair));
      const pre = bfs(g, g.init, (x) => x === k); // the cycle starts and ends at the back edge's source
      const suf = bfs(g, k, isEnd);
      if (!pre || !suf) continue;
      for (let n = 1; n <= VISIT_CAP; n++)
        add(`loop×${n}`, [...pre, ...Array(n).fill(cyc).flat(), ...suf]);
    }
  }
  // spawned children: black boxes — the ends their rules name must be ends the child reaches
  const spawnProblems = [];
  const walkSpawns = (s) => {
    if (s.spawn || s.spawns) {
      const child = s.spawn?.process ?? s.spawns?.[0];
      const named = new Set();
      for (const r of s.table ?? [])
        for (const mm of r.when.matchAll(/\.end\s*[!=]=\s*"([^"]+)"/g)) named.add(mm[1]);
      const cm = machines[child];
      if (!cm) spawnProblems.push(`${s.key}: spawns ${child}, not in the library`);
      else {
        const cg = explore(cm);
        const cends = new Set([...cg.nodes.keys()].filter(isEnd).map((k) => k.slice(4)));
        for (const n of named)
          if (!cends.has(n))
            spawnProblems.push(
              `${s.key}: tests child end ${n}, which ${child} never reaches (${[...cends].join(", ")})`,
            );
      }
    }
    for (const c of s.states ?? []) walkSpawns(c);
  };
  walkSpawns(m.chart);
  return {
    m,
    g,
    allPairs,
    reachedPairs,
    unreachable,
    deadEnds,
    ends,
    routes,
    cycles,
    spawnProblems,
  };
}

function tarjan(g) {
  let idx = 0;
  const st = [];
  const on = new Set();
  const ix = new Map();
  const low = new Map();
  const out = [];
  const strong = (v) => {
    ix.set(v, idx);
    low.set(v, idx++);
    st.push(v);
    on.add(v);
    for (const e of g.edges.get(v) ?? []) {
      if (!ix.has(e.to)) {
        strong(e.to);
        low.set(v, Math.min(low.get(v), low.get(e.to)));
      } else if (on.has(e.to)) low.set(v, Math.min(low.get(v), ix.get(e.to)));
    }
    if (low.get(v) === ix.get(v)) {
      const c = [];
      let w;
      do {
        w = st.pop();
        on.delete(w);
        c.push(w);
      } while (w !== v);
      out.push(c);
    }
  };
  for (const k of g.nodes.keys()) if (!ix.has(k)) strong(k);
  return out;
}

// count all routes with every state visited at most 1+VISIT_CAP times (with rounds counters), capped
function countRoutes(name, cap = 2_000_000) {
  const m = machines[name];
  const g = explore(m);
  let n = 0;
  const visits = new Map();
  const dfs = (k) => {
    if (n >= cap) return;
    if (isEnd(k)) {
      n++;
      return;
    }
    const st = k.split("#")[0];
    const v = visits.get(st) ?? 0;
    if (v > VISIT_CAP + 3) return; // rounds counters bound self-loops; other states at most 1+VISIT_CAP visits... (+3 for revise rounds)
    visits.set(st, v + 1);
    for (const e of g.edges.get(k)) {
      const tst = e.to.split("#")[0];
      if (!isEnd(e.to) && tst !== st && (visits.get(tst) ?? 0) > VISIT_CAP) continue;
      dfs(e.to);
    }
    visits.set(st, v);
  };
  dfs(g.init);
  return n >= cap ? `≥${cap}` : n;
}

// replay today's proved routes (the traces) by keys alone
function replay(trace, procName) {
  const m = machines[procName];
  const s = m.start();
  let stack = s.stack;
  const pairs = [];
  const mism = [];
  const steps = trace.steps ?? trace;
  if (JSON.stringify(steps[0].entered) !== JSON.stringify(s.entered))
    mism.push(`start: engine ${steps[0].entered} walker ${s.entered}`);
  let end;
  for (const st of steps.slice(1)) {
    if (!stack) {
      mism.push(`step after end: ${st.event}`);
      break;
    }
    if (keyOf(stack) !== st.from.join("/"))
      mism.push(`at ${keyOf(stack)} engine was at ${st.from.join("/")}`);
    pairs.push(`${keyOf(stack)}:${st.event}`);
    const d = m.dispatch(stack, st.event);
    if (JSON.stringify(d.entered) !== JSON.stringify(st.entered))
      mism.push(`${st.event}: engine entered [${st.entered}] walker [${d.entered}]`);
    stack = d.stack;
    if (d.end !== undefined) end = d.end;
  }
  return { pairs, end, mism };
}

// ---- conformance with Formalize's model (logs/model/states.json): every model edge s→X is a chart move from leaf s to leaf X
// (or to the end X), and every chart move between model states is a model edge. Pure key manipulation.
function conformance(name, model) {
  const m = machines[name];
  const g = explore(m);
  const moves = new Map(); // leaf -> Set(target leaf | END:x)
  for (const [k, es] of g.edges) {
    if (isEnd(k)) continue;
    const leaf = k.split("#")[0].split("/").at(-1);
    for (const e of es) {
      const t = isEnd(e.to) ? e.to : e.to.split("#")[0].split("/").at(-1);
      if (!moves.has(leaf)) moves.set(leaf, new Set());
      moves.get(leaf).add(isEnd(t) ? t : t);
    }
  }
  const ids = new Set(model.states.map((s) => s.id));
  const FAIL = new Set(["END:failed", "END:timedOut", "END:checkFailed", "END:childFailed"]);
  // a chart leaf the model does not name (a code step the chart added: JoinSections, Publish) is passed through
  const close = (t, seen = new Set()) => {
    if (t.startsWith("END:") || ids.has(t) || seen.has(t) || !moves.has(t)) return [t];
    seen.add(t);
    return [...moves.get(t)].filter((x) => !FAIL.has(x) && x !== t).flatMap((x) => close(x, seen));
  };
  for (const [leaf, ts] of moves)
    moves.set(leaf, new Set([...ts].flatMap((t) => (FAIL.has(t) ? [t] : close(t)))));
  const endNames = new Set((model.ends ?? []).map((e) => e.name));
  const missing = [],
    extra = [];
  for (const s of model.states) {
    if (!moves.has(s.id)) continue; // a state of another process
    for (const n of s.next ?? []) {
      const want = endNames.has(n.to) || !ids.has(n.to) ? `END:${n.to}` : n.to;
      if (!moves.get(s.id).has(want)) missing.push(`${s.id} → ${n.to} (${n.when})`);
    }
  }
  for (const [leaf, ts] of moves) {
    const ms = model.states.find((s) => s.id === leaf);
    if (!ms) continue;
    const allowed = new Set(
      (ms.next ?? []).map((n) => (endNames.has(n.to) || !ids.has(n.to) ? `END:${n.to}` : n.to)),
    );
    for (const t of ts) {
      if (
        t === "END:failed" ||
        t === "END:timedOut" ||
        t === "END:checkFailed" ||
        t === "END:childFailed" ||
        t === leaf
      )
        continue;
      if (!allowed.has(t)) extra.push(`${leaf} → ${t.replace("END:", "end ")}`);
    }
  }
  return { missing, extra };
}

// ---- report
const report = { work, processes: {} };
const tracesDir = path.join(work, "logs", "check");
const traces = fs.existsSync(tracesDir)
  ? fs.readdirSync(tracesDir).filter((f) => f.endsWith(".trace.json"))
  : [];
for (const name of Object.keys(machines)) {
  const r = routesFor(name);
  const proved = new Set();
  const provedEnds = new Set();
  const replays = [];
  for (const f of traces) {
    const t = JSON.parse(fs.readFileSync(path.join(tracesDir, f), "utf8"));
    const lists = [];
    if (t.steps?.[0]?.entered?.[0] === name) lists.push(t.steps);
    for (const inst of Object.values(t.instances ?? {}))
      if (inst[0]?.entered?.[0] === name) lists.push(inst);
    for (const steps of lists) {
      const rp = replay(steps, name);
      for (const p of rp.pairs) proved.add(p);
      if (rp.end) provedEnds.add(rp.end);
      replays.push({ trace: f, ok: rp.mism.length === 0, mism: rp.mism, end: rp.end });
    }
  }
  const walkerPairs = new Set(r.routes.flatMap((x) => x.route));
  const out = {
    states: r.m.chart.states ? undefined : 1,
    leafPairs: r.allPairs.size,
    reachablePairs: r.reachedPairs.size,
    unreachablePairs: [...r.allPairs].filter((p) => !r.reachedPairs.has(p)),
    unreachableStates: r.unreachable,
    deadEnds: r.deadEnds,
    ends: r.ends,
    implicitBubbles: r.g.implicit,
    problems: [...r.g.problems, ...r.spawnProblems],
    cycles: r.cycles,
    routes: r.routes.length,
    routesByKind: r.routes.reduce((a, x) => {
      for (const k of x.kind.split("+")) a[k] = (a[k] ?? 0) + 1;
      return a;
    }, {}),
    allRoutesBounded: countRoutes(name),
    walkerCoversPairs: walkerPairs.size,
    traces: replays.length,
    tracesReplayedIdentically: replays.filter((x) => x.ok).length,
    replayMismatches: replays.filter((x) => !x.ok),
    provedPairs: proved.size,
    provedEnds: [...provedEnds],
    pairsNoPathProved: [...r.reachedPairs].filter((p) => !proved.has(p)),
    pairsProvedNotInWalker: [...proved].filter((p) => !walkerPairs.has(p)),
    routeList: r.routes,
  };
  const mf = path.join(work, "logs", "model", "states.json");
  if (fs.existsSync(mf))
    out.modelConformance = conformance(name, JSON.parse(fs.readFileSync(mf, "utf8")));
  report.processes[name] = out;
}
report.ms = Math.round(performance.now() - t0);
for (const [n, o] of Object.entries(report.processes)) {
  console.log(`\n== ${n}`);
  for (const [k, v] of Object.entries(o))
    if (k !== "routeList" && v !== undefined) console.log(`  ${k}: ${JSON.stringify(v)}`);
}
console.log(`\ntime: ${report.ms} ms (load + walk + replay)`);
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(report, null, 1));

// self-check: every generated route replays by keys from the start to its end
let bad = 0;
for (const [name, o] of Object.entries(report.processes)) {
  const m = machines[name];
  for (const r of o.routeList) {
    let stack = m.start().stack;
    let ok = true;
    for (const p of r.route) {
      const at = p.slice(0, p.lastIndexOf(":"));
      if (!stack || keyOf(stack) !== at) {
        ok = false;
        break;
      }
      stack = m.dispatch(stack, p.slice(p.lastIndexOf(":") + 1)).stack;
    }
    if (!ok || stack) bad++;
  }
}
console.log(`generated routes that do not replay: ${bad}`);
// greedy set cover: how few of the generated routes cover every pair (failures excluded / included)
for (const [name, o] of Object.entries(report.processes)) {
  const cover = (pred) => {
    const rs = o.routeList.filter(pred).map((r) => new Set(r.route));
    const need = new Set(rs.flatMap((r) => [...r]));
    let n = 0;
    while (need.size) {
      let best = null,
        bs = 0;
      for (const r of rs) {
        const c = [...r].filter((p) => need.has(p)).length;
        if (c > bs) {
          bs = c;
          best = r;
        }
      }
      for (const p of best) need.delete(p);
      n++;
    }
    return n;
  };
  console.log(
    `${name}: min covering routes ${cover((r) => !/^failure/.test(r.kind))} (+ failures: ${cover(() => true)})`,
  );
}
