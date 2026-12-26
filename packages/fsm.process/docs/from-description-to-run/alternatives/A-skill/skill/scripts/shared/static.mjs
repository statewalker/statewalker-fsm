// The static verification of a process library (check.sh --static): no run, no agent, no stand-in. Transitions are
// deterministic, so what a path would show by running can be proved from the definitions:
//   0. validate --strict, in process (the engine's validateLibrary): its errors and, strict, its warnings, all errors
//   1. reachability with witnesses (witness.mjs): every state and every end of every process, with a shortest event
//      sequence reaching it from the start (children: the parent's witness to the spawning state, then the child's)
//   2. triggers (cases.mjs, as layer 2 runs it, plus the agents' claims below): every event a table leaf's transitions
//      need is produced by some input its schemas allow; the same input evaluated twice gives the same result; no rule
//      reads the clock. An agent state's events come from its agent's `event` output: the values its rules accept as
//      claims must be exactly the ones its `event` enum lists. An event no generated case produces is tried once more
//      with the data its witness route leaves (smoke.mjs's walker: earlier rules' assigns, earlier writes, the
//      library's stand-in rows and path answers as samples); still none at the leaf: an error, none on the way: a
//      warning. States and ends reached only through an event no input produces are then unreachable.
//   3. data flow along routes (dataflow.mjs): every cell a state reads is written on the way in (must-define over the
//      configuration graph), every required output is written, and first visits change what they must
//   4. --smoke (smoke.mjs): one generated path to the main end, run once through check.sh
//   5. --paths (smoke.mjs generatePaths): a generated path per reachable end of the root (failure ends too, engine
//      ends not), per decision branch no other path takes and per loop through a person taken once, written to
//      paths/gen-<end>[-<n>].json with their stand-in rows gated to them in scripted/standins.json, each run once
//      (CHECK_LIMIT=30, 2 at a time); an end or branch it cannot solve is reported `not generated (<reason>)`
//   node static.mjs <work> [--witness] [--smoke] [--paths] [--json <file>]
// Prints the counts, then one line per finding: `ERROR <layer> <kind> <where>: <reason>` or `warn  …`; --witness
// adds a line per state and end. Exit 1 only on certain errors: validate --strict findings, unreachable required ends, child ends
// tested and never reached, events no input produces, reads before any write on every route, required outputs a
// table leaf leaves unwritten, and first visits that cannot change their `event`. Everything else is a warning.
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { casesOf } from "./cases.mjs";
import { dataflowOf } from "./dataflow.mjs";
import { loadLibrary, routesOf } from "./routes.mjs";
import { generatePaths, smoke, Walker } from "./smoke.mjs";
import { loadStaticEngine } from "./static-engine.mjs";
import { reachLine, witnessesOf, witnessLines } from "./witness.mjs";

const ENGINE_FAILURES = new Set(["failed", "timedOut", "childFailed"]);
const SEND_BACKS = new Set(["revise", "reask", "checkFailed"]);
// the triggers layer's certain errors (cases.mjs's other findings are warnings here)
const RULE_ERRORS = new Set(["NO CASE", "CHART", "NONDET", "IMPURE"]); // owner: a trigger always gives the same result for the same input

