#!/usr/bin/env node
// contract.mjs: the contracts of a work folder's parts, read off the chart by the engine's data-scope analysis
// (packages/fsm.process/docs/data-scopes.md), frozen and compared, so a refinement that changes a contract is found by code.
//   contract.mjs show   <work>                 every part's contract, by process and depth; stubs marked
//   contract.mjs freeze <work> [<part>…]        write (or update those parts in) <work>/contracts.json
//   contract.mjs diff   <work>                 each frozen contract against the chart: CHANGED / GONE (exit 1), NEW, STUBS
//   contract.mjs extract <work> <part>         print a state's JSON (a sub-agent refines it in parts/<Key>.json)
//   contract.mjs splice  <work> <part> <file>  put that JSON back in place of the state
// A part is a process (`Name`: parameters, ends, shared exports and imports) or a state (`Name/A/B`: the cells it reads
// from outside, the cells it writes up, the events its parent routes from it, the processes it spawns). A part inlined
// into its parent (a composite whose states share no cell, D5) is kept as a group: contracts.json "groups":
// { "Name/G": ["A", "B"] } (states of G's parent); its contract is computed over its members.
// A stub is a leaf whose only form is `stub` (a rough part not yet refined).
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// the repository: FSM_REPO, else the first folder above this script or the working directory holding the base skill
const findRepo = (d) => { for (let x = resolve(d); x !== "/"; x = resolve(x, "..")) if (existsSync(join(x, ".claude/skills/fsm-process-from-description/scripts/static-engine.mjs"))) return x; };
const repo = process.env.FSM_REPO ?? findRepo(new URL(".", import.meta.url).pathname) ?? findRepo(process.cwd()) ?? process.cwd();
const base = join(repo, ".claude/skills/fsm-process-from-description/scripts");
process.env.FSM_CLI ??= join(repo, "packages/fsm.process/scripts/cli.mjs");

const [cmd, workArg, ...rest] = process.argv.slice(2);
if (!cmd || !workArg) {
  console.log("usage: contract.mjs show|freeze|diff <work> | extract <work> <part> | splice <work> <part> <file>");
  process.exit(2);
}
const work = resolve(workArg);
const frozenFile = join(work, "contracts.json");
const charts = () => {
  const dir = join(work, "processes");
  const out = {};
  for (const p of readdirSync(dir).sort()) {
    const f = join(dir, p, "process.fsm.json");
    if (existsSync(f)) out[p] = { file: f, chart: JSON.parse(readFileSync(f, "utf8")) };
  }
  return out;
};
const findState = (chart, path) => {
  let node = chart;
  let parent = null;
  for (const k of path) {
    parent = node;
    node = (node.states ?? []).find((s) => s.key === k);
    if (!node) return {};
  }
  return { node, parent };
};

if (cmd === "extract" || cmd === "splice") {
  const [part, file] = rest;
  const [proc, ...path] = (part ?? "").split("/");
  const c = charts()[proc];
  if (!c || !path.length) { console.log(`no state ${part}`); process.exit(2); }
  const { node, parent } = findState(c.chart, path);
  if (!node) { console.log(`no state ${part}`); process.exit(2); }
  if (cmd === "extract") { console.log(JSON.stringify(node, null, 2)); process.exit(0); }
  const next = JSON.parse(readFileSync(resolve(file), "utf8"));
  if (next.key !== node.key) { console.log(`${file}: key ${next.key} is not ${node.key}`); process.exit(2); }
  parent.states[parent.states.indexOf(node)] = next;
  writeFileSync(c.file, `${JSON.stringify(c.chart, null, 2)}\n`);
  console.log(`spliced ${part} from ${file}`);
  process.exit(0);
}

const workCache = join(work, ".home/_cli");
process.env.ENGINE_CACHE ??= workCache;
const { loadStaticEngine } = await import(pathToFileURL(join(base, "static-engine.mjs")).href);
const engine = await loadStaticEngine();
const files = await engine.readLibrary(join(work, "processes"));
const v = engine.validateLibrary(files);
if (!v.processes?.size) {
  for (const i of v.issues) console.log(`ERROR ${i.rule} ${i.process ?? ""}: ${i.message}`);
  process.exit(1);
}
const scopes = engine.analyzeLibrary(v.processes);
const frozen = existsSync(frozenFile) ? JSON.parse(readFileSync(frozenFile, "utf8")) : { parts: {}, groups: {} };
frozen.groups ??= {};
const cs = charts();

