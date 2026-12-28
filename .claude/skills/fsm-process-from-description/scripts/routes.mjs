// Layer 1, routes: walks every chart of a library by its state and event keys alone (no code run, no engine run).
//   node routes.mjs <work> [--json <file>] [--list]
// It checks that every state is reachable, that every configuration has a way to an end, that every event a leaf
// sends has a transition at its own level (an event that bubbles out unrouted leaves somewhere nobody chose), that a
// spawning state tests only ends its child reaches, and that the chart's moves are the model's (<work>/logs/model/
// states.json, when there). It builds covering routes (every pair with a shortest prefix and suffix, every `rounds`
// bound, every loop taken once and VISIT_CAP times), replays each trace in <work>/logs/check/*.trace.json by keys
// (the walker must enter what the engine entered) and lists the state:event pairs no trace takes.
// Semantics are @statewalker/fsm's: (state,event) → (*,event) → (state,*) → (*,*), else the final pseudo-state; an
// exit re-dispatches the same event one level up; a composite is entered on ["", event|*, X] down to a leaf; a
// spawned child is a black box with the ends its own walk reaches.
// Prints one line per finding (an error, exit 1) and indented lines for the information (unproved pairs); --list adds
// the covering routes; --json writes everything (paths-needed.mjs and cases.mjs read it).
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadEngine } from "./engine.mjs";

const ENGINE_FAILURES = new Set(["failed", "timedOut", "childFailed"]);
const VISIT_CAP = Number(process.env.VISIT_CAP ?? 2);
const keyOf = (stack) => stack.map((s) => s.key).join("/");
const isEnd = (k) => k.startsWith("END:");
const pairParts = (p) => [p.slice(0, p.lastIndexOf(":")), p.slice(p.lastIndexOf(":") + 1)];

/** The library: each process's normalized chart, manifest, prompt names and stand-in rows, by chart key. */
export async function loadLibrary(work, engine) {
  engine ??= await loadEngine();
  const dir = join(work, "processes");
  const lib = {};
  const problems = [];
  for (const p of readdirSync(dir).sort()) {
    const f = join(dir, p, "process.fsm.json");
    if (!existsSync(f)) continue;
    const { chart, problems: ps } = engine.normalizeChart(JSON.parse(readFileSync(f, "utf8")));
    for (const pr of ps ?? []) problems.push(`${p}: ${pr.message ?? JSON.stringify(pr)}`);
    const mf = join(dir, p, "process.json");
    const pd = join(dir, p, "prompts");
    const sf = join(dir, p, "scripted", "standins.json");
    lib[chart.key] = {
      chart,
      raw: JSON.parse(readFileSync(f, "utf8")),
      manifest: existsSync(mf) ? JSON.parse(readFileSync(mf, "utf8")) : {},
      // the states' prompts: a `_`-prefixed one (`_system.md`, the process's shared system prompt) is no state's, so it
      // gets no stand-in (v1.3, B2/s7: an `export const _system` broke the run copy)
      prompts: existsSync(pd)
        ? readdirSync(pd)
            .filter((x) => x.endsWith(".md") && !x.startsWith("_"))
            .map((x) => x.slice(0, -3))
        : [],
      standins: existsSync(sf) ? JSON.parse(readFileSync(sf, "utf8")) : {},
    };
  }
  return { lib, problems, engine };
}

/** The processes a state spawns (a table leaf's spawn, a code state's spawns list). */
export const spawnedBy = (s) => [
  ...(s.spawn?.process ? [s.spawn.process] : []),
  ...(s.spawns ?? []).map((x) => (typeof x === "string" ? x : x?.process)).filter(Boolean),
];