/** An agent state's claims: the `event` values its rules accept, against its `event` enum and its transitions. */
function agentClaims(loaded) {
  const findings = [];
  const add = (severity, kind, where, reason) => findings.push({ layer: "RULE", severity, kind, where, reason });
  for (const [name, p] of Object.entries(loaded.lib)) {
    const walk = (s, parent, path) => {
      for (const c of s.states ?? []) walk(c, s, `${path}/${c.key}`);
      if (s.states?.length || !s.table || !p.prompts.includes(s.key)) return;
      const out = (s.outputs?.variables ?? []).find((v) => v.name === "event");
      const needed = new Set((parent?.transitions ?? []).filter((t) => t[0] === s.key).map((t) => t[1]).filter((e) => e !== "*" && !ENGINE_FAILURES.has(e) && !SEND_BACKS.has(e) && e !== s.rounds?.onExhausted && !Object.values(s.after ?? {}).includes(e) && !Object.values(s.at ?? {}).includes(e)));
      const claimsOf = (r) => {
        const w = String(r.when ?? "");
        const eq = [...w.matchAll(/outputs\.event\s*==\s*"([^"]+)"/g)].map((m) => m[1]);
        const inl = [...w.matchAll(/outputs\.event\s+in\s+\[([^\]]*)\]/g)].flatMap((m) => [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]));
        return [...eq, ...inl];
      };
      const reads = (s.table ?? []).some((r) => /outputs\.event\b/.test(String(r.when)));
      if (!out) {
        if (reads) add("error", "AGENT EVENT", path, "its rules read outputs.event, and it declares no `event` output: its agent cannot claim any event");
        return;
      }
      const enumv = out.schema?.enum ?? [];
      const raw = (() => {
        const find = (x) => (x.key === s.key ? x : (x.states ?? []).map(find).find(Boolean));
        return find(p.raw ?? {})?.outputs?.variables?.find((v) => v.name === "event")?.schema?.enum;
      })();
      const want = new Set();
      for (const ev of needed) {
        const rules = (s.table ?? []).filter((r) => r.event === ev);
        if (!rules.length) continue; // cases.mjs: NO CASE
        const cs = rules.flatMap(claimsOf);
        if (!cs.length) {
          // a rule that does not test the claim: any value of the enum may take it
          continue;
        }
        for (const c of cs) want.add(c);
        if (!cs.some((c) => enumv.includes(c))) add("error", "AGENT EVENT", `${path}: ${ev}`, `its rule${rules.length > 1 ? "s" : ""} accept${rules.length > 1 ? "" : "s"} only event ${cs.map((c) => `"${c}"`).join(", ")}, which the agent's \`event\` enum (${enumv.join(", ")}) does not list: no output of the agent produces ${ev}`);
      }
      if (reads) {
        const extra = enumv.filter((v) => !want.has(v) && !(s.table ?? []).some((r) => r.event === v && !claimsOf(r).length));
        if (extra.length) add("warning", "AGENT EVENT", path, `its \`event\` enum lists ${extra.map((v) => `"${v}"`).join(", ")}, which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: ${[...want].join(", ")})`);
      }
      if (raw && JSON.stringify([...raw].sort()) !== JSON.stringify([...enumv].sort())) add("warning", "AGENT EVENT", path, `the chart's own \`event\` enum (${raw.join(", ")}) is replaced by the table's events (${enumv.join(", ")})`);
    };
    walk(p.chart, undefined, name);
  }
  return findings;
}

const lineOf = (f) => reachLine(f);
const leafPair = (pair) => `${pair.slice(0, pair.lastIndexOf(":")).split("/").at(-1)}:${pair.slice(pair.lastIndexOf(":") + 1)}`;

/** The configuration graphs without the edges no input produces (`Leaf:event` in `dead`). */
function pruned(graphs, dead) {
  const out = {};
  for (const [name, gr] of Object.entries(graphs)) {
    const edges = new Map();
    for (const [k, es] of gr.g.edges) edges.set(k, es.filter((e) => !dead.has(leafPair(e.pair))));
    out[name] = { ...gr, g: { ...gr.g, edges } };
  }
  return out;
}

/** States and ends layer 1 reached that the pruned graphs no longer reach. */
function reachLost(w, graphs, dead) {
  const findings = [];
  for (const [name, gr] of Object.entries(graphs)) {
    const seen = new Set([gr.g.init]);
    const q = [gr.g.init];
    while (q.length) for (const e of gr.g.edges.get(q.shift()) ?? []) if (!seen.has(e.to)) (seen.add(e.to), q.push(e.to));
    const states = new Set();
    const ends = new Set();
    for (const k of seen) {
      if (k.startsWith("END:")) ends.add(k.slice(4));
      else {
        const parts = k.split("#")[0].split("/");
        for (let i = 1; i <= parts.length; i++) states.add(parts.slice(0, i).join("/"));
      }
    }
    const o = w.processes[name];
    const via = [...dead].join(", ");
    for (const s of Object.keys(o?.states ?? {})) if (!states.has(s)) findings.push({ layer: "REACH", severity: "warning", kind: "UNREACHABLE", where: `${name}/${s.split("/").slice(1).join("/") || s}`, reason: `reached only through an event no input produces (${via})` });
    for (const e of Object.keys(o?.ends ?? {}))
      if (!ends.has(e) && !["failed", "timedOut", "childFailed", "checkFailed"].includes(e)) findings.push({ layer: "REACH", severity: "error", kind: "END UNREACHED", where: `${name} end ${e}`, reason: `reached only through an event no input produces (${via})` });
  }
  return findings;
}

