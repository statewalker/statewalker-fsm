// Static layer 1, reachability with witnesses: for every state of every process, whether some event sequence from the
// initial state enters it, and a shortest one (its witness); the same for every end. Keys only, no code run: the walk
// is routes.mjs's (Machine and explore: @statewalker/fsm's lookup order, exits bubbling up, composites entered down to a
// leaf, a rounds counter per bounded leaf). A spawned child is a black box with the ends its own walk reaches: its
// states are witnessed inside the child, prefixed by the parent's witness to the spawning state.
//   node witness.mjs <work> [--witness]          (static.mjs runs it with the other static layers)
// Findings (one line each):
//   END UNREACHED  error    an end the root routes to ("" target) that no event sequence reaches
//   CHILD END      error    a spawning state tests a child end the child never reaches (routes.mjs)
//   UNREACHABLE    warning  a state no event sequence enters (a child's: its spawner is unreachable)
//   STUCK          warning  a reachable configuration whose leaf can send no event at all
//   DEAD END       warning  a reachable configuration from which no event sequence reaches an end
//   NO EXIT        warning  an event a leaf sends that its own level does not route (it leaves the composite unrouted)
// A witness is written `Leaf:event Leaf:event …` (the leaf keys, in order; `(start)` for the initial configuration).
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { explore, loadLibrary, Machine, spawnedBy } from "./routes.mjs";

const ENGINE_FAILURES = new Set(["failed", "timedOut", "childFailed"]);
const isEnd = (k) => k.startsWith("END:");
const stackOf = (k) => k.split("#")[0];

/** Shortest-route tree from the initial configuration: prev[node] = { from, edge }. */
function tree(g) {
  const prev = new Map([[g.init, null]]);
  const order = [g.init];
  for (let i = 0; i < order.length; i++) {
    const k = order[i];
    for (const e of g.edges.get(k) ?? []) {
      if (prev.has(e.to)) continue;
      prev.set(e.to, { from: k, edge: e });
      order.push(e.to);
    }
  }
  const routeTo = (k) => {
    if (!prev.has(k)) return undefined;
    const r = [];
    for (let x = k; prev.get(x); x = prev.get(x).from) r.unshift(prev.get(x).edge);
    return r;
  };
  return { prev, order, routeTo };
}

export const witnessText = (route) =>
  route?.length
    ? route
        .map(
          (e) =>
            `${e.pair.split(":")[0].split("/").at(-1)}:${e.pair.slice(e.pair.lastIndexOf(":") + 1)}`,
        )
        .join(" ")
    : "(start)";

/** The graph, shortest-route tree and witnesses of one process. */
export function processGraph(chart) {
  const m = Machine(chart);
  const g = explore(m);
  const t = tree(g);
  return { m, g, ...t };
}