export function Machine(chart) {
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
  const resolveT = (parent, from, ev) => {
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
  const routed = (parent, from, ev) =>
    [
      [from, ev],
      ["*", ev],
      [from, "*"],
      ["*", "*"],
    ].some(([f, e]) => parent._trans.get(f)?.has(e));
  const descend = (stack, ev, entered) => {
    for (;;) {
      const top = stack.at(-1);
      if (!top.states?.length) return { stack };
      const t = resolveT(top, "", ev);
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
  const dispatch = (stack, ev) => {
    const exited = [];
    const unrouted = [];
    for (let i = stack.length - 1; i >= 1; i--) {
      const parent = stack[i - 1];
      if (!routed(parent, stack[i].key, ev)) unrouted.push(`${keyOf(stack.slice(0, i + 1))}:${ev}`);
      const t = resolveT(parent, stack[i].key, ev);
      if (t !== "") {
        const n = lookup(parent, t);
        if (!n) return { problem: `unknown target ${t}`, entered: [], exited, unrouted };
        const entered = [t];
        const r = descend([...stack.slice(0, i), n], ev, entered);
        return { ...r, entered, exited, unrouted };
      }
      exited.push(stack[i].key);
    }
    return { end: ev, entered: [], exited, unrouted };
  };
  // the events a leaf can send, from keys only: its parent's transitions from it, its table, its rounds
  const emits = (stack) => {
    const leaf = stack.at(-1);
    const parent = stack.at(-2);
    const evs = new Set();
    for (const [e] of parent?._trans.get(leaf.key) ?? []) if (e !== "*") evs.add(e);
    for (const r of leaf.table ?? []) evs.add(r.event);
    // a code leaf's declared events (its trigger returns them), the engine's own aside
    if (!leaf.table && leaf.events && !Array.isArray(leaf.events))
      for (const e of Object.keys(leaf.events))
        if (!ENGINE_FAILURES.has(e) && e !== "cancel") evs.add(e);
    if (leaf.rounds) {
      evs.add(leaf.rounds.event ?? "revise");
      evs.add(leaf.rounds.onExhausted);
    }
    return [...evs];
  };
  return { chart, start, dispatch, emits };
}

// A rounds counter per visit of a leaf with rounds, reset by any other event: the max-th failing round fires onExhausted.
function step(m, cfg, ev) {
  const leaf = cfg.stack.at(-1);
  const r = leaf.rounds;
  const sendEv = r ? (r.event ?? (leaf.asks && !leaf.agent ? "reask" : "revise")) : undefined;
  if (r) {
    if (ev === sendEv && cfg.counter >= r.max - 1) return undefined;
    if (
      ev === r.onExhausted &&
      cfg.counter !== r.max - 1 &&
      !leaf.table?.some((x) => x.event === ev)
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
    unrouted: d.unrouted,
  };
}
const cfgKey = (c) => (c.end !== undefined ? `END:${c.end}` : `${keyOf(c.stack)}#${c.counter}`);

export function explore(m) {
  const s = m.start();
  const problems = s.problem ? [`start: ${s.problem}`] : [];
  const init = { stack: s.stack, counter: 0 };
  const nodes = new Map([[cfgKey(init), init]]);
  const edges = new Map();
  const unrouted = new Set();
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
      for (const u of r.unrouted) unrouted.add(u);
      const tk = cfgKey(r.cfg);
      out.push({ ev, to: tk, pair: `${keyOf(c.stack)}:${ev}`, entered: r.entered });
      if (!nodes.has(tk)) {
        nodes.set(tk, r.cfg);
        q.push(r.cfg);
      }
    }
    edges.set(k, out);
  }
  return { init: cfgKey(init), nodes, edges, problems, unrouted: [...unrouted] };
}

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
      if (!allowed(e) || prev.has(e.to)) continue;
      prev.set(e.to, { from: k, edge: e });
      q.push(e.to);
    }
  }
  return undefined;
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

function leafPairs(m) {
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
}