export async function staticCheck(work, { witness = false, smokeRun = false, pathsRun = false } = {}) {
  const t0 = performance.now();
  const times = {};
  const engine = await loadStaticEngine();
  times.load = performance.now() - t0;
  let t = performance.now();
  const findings = [];
  // 0. validate --strict
  const files = await engine.readLibrary(resolve(work, "processes"));
  const v = engine.validateLibrary(files);
  // --strict: a validate warning fails the check, as check.sh's validate stage fails on it
  for (const i of v.issues) findings.push({ layer: "VALID", severity: "error", kind: `${i.rule}${i.severity === "error" ? "" : " (strict)"}`, where: [i.process, ...(i.path ?? []).slice((i.path ?? [])[0] === i.process ? 1 : 0)].filter(Boolean).join("/") || "library", reason: i.message });
  times.validate = performance.now() - t;
  if (!v.valid) return { findings, times, counts: {}, witnessLines: [] };
  t = performance.now();
  const loaded = await loadLibrary(work, engine);
  const w = witnessesOf(loaded);
  findings.push(...w.findings);
  times.reach = performance.now() - t;
  t = performance.now();
  const routes = routesOf(work, loaded, { replay: false });
  const cases = casesOf(work, loaded, routes);
  // a NO CASE from layer 2's cases is tried once more with the data a witness route leaves (the vars earlier rules
  // assigned, the files earlier states wrote, the spawn's parameters): a cross-field rule often needs exactly that
  const walker = Walker(loaded, engine, routes, process.env.STATIC_NO_SAMPLES ? undefined : work);
  const witnessOf = (proc) => {
    const sp = w.processes[proc]?.spawners?.[0];
    return sp ? { spawner: { parent: sp.parent, key: sp.key, pairs: (w.processes[sp.parent]?.states[sp.path] ?? []).map((e) => e.pair) } } : undefined;
  };
  let produced = 0;
  const producedAt = new Set();
  for (const f of cases.findings) {
    const m = f.kind === "NO CASE" && /^(\S+): no case makes its rule hold/.exec(f.reason);
    if (m) {
      const [proc, ...rest] = f.where.split("/");
      const path = [loaded.lib[proc]?.chart.key ?? proc, ...rest].join("/");
      const wr = w.processes[proc]?.states[path] ?? w.processes[proc]?.states[f.where];
      if (wr) {
        const r = walker.produce(proc, wr.map((e) => e.pair), rest.at(-1), m[1], witnessOf);
        if (r.ok) {
          produced++;
          producedAt.add(`${f.where}|${m[1]}`);
          continue;
        }
        // the leaf itself refused every input: certain; a step before it found no input: unproved, a warning
        const atLeaf = r.reason.startsWith(`${proc}/${rest.at(-1)}:`);
        f.reason += atLeaf ? `; nor with the data its witness route leaves (${r.reason})` : `; unproved: the witness route's data could not be built (${r.reason})`;
        if (!atLeaf) {
          findings.push({ ...f, layer: "RULE", severity: "warning" });
          continue;
        }
      }
    }
    findings.push({ ...f, layer: "RULE", severity: RULE_ERRORS.has(f.kind) ? "error" : "warning" });
  }
  // a rule layer 2 found no case for, produced with route data, is no `unreached` rule either
  for (const x of cases.warnings.filter((x) => ![...producedAt].some((k) => k.startsWith(`${x.where}|`) && x.reason.includes(`(${k.split("|")[1]})`)))) findings.push({ layer: "RULE", severity: "warning", kind: x.kind.toUpperCase(), where: x.where, reason: x.reason });
  const claims = agentClaims(loaded);
  findings.push(...claims);
  // reachability again over the events some input produces: a state or end reached only through an event layer 2
  // proved no input produces is unreachable in fact (layer 1 walks every event the chart routes)
  const dead = new Set();
  for (const f of findings)
    if (f.layer === "RULE" && f.severity === "error" && (f.kind === "NO CASE" || f.kind === "AGENT EVENT")) {
      const ev = /^(\S+?):/.exec(f.reason)?.[1] ?? /: (\S+)$/.exec(f.where)?.[1];
      const leaf = f.where.split(":")[0].split("/").at(-1);
      if (ev) dead.add(`${leaf}:${ev}`);
    }
  const graphs = dead.size ? pruned(w.graphs, dead) : w.graphs;
  if (dead.size) findings.push(...reachLost(w, graphs, dead));
  times.triggers = performance.now() - t;
  t = performance.now();
  const scopes = engine.analyzeLibrary(v.processes);
  const d = dataflowOf(loaded, scopes, graphs);
  findings.push(...d.findings);
  times.dataflow = performance.now() - t;
  const counts = {
    processes: Object.keys(loaded.lib).length,
    states: Object.values(w.processes).reduce((n, o) => n + o.all.length, 0),
    reached: Object.values(w.processes).reduce((n, o) => n + Object.keys(o.states).length, 0) - findings.filter((f) => f.kind === "UNREACHABLE" && f.reason.startsWith("reached only through")).length,
    ends: Object.values(w.processes).reduce((n, o) => n + Object.keys(o.ends).length, 0),
    tableLeaves: cases.totals.leaves,
    cases: cases.totals.cases,
    reads: d.totals.reads,
    producedOnRoute: produced,
  };
  let smokeResult;
  if (smokeRun && v.issues.length) smokeResult = { status: "NOT GENERATED", reason: "validate --strict fails: check.sh would not run the path" };
  else if (smokeRun) {
    t = performance.now();
    smokeResult = smoke(work, loaded, engine, routes);
    times.smoke = performance.now() - t;
  }
  let pathsResult;
  if (pathsRun && v.issues.length) pathsResult = { reason: "validate --strict fails: check.sh would not run the paths" };
  else if (pathsRun) {
    t = performance.now();
    pathsResult = generatePaths(work, loaded, engine, routes, w);
    times.paths = performance.now() - t;
  }
  times.total = performance.now() - t0;
  return { findings, times, counts, witnessLines: witness ? witnessLines(w) : [], smoke: smokeResult, paths: pathsResult };
}