/** Layer 1 over a loaded library: per process its state and end witnesses, and the findings. */
export function witnessesOf(loaded) {
  const graphs = {};
  for (const [name, p] of Object.entries(loaded.lib)) graphs[name] = processGraph(p.chart);
  const findings = [];
  const add = (severity, kind, where, reason) =>
    findings.push({ layer: "REACH", severity, kind, where, reason });
  // who spawns whom (the library's roots are the processes no other spawns)
  const spawners = {};
  for (const [name, p] of Object.entries(loaded.lib)) {
    const walk = (s, path) => {
      for (const c of spawnedBy(s)) (spawners[c] ??= []).push({ parent: name, path, key: s.key });
      for (const k of s.states ?? []) walk(k, `${path}/${k.key}`);
    };
    walk(p.chart, name);
  }
  const processes = {};
  for (const [name, gr] of Object.entries(graphs)) {
    const { g, order, routeTo } = gr;
    const states = {};
    const all = [];
    const walk = (s, p) => {
      const k = p ? `${p}/${s.key}` : s.key;
      all.push(k);
      for (const c of s.states ?? []) walk(c, k);
    };
    walk(loaded.lib[name].chart, "");
    // the first configuration (in shortest-route order) whose stack holds each state
    for (const k of order) {
      if (isEnd(k)) continue;
      const parts = stackOf(k).split("/");
      for (let i = 1; i <= parts.length; i++) {
        const s = parts.slice(0, i).join("/");
        if (!(s in states)) states[s] = routeTo(k);
      }
    }
    const ends = {};
    for (const k of order) if (isEnd(k)) ends[k.slice(4)] = routeTo(k);
    const declared = [
      ...new Set(
        (loaded.lib[name].chart.transitions ?? [])
          .filter((t) => t[2] === "" && t[1] !== "*")
          .map((t) => t[1]),
      ),
    ];
    processes[name] = { states, ends, declared, all, spawners: spawners[name] ?? [] };
    // findings
    for (const s of all)
      if (!(s in states))
        add("warning", "UNREACHABLE", s, "no event sequence from the start enters it");
    for (const e of declared)
      if (!(e in ends))
        add(
          ENGINE_FAILURES.has(e) ? "warning" : "error",
          "END UNREACHED",
          `${name}:${e}`,
          "the chart routes to this end and no event sequence reaches it",
        );
    const toEnd = new Set([...g.nodes.keys()].filter(isEnd));
    // backwards closure: configurations with a way to an end
    const preds = new Map();
    for (const [k, es] of g.edges)
      for (const e of es) (preds.get(e.to) ?? preds.set(e.to, []).get(e.to)).push(k);
    const q = [...toEnd];
    while (q.length)
      for (const p of preds.get(q.shift()) ?? []) if (!toEnd.has(p)) toEnd.add(p), q.push(p);
    const seenStuck = new Set();
    for (const k of order) {
      if (isEnd(k) || toEnd.has(k)) continue;
      const leaf = stackOf(k);
      if (seenStuck.has(leaf)) continue;
      seenStuck.add(leaf);
      const out = g.edges.get(k) ?? [];
      if (!out.length)
        add(
          "warning",
          "STUCK",
          leaf,
          `its leaf sends no event, so the run waits here forever (witness: ${witnessText(routeTo(k))})`,
        );
      else
        add(
          "warning",
          "DEAD END",
          leaf,
          `${k.endsWith("#0") ? "" : `round ${k.split("#")[1]}: `}no event sequence from here reaches an end (witness: ${witnessText(routeTo(k))})`,
        );
    }
    for (const u of g.unrouted) {
      const i = u.lastIndexOf(":");
      add(
        "warning",
        "NO EXIT",
        u.slice(0, i),
        `${u.slice(i + 1)} has no transition at this level: it leaves the composite unrouted`,
      );
    }
    for (const pr of g.problems) add("error", "CHART", name, pr);
  }
  // child ends a spawning state tests, against the ends its child reaches
  for (const [name, p] of Object.entries(loaded.lib)) {
    const walk = (s, path) => {
      for (const child of spawnedBy(s)) {
        if (!processes[child]) {
          add("error", "CHILD END", path, `spawns ${child}, which is not in the library`);
          continue;
        }
        for (const r of s.table ?? [])
          for (const mm of String(r.when).matchAll(/\.end\s*==\s*"([^"]+)"/g))
            if (!(mm[1] in processes[child].ends))
              add(
                "error",
                "CHILD END",
                path,
                `tests the child end ${mm[1]}, which ${child} never reaches (${Object.keys(processes[child].ends).join(", ")})`,
              );
      }
      for (const k of s.states ?? []) walk(k, `${path}/${k.key}`);
    };
    walk(p.chart, name);
  }
  // a child's states are reachable only through a reachable spawner: the parent's witness, then the child's
  const prefix = (name, seen = new Set()) => {
    const sp = processes[name].spawners;
    if (!sp.length) return { text: "", reachable: true };
    for (const s of sp) {
      if (seen.has(s.parent)) continue;
      const up = prefix(s.parent, new Set([...seen, name]));
      const w = processes[s.parent].states[s.path];
      if (up.reachable && w)
        return {
          text: `${up.text}${witnessText(w)} ⟶ ${s.key} spawns ${name}: `,
          reachable: true,
          via: s.path,
        };
    }
    return { text: "", reachable: false, via: sp[0]?.path };
  };
  for (const name of Object.keys(processes)) {
    const pre = prefix(name);
    processes[name].prefix = pre.text;
    if (!pre.reachable)
      add(
        "warning",
        "UNREACHABLE",
        name,
        `no reachable state spawns it (spawned by ${processes[name].spawners.map((s) => s.path).join(", ")})`,
      );
  }
  return { findings, processes, graphs };
}

/** One line per state and end: `witness <state>: <sequence>`. */
export function witnessLines(w) {
  const out = [];
  for (const [name, o] of Object.entries(w.processes)) {
    for (const s of o.all)
      out.push(
        `  witness ${s}: ${s in o.states ? o.prefix + witnessText(o.states[s]) : "UNREACHABLE"}`,
      );
    for (const [e, r] of Object.entries(o.ends))
      out.push(`  witness ${name} end ${e}: ${o.prefix}${witnessText(r)}`);
  }
  return out;
}

export const reachLine = (f) =>
  `${f.severity === "error" ? "ERROR" : "warn "} ${f.layer.padEnd(5)} ${f.kind.padEnd(13)} ${f.where}: ${f.reason}`;

async function main() {
  const argv = process.argv.slice(2);
  const loaded = await loadLibrary(resolve(argv[0] ?? "."));
  const w = witnessesOf(loaded);
  for (const f of w.findings) console.log(reachLine(f));
  if (argv.includes("--witness")) for (const l of witnessLines(w)) console.log(l);
  process.exit(w.findings.some((f) => f.severity === "error") ? 1 : 0);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