function walkProcess(name, machines) {
  const m = machines[name];
  const g = explore(m);
  const reached = new Set();
  for (const es of g.edges.values()) for (const e of es) reached.add(e.pair);
  const states = [];
  const visitAll = (s, p) => {
    const k = p ? `${p}/${s.key}` : s.key;
    states.push(k);
    for (const c of s.states ?? []) visitAll(c, k);
  };
  visitAll(m.chart, "");
  const entered = new Set();
  for (const k of g.nodes.keys())
    if (!isEnd(k)) {
      const parts = k.split("#")[0].split("/");
      for (let i = 1; i <= parts.length; i++) entered.add(parts.slice(0, i).join("/"));
    }
  const unreachable = states.filter((s) => !entered.has(s));
  const deadEnds = [...g.nodes.keys()].filter((k) => !isEnd(k) && !bfs(g, k, isEnd));
  const ends = [...new Set([...g.nodes.keys()].filter(isEnd).map((k) => k.slice(4)))];
  const routes = [];
  const seen = new Map();
  const add = (kind, r) => {
    const sig = r.map((e) => e.pair).join(" ");
    const o = seen.get(sig);
    if (o) {
      if (!o.kind.split("+").includes(kind)) o.kind += `+${kind}`;
      return;
    }
    const route = { kind, route: r.map((e) => e.pair), end: r.at(-1)?.to.slice(4) };
    seen.set(sig, route);
    routes.push(route);
  };
  const toEnd = (k) => (isEnd(k) ? [] : bfs(g, k, isEnd));
  for (const [k, es] of g.edges)
    for (const e of es) {
      const pre = bfs(g, g.init, (x) => x === k);
      const suf = toEnd(e.to);
      if (pre && suf) add(ENGINE_FAILURES.has(e.ev) ? "failure" : "pair", [...pre, e, ...suf]);
    }
  // each bounded leaf exhausted: its send-backs to the bound, then onExhausted
  for (const [k, c] of g.nodes) {
    if (isEnd(k) || !c.stack.at(-1).rounds || c.counter !== 0) continue;
    const ex = c.stack.at(-1).rounds.onExhausted;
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
    const suf = loop.length ? toEnd(loop.at(-1).to) : undefined;
    if (pre && loop.length && suf) add("bound", [...pre, ...loop, ...suf]);
  }
  // loops across states: taken once and VISIT_CAP times
  const cycles = [];
  for (const scc of tarjan(g)) {
    if (scc.length < 2) continue;
    const set = new Set(scc);
    const done = new Set();
    for (const k of scc)
      for (const e of g.edges.get(k))
        if (set.has(e.to) && e.to !== k && k.endsWith("#0") && e.to.endsWith("#0")) {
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
          const pre = bfs(g, g.init, (x) => x === k);
          const suf = toEnd(k);
          if (pre && suf)
            for (let n = 1; n <= VISIT_CAP; n++)
              add(`loop×${n}`, [...pre, ...Array(n).fill(cyc).flat(), ...suf]);
        }
  }
  // a spawning state's rules test only ends its child reaches
  const childEnds = [];
  const walkSpawns = (s) => {
    for (const child of spawnedBy(s)) {
      const named = new Set();
      for (const r of s.table ?? [])
        for (const mm of String(r.when).matchAll(/\.end\s*[!=]=\s*"([^"]+)"/g)) named.add(mm[1]);
      if (!machines[child]) {
        childEnds.push(`${s.key} spawns ${child}, which is not in the library`);
        continue;
      }
      const cg = explore(machines[child]);
      const reach = new Set([...cg.nodes.keys()].filter(isEnd).map((k) => k.slice(4)));
      for (const n of named)
        if (!reach.has(n))
          childEnds.push(
            `${s.key} tests the child end ${n}, which ${child} never reaches (${[...reach].join(", ")})`,
          );
    }
    for (const c of s.states ?? []) walkSpawns(c);
  };
  walkSpawns(m.chart);
  return {
    g,
    pairs: new Set(leafPairs(m)),
    reached,
    unreachable,
    deadEnds,
    ends,
    routes,
    cycles,
    childEnds,
  };
}

function cover(routeList) {
  const rs = routeList.map((r) => ({ r, set: new Set(r.route) }));
  const need = new Set(rs.flatMap((x) => [...x.set]));
  const out = [];
  while (need.size) {
    let best;
    let bs = 0;
    for (const x of rs) {
      const c = [...x.set].filter((p) => need.has(p)).length;
      if (c > bs) [bs, best] = [c, x];
    }
    for (const p of best.set) need.delete(p);
    out.push(best.r);
  }
  return out;
}