async function main() {
  const argv = process.argv.slice(2);
  const work = resolve(argv[0] ?? ".");
  const r = await staticCheck(work, { witness: argv.includes("--witness"), smokeRun: argv.includes("--smoke"), pathsRun: argv.includes("--paths") });
  const errors = r.findings.filter((f) => f.severity === "error");
  const warnings = r.findings.filter((f) => f.severity !== "error");
  const by = (fs) => Object.entries(fs.reduce((o, f) => ((o[`${f.layer} ${f.kind}`] = (o[`${f.layer} ${f.kind}`] ?? 0) + 1), o), {})).map(([k, n]) => `${n} ${k}`).join(", ");
  const c = r.counts;
  const ms = (x) => `${Math.round(x ?? 0)} ms`;
  console.log(`static: ${errors.length ? `${errors.length} error(s)` : "ok"}, ${warnings.length} warning(s)${c.processes ? ` (${c.processes} processes, ${c.reached}/${c.states} states reached, ${c.ends} ends witnessed; ${c.tableLeaves} table leaves, ${c.cases} cases${c.producedOnRoute ? ` (+${c.producedOnRoute} events produced only with route data)` : ""}; ${c.reads} reads checked)` : ""}`);
  console.log(`  time: validate ${ms(r.times.validate)}, reach ${ms(r.times.reach)}, triggers ${ms(r.times.triggers)}, dataflow ${ms(r.times.dataflow)}${r.times.smoke !== undefined ? `, smoke ${ms(r.times.smoke)}` : ""}${r.times.paths !== undefined ? `, paths ${ms(r.times.paths)}` : ""}; total ${ms(r.times.total)} (engine load ${ms(r.times.load)})`);
  if (errors.length) console.log(`  errors: ${by(errors)}`);
  if (warnings.length) console.log(`  warnings: ${by(warnings)}`);
  for (const f of [...errors, ...warnings]) console.log(lineOf(f));
  for (const l of r.witnessLines) console.log(l);
  if (r.smoke) {
    const s = r.smoke;
    if (s.status === "NOT GENERATED") console.log(`smoke: not generated (${s.reason})`);
    else console.log(`smoke: ${s.status} ${s.root} → ${s.end} over ${s.path.route.length} steps, ${s.path.answers.length} answers, ${Object.values(s.rows).reduce((n, o) => n + Object.keys(o).length, 0)} agent states stood in (logs/check/smoke.path.json): ${s.line ?? ""}`);
  }
  if (r.paths) {
    const p = r.paths;
    if (p.reason) console.log(`paths: not generated (${p.reason})`);
    else {
      const pass = p.made.filter((m) => m.status === "PASS").length;
      const cov = new Set(p.covered ?? p.made.flatMap((m) => m.file.route)); // a branch taken two ways (declined, answered) counts each
      console.log(`paths: ${p.made.length} generated for ${p.root} (${pass} pass, ${p.made.length - pass} fail), ${p.notMade.length} not generated; ends ${p.ends.filter((e) => p.made.some((m) => m.end === e)).length}/${p.ends.length}, decision branches ${p.branches.filter((b) => cov.has(b)).length}/${p.branches.length}${p.standinFiles.length ? `; rows merged into ${p.standinFiles.length} standins.json` : ""}`);
      for (const m of p.made) console.log(`  ${(m.status ?? "WRITTEN").padEnd(4)} paths/${m.name}.json  ${m.what} (${m.end}, ${m.file.route.length} steps, ${m.answers.length} answers)${m.status === "FAIL" ? `: ${m.line}` : ""}`);
      for (const n of p.notMade) console.log(`  not generated ${n.what} (${n.reason})`);
    }
  }
  const jsonAt = argv.indexOf("--json");
  if (jsonAt >= 0) writeFileSync(argv[jsonAt + 1], `${JSON.stringify({ ...r, witnessLines: undefined }, null, 1)}\n`);
  process.exit(errors.length ? 1 : 0); // a smoke FAIL is reported, not an exit: the generated inputs may be what is wrong
}
await main();