const within = (scope, path) => path.every((k, i) => scope[i] === k);
const cellsOf = (sc) => new Map(sc.cells.map((c) => [c.id, c]));
/** The contract of the states `members` (paths from the root), as their parent sees it. */
function contractOf(proc, sc, members, parentNode, keys) {
  const cells = cellsOf(sc);
  // a cell is inside the part when every state using it is inside (a group's own cells too); a root output or a
  // parameter is always part of the contract
  const memberKeys = new Set(sc.states.filter((s) => members.some((m) => within(s.path, m))).map((s) => s.key));
  const rootOutputs = new Set(sc.interface.exports.outputs ?? []);
  const inside = (cid) => {
    const c = cells.get(cid);
    if (!c || rootOutputs.has(cid) || c.imported) return false;
    return members.some((m) => within(c.scope ?? [], m)) || [...c.readers, ...c.writers].every((k) => memberKeys.has(k));
  };
  const reads = new Set();
  const writes = new Set();
  const spawns = new Set();
  let stub = true;
  let leaves = 0;
  for (const s of sc.states) {
    if (!members.some((m) => within(s.path, m))) continue;
    if (!s.leaf) continue;
    leaves++;
    for (const cid of s.writes) if (cells.get(cid) && !cells.get(cid).engine && !inside(cid)) writes.add(cid);
    for (const cid of s.reads) if (cells.get(cid) && !cells.get(cid).engine && !inside(cid)) reads.add(cells.get(cid).imported && cid.startsWith("var:") ? `param:${cid.slice(4)}` : cid);
    for (const p of s.sharedReads) reads.add(`shared:${p}`);
    for (const w of s.sharedWrites) writes.add(`shared:${w.path}`);
    for (const p of s.spawn?.processes ?? []) spawns.add(p);
  }
  for (const m of members) {
    const { node } = findState(cs[proc].chart, m.slice(1));
    if (!node || node.states || !node.asks?.stub || Object.keys(node.asks).length > 1) stub = false;
  }
  const outcomes = new Set();
  for (const [from, ev, to] of parentNode.transitions ?? []) if (keys.includes(from) && !keys.includes(to)) outcomes.add(ev);
  // a leaf's own events count too, before its parent routes them (except those routed back to the part itself)
  const selfRouted = new Set((parentNode.transitions ?? []).filter(([f, , t]) => keys.includes(f) && keys.includes(t)).map(([, e]) => e));
  for (const m of members) {
    const { node } = findState(cs[proc].chart, m.slice(1));
    if (node && !node.states) for (const e of node.events ?? []) { const n = e.event ?? e.name; if (n && !selfRouted.has(n) && !["revise", "reask"].includes(n)) outcomes.add(n); }
  }
  // a cell the part both reads and writes is an update: listed once, as a write (a rule checking its own file)
  for (const w of writes) reads.delete(w);
  return { reads: [...reads].sort(), writes: [...writes].sort(), outcomes: [...outcomes].sort(), spawns: [...spawns].sort(), ...(stub ? { stub: true } : {}), leaves };
}

const current = {};
for (const [proc, sc] of scopes) {
  const itf = sc.interface;
  current[proc] = {
    depth: 0,
    params: itf.imports.parameters.map((p) => p.name).sort(),
    ends: [...itf.exports.ends].sort(),
    exports: itf.exports.shared.map((s) => s.path).sort(),
    imports: [...itf.imports.files, ...itf.imports.shared].sort(),
  };
  const walk = (node, path) => {
    for (const s of node.states ?? []) {
      const p = [...path, s.key];
      current[`${proc}/${p.slice(1).join("/")}`] = { depth: p.length - 1, ...contractOf(proc, sc, [p], node, [s.key]) };
      walk(s, p);
    }
  };
  walk(cs[proc].chart, [proc]);
  for (const [g, keys] of Object.entries(frozen.groups)) {
    const [gp, ...gpath] = g.split("/");
    if (gp !== proc) continue;
    const parentPath = gpath.slice(0, -1);
    const parentNode = parentPath.length ? findState(cs[proc].chart, parentPath).node : cs[proc].chart;
    if (!parentNode) continue;
    const members = keys.map((k) => [proc, ...parentPath, k]);
    current[g] = { depth: gpath.length, group: keys, ...contractOf(proc, sc, members, parentNode, keys) };
  }
}

const FIELDS = ["params", "ends", "exports", "imports", "reads", "writes", "outcomes", "spawns"];
const line = (k, c) => `${"  ".repeat(c.depth)}${k}${c.stub ? " [stub]" : ""}${c.group ? ` [group ${c.group.join(",")}]` : ""}  ${FIELDS.filter((f) => c[f]?.length).map((f) => `${f}: ${c[f].join(", ")}`).join("; ")}`;
const stubs = Object.entries(current).filter(([, c]) => c.stub && !c.group).map(([k]) => k);

if (cmd === "show") {
  for (const [k, c] of Object.entries(current)) console.log(line(k, c));
  console.log(`stubs: ${stubs.length ? stubs.join(", ") : "none"}`);
  for (const i of v.issues) console.log(`${i.severity} ${i.rule} ${i.process ?? ""}: ${i.message}`);
} else if (cmd === "freeze") {
  const only = rest.length ? rest : Object.keys(current);
  for (const k of only) {
    if (!current[k]) { console.log(`no part ${k}`); process.exit(2); }
    const { depth, leaves, ...c } = current[k];
    frozen.parts[k] = { depth, ...c };
  }
  writeFileSync(frozenFile, `${JSON.stringify(frozen, null, 1)}\n`);
  console.log(`froze ${only.length} part(s) in contracts.json`);
} else if (cmd === "diff") {
  let bad = 0;
  for (const [k, f] of Object.entries(frozen.parts)) {
    const c = current[k];
    const owner = k.includes("/") ? k.split("/").slice(0, -1).join("/") : "(root of a spawn)";
    if (!c) { bad++; console.log(`GONE    ${k} (owner ${owner}): no such part now; inlined? add it to contracts.json "groups"`); continue; }
    for (const fld of FIELDS) {
      const a = f[fld] ?? [];
      const b = c[fld] ?? [];
      const lost = a.filter((x) => !b.includes(x));
      const added = b.filter((x) => !a.includes(x));
      if (lost.length || added.length) { bad++; console.log(`CHANGED ${k} ${fld} (owner ${owner}, depth ${f.depth}):${added.length ? ` +${added.join(" +")}` : ""}${lost.length ? ` -${lost.join(" -")}` : ""}`); }
    }
  }
  const fresh = Object.keys(current).filter((k) => !frozen.parts[k]);
  if (fresh.length) console.log(`NEW     ${fresh.join(", ")} (freeze them once their contract is written)`);
  console.log(`STUBS   ${stubs.length ? stubs.join(", ") : "none"}`);
  console.log(bad ? `contracts: ${bad} change(s)` : "contracts: unchanged");
  process.exit(bad ? 1 : 0);
} else {
  console.log(`unknown command ${cmd}`);
  process.exit(2);
}