function replay(m, steps) {
  const s = m.start();
  let stack = s.stack;
  const pairs = [];
  const mism = [];
  if (JSON.stringify(steps[0]?.entered) !== JSON.stringify(s.entered))
    mism.push(`start: the engine entered [${steps[0]?.entered}], the walker [${s.entered}]`);
  let end;
  for (const st of steps.slice(1)) {
    if (!stack) {
      mism.push(`a step after the end: ${st.event}`);
      break;
    }
    if (keyOf(stack) !== st.from.join("/"))
      mism.push(`at ${keyOf(stack)} the engine was at ${st.from.join("/")}`);
    pairs.push(`${keyOf(stack)}:${st.event}`);
    const d = m.dispatch(stack, st.event);
    if (JSON.stringify(d.entered) !== JSON.stringify(st.entered))
      mism.push(`${st.event}: the engine entered [${st.entered}], the walker [${d.entered}]`);
    stack = d.stack;
    if (d.end !== undefined) end = d.end;
  }
  return { pairs, end, mism };
}

const FAIL_ENDS = new Set(["END:failed", "END:timedOut", "END:checkFailed", "END:childFailed"]);
// The model's moves (logs/model/states.json: each state's next) against the chart's, between the leaves the model
// names; a chart leaf the model does not name (a join, a publish) is passed through.
function conformance(name, machines, g, model) {
  const moves = new Map();
  for (const [k, es] of g.edges) {
    if (isEnd(k)) continue;
    const leaf = k.split("#")[0].split("/").at(-1);
    for (const e of es) {
      const t = isEnd(e.to) ? e.to : e.to.split("#")[0].split("/").at(-1);
      if (!moves.has(leaf)) moves.set(leaf, new Set());
      moves.get(leaf).add(t);
    }
  }
  const ids = new Set((model.states ?? []).map((s) => s.id));
  const close = (t, seen = new Set()) => {
    if (isEnd(t) || ids.has(t) || seen.has(t) || !moves.has(t)) return [t];
    seen.add(t);
    return [...moves.get(t)]
      .filter((x) => !FAIL_ENDS.has(x) && x !== t)
      .flatMap((x) => close(x, seen));
  };
  for (const [leaf, ts] of moves)
    moves.set(leaf, new Set([...ts].flatMap((t) => (FAIL_ENDS.has(t) ? [t] : close(t)))));
  const endNames = new Set((model.ends ?? []).map((e) => e.name));
  const target = (to) => (endNames.has(to) || !ids.has(to) ? `END:${to}` : to);
  const out = [];
  for (const s of model.states ?? []) {
    if (!moves.has(s.id)) continue;
    for (const n of s.next ?? [])
      if (!moves.get(s.id).has(target(n.to)))
        out.push(
          `${name}/${s.id}: the model moves to ${n.to}${n.when ? ` (${n.when})` : ""}, the chart never does`,
        );
    const allowed = new Set((s.next ?? []).map((n) => target(n.to)));
    for (const t of moves.get(s.id))
      if (!FAIL_ENDS.has(t) && t !== s.id && !allowed.has(t))
        out.push(
          `${name}/${s.id}: the chart moves to ${t.replace("END:", "the end ")}, the model never does`,
        );
  }
  return out;
}

/** Layer 1 over a loaded library: findings (errors), per-process facts, and the routes. */
export function routesOf(work, loaded, { replay: doReplay = true } = {}) {
  const machines = Object.fromEntries(
    Object.entries(loaded.lib).map(([k, p]) => [k, Machine(p.chart)]),
  );
  const tracesDir = join(work, "logs", "check");
  const traces =
    doReplay && existsSync(tracesDir)
      ? readdirSync(tracesDir)
          .filter((f) => f.endsWith(".trace.json"))
          .sort()
      : [];
  const traceData = traces.map((f) => {
    try {
      return [f, JSON.parse(readFileSync(join(tracesDir, f), "utf8"))];
    } catch {
      return [f, undefined];
    }
  });
  const mf = join(work, "logs", "model", "states.json");
  const model = existsSync(mf) ? JSON.parse(readFileSync(mf, "utf8")) : undefined;
  const findings = loaded.problems.map((p) => ({
    kind: "CHART",
    where: p.split(":")[0],
    reason: p,
  }));
  const processes = {};
  for (const name of Object.keys(machines)) {
    const r = walkProcess(name, machines);
    for (const s of r.unreachable)
      findings.push({ kind: "UNREACHABLE", where: s, reason: "no route from the start enters it" });
    for (const k of r.deadEnds)
      findings.push({
        kind: "DEAD END",
        where: k.split("#")[0],
        reason: `no way to an end from here${k.endsWith("#0") ? "" : ` (round ${k.split("#")[1]})`}`,
      });
    for (const u of r.g.unrouted)
      findings.push({
        kind: "NO EXIT",
        where: pairParts(u)[0],
        reason: `${pairParts(u)[1]} has no transition at this level: it leaves the composite unrouted`,
      });
    for (const p of r.g.problems)
      findings.push({
        kind: "CHART",
        where: `${name}/${pairParts(p.split(": ")[0])[0]}`,
        reason: p,
      });
    for (const c of r.childEnds)
      findings.push({ kind: "CHILD END", where: `${name}/${c.split(" ")[0]}`, reason: c });
    const proved = new Set();
    let replayed = 0;
    for (const [f, t] of traceData) {
      if (!t) continue;
      const lists = [];
      if (t.steps?.[0]?.entered?.[0] === name) lists.push(t.steps);
      for (const inst of Object.values(t.instances ?? {}))
        if (inst?.[0]?.entered?.[0] === name) lists.push(inst);
      for (const steps of lists) {
        const rp = replay(machines[name], steps);
        replayed++;
        for (const p of rp.pairs) proved.add(p);
        for (const mm of rp.mism.slice(0, 2))
          findings.push({ kind: "REPLAY", where: name, reason: `trace ${f}: ${mm}` });
      }
    }
    if (model)
      for (const c of conformance(name, machines, r.g, model))
        findings.push({
          kind: "MODEL",
          where: c.split(":")[0],
          reason: c.slice(c.indexOf(":") + 2),
        });
    const nonFailure = r.routes.filter((x) => !/^failure/.test(x.kind));
    processes[name] = {
      pairs: r.pairs.size,
      reachablePairs: r.reached.size,
      ends: r.ends,
      cycles: r.cycles,
      routes: r.routes,
      cover: cover(nonFailure).map((x) => x.route),
      coverWithFailures: cover(r.routes).length,
      traces: replayed,
      unproved: replayed ? [...r.reached].filter((p) => !proved.has(p)) : [...r.reached],
    };
  }
  for (const f of findings) f.layer = "ROUTE";
  return { findings, processes, traces: traces.length };
}

export const findingLine = (f) =>
  `${(f.layer ?? "").padEnd(5)} ${f.kind.padEnd(11)} ${f.where}: ${f.reason}`;

async function main() {
  const argv = process.argv.slice(2);
  const work = resolve(argv[0] ?? ".");
  const jsonOut = argv.includes("--json") ? argv[argv.indexOf("--json") + 1] : undefined;
  const t0 = performance.now();
  const loaded = await loadLibrary(work);
  const r = routesOf(work, loaded, { replay: !argv.includes("--no-replay") });
  const ms = Math.round(performance.now() - t0);
  for (const f of r.findings) console.log(findingLine(f));
  const facts = Object.entries(r.processes).map(
    ([n, o]) =>
      `${n} ${o.reachablePairs} pairs, ${o.routes.length} routes (${o.cover.length} cover every pair), ${o.traces} traces`,
  );
  console.log(
    `routes: ${r.findings.length ? `${r.findings.length} finding(s)` : "ok"} (${facts.join("; ")}; ${ms} ms)`,
  );
  for (const [n, o] of Object.entries(r.processes)) {
    if (o.traces && o.unproved.length)
      console.log(
        `  unproved  ${n}: ${o.unproved.length} pair(s) no trace takes, each on a covering route: ${o.unproved.map((p) => p.slice(n.length + 1)).join(", ")}`,
      );
    if (argv.includes("--list"))
      for (const rt of o.cover)
        console.log(`  route     ${n}: ${rt.map((p) => p.slice(n.length + 1)).join(" → ")}`);
  }
  if (jsonOut) writeFileSync(jsonOut, `${JSON.stringify({ work, ms, ...r }, null, 1)}\n`);
  process.exit(r.findings.length ? 1 : 0);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
