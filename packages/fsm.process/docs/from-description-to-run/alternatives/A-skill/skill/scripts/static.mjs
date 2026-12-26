// The static layer after routes and rules (skill v23): what a run would show about data, proved without a run, and
// the one generated smoke path.
//   node static.mjs <work> [--out <dir>] [--no-smoke]
// 1. Data flow (`FLOW` lines, advisory): every cell a leaf reads (its required `inputs`, the `vars.<x>` its form texts,
//    defaults, writes and spawn read) is written on every route into it: a parameter, an import, a constant, or a
//    write by an earlier state on that route (a rule's `set`, a declared required output, a spawn's `into`). A must-
//    assign fixpoint over layer 1's routes (cases.mjs mustAssigned), with one route as the witness of each finding.
// 2. Proof per end (`<out>/proof.md`): for each process and each end it can reach, the shortest event sequence from the
//    start (layer 1) and, per step, whether layer 2 has a case of that leaf producing that event: an end whose every
//    step has a case is reached by a sequence of events the rules really send ("proved"), with no run.
// 3. The smoke path (`<work>/paths/smoke.json`): one path generated from the covering route to a success end of each
//    root process that passes through the most states without a loop, its form answers taken from layer 2's cases for
//    the event each step takes (completed against the form's schema), its start parameters from the manifest
//    (default, else a value of the schema's type), its checks the route itself. A file without `"generated": true`
//    is the session's own and is kept.
// Exit 0 always: every line is evidence for the session to judge, never a gate.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { casesOf, mustAssigned } from "./cases.mjs";
import { loadLibrary, routesOf, spawnedBy } from "./routes.mjs";

const argv = process.argv.slice(2);
const work = resolve(argv[0] ?? ".");
const out = argv.includes("--out") ? resolve(argv[argv.indexOf("--out") + 1]) : join(work, "logs", "check");
mkdirSync(out, { recursive: true });
const ENGINE = new Set(["failed", "timedOut", "childFailed", "checkFailed", "revise", "reask", "cancel"]);
const UNHAPPY = /^(declin|reject|refus|fail|timedOut|timeout|checkFailed|childFailed|abandon|cancel|expired|withdraw|unconfirm|missing|outOfScope|stopped|stuck|unconfigured|unmatched|notDone|blocked|escalat|needsInfo|falseAlarm|incomplete|partly)/i;

const loaded = await loadLibrary(work);
const routes = routesOf(work, loaded, { replay: false });
const quiet = console.log;
console.log = () => {};
let cases;
try {
  cases = casesOf(work, loaded, routes);
} finally {
  console.log = quiet;
}
const { lib } = loaded;

const leafIndex = (chart) => {
  const by = {};
  const walk = (s, path) => {
    by[s.key] = { s, path };
    (s.states ?? []).forEach((c) => walk(c, `${path}/${c.key}`));
  };
  walk(chart, chart.key);
  return by;
};
const stepOf = (p) => {
  const i = p.lastIndexOf(":");
  return { leaf: p.slice(0, i).split("/").at(-1), path: p.slice(0, i), event: p.slice(i + 1) };
};

// A route walked with the data: each step's leaf evaluated by the engine on a layer-2 case producing its event, with
// the variables earlier steps set (rules' `set`, agents' outputs, parameters) in place of the case's own; a variable no
// earlier step set is absent. A route no case sequence takes is not one the run can take (A1 s2, s3).
const engineSentIn = (pname, st) => {
  const s = leafIndex(lib[pname].chart)[st.leaf]?.s;
  return ENGINE.has(st.event) || s?.rounds?.onExhausted === st.event || Object.values(s?.after ?? {}).includes(st.event) || Object.values(s?.at ?? {}).includes(st.event);
};
function simulate(pname, route, params) {
  const by = leafIndex(lib[pname].chart);
  const pnames = new Set(Object.keys(lib[pname].manifest.parameters?.properties ?? {}));
  const steps = route.map(stepOf).filter((st) => cases.tables[st.path] && !engineSentIn(pname, st));
  let budget = 600;
  let deepest = 0;
  // depth-first over the cases of each step, so a parameter or variable an early case fixes can be undone when a
  // later step needs it otherwise
  const go = (i, known, forms) => {
    if (i === steps.length) return { ok: true, known, forms };
    deepest = Math.max(deepest, i);
    const st = steps[i];
    const table = cases.tables[st.path];
    const s = by[st.leaf]?.s;
    const own = new Set((s?.outputs?.variables ?? []).map((v) => v.name));
    const seen = new Set();
    // an agent state with stand-in rows walks only with them: they are what a scripted run plays
    const all = cases.pool[st.path]?.[st.event] ?? [];
    const rowsOnly = s?.agent && (lib[pname].standins?.[st.leaf] ?? []).length;
    for (const c of rowsOnly ? all.filter((x) => x._standin) : all) {
      if (budget-- <= 0) return undefined;
      const d = structuredClone(c);
      const mine = s?.agent ? Object.fromEntries(Object.entries(d.vars ?? {}).filter(([k]) => own.has(k) || k === "event")) : {};
      const fresh = Object.fromEntries(Object.entries(d.vars ?? {}).filter(([k]) => pnames.has(k) && !(k in known)));
      const soft = Object.fromEntries(Object.entries(defaults).filter(([k]) => !(k in known)));
      d.vars = { ...soft, ...fresh, ...known, ...mine };
      let r;
      try { r = loaded.engine.evaluateTable(table, d); } catch { continue; }
      if (r?.proposal?.event !== st.event) continue;
      const next = { ...fresh, ...known, ...mine, ...(r.proposal.assign ?? {}) };
      for (const k of pnames) if (!(k in next) && k in soft && JSON.stringify(table).includes(k)) next[k] = soft[k]; // a default this step read
      const sig = JSON.stringify(next);
      if (seen.has(sig)) continue; // the same state reached by another case: nothing new below it
      seen.add(sig);
      const res = go(i + 1, next, [...forms, { leaf: st.leaf, event: st.event, forms: d.forms ?? {} }]);
      if (res) return res;
    }
    return undefined;
  };
  const defaults = { ...params };
  const res = go(0, {}, []);
  return res ?? { ok: false, at: steps[deepest] ? `${steps[deepest].leaf}:${steps[deepest].event}` : "?" };
}
const paramsOf = (pname) => Object.fromEntries(Object.entries(lib[pname].manifest.parameters?.properties ?? {}).map(([k, v]) => [k, v.default]).filter(([, v]) => v !== undefined));

// ---- 1. data flow
const must = mustAssigned(lib, routes);
const flow = [];
const varsIn = (x) => [...JSON.stringify(x ?? "").matchAll(/\bvars\.(\w+)/g)].map((m) => m[1]);
for (const [pname, o] of Object.entries(routes.processes)) {
  const { chart, manifest } = lib[pname];
  const by = leafIndex(chart);
  const given = new Set([
    ...Object.keys(manifest.parameters?.properties ?? {}),
    ...Object.keys(chart.constants ?? {}),
    ...(manifest.imports?.files ?? []).map((f) => `file:${f.path ?? f}`),
  ]);
  const writes = (key, ev) => {
    const s = by[key]?.s;
    const w = new Set();
    for (const r of s?.table ?? []) if (r.event === ev) for (const k of Object.keys(r.set ?? {})) w.add(k);
    for (const v of s?.outputs?.variables ?? []) if (v.required !== false) w.add(v.name);
    for (const f of s?.outputs?.files ?? []) if (f.required !== false) w.add(`file:${f.path}`);
    for (const f of s?.write ?? []) if (typeof f.path === "string") w.add(`file:${String(f.path).replace(/^"|"$/g, "")}`);
    if (s?.spawn?.into) w.add(s.spawn.into);
    return w;
  };
  for (const [key, { s, path }] of Object.entries(by)) {
    if (s.states?.length) continue;
    const reads = new Set();
    for (const v of s.inputs?.variables ?? []) if (v.required !== false) reads.add(v.name);
    for (const f of s.inputs?.files ?? []) if (f.required !== false) reads.add(`file:${f.path}`);
    // a form text, write or spawn reading vars.x, unless guarded (has(vars.x)) or declared "required": false (A1 s1)
    const optional = new Set((s.inputs?.variables ?? []).filter((v) => v.required === false).map((v) => v.name));
    const guarded = new Set([...JSON.stringify([s.asks, s.write, s.spawn] ?? "").matchAll(/has\(vars\.(\w+)\)/g)].map((m) => m[1]));
    for (const v of varsIn([s.asks, s.write, s.spawn])) if (!optional.has(v) && !guarded.has(v)) reads.add(v);
    const have = must[`${pname}/${key}`];
    if (!have) continue; // not on any route (layer 1 reports it) or the first leaf
    for (const r of reads) {
      if (given.has(r) || have.has(r)) continue;
      // a witness: the first route reaching the leaf with no earlier write of r
      let witness;
      for (const rt of o.routes) {
        const set = new Set();
        for (const p of rt.route) {
          const st = stepOf(p);
          if (st.leaf === key) {
            if (!set.has(r)) witness = rt.route.slice(0, rt.route.indexOf(p)).map((x) => x.slice(x.lastIndexOf("/") + 1));
            break;
          }
          for (const w of writes(st.leaf, st.event)) set.add(w);
        }
        if (witness) break;
      }
      flow.push({ where: `${pname}/${key}`, cell: r, path, witness });
    }
  }
}
for (const f of flow)
  console.log(`FLOW  UNSET       ${f.where}: reads ${f.cell.replace(/^file:/, "file ")}, which ${f.witness ? `the route ${f.witness.join(" → ") || "(entered first)"} does not write before it` : "some route into it does not write"} (a parameter, an earlier write, or "required": false with a rule guarding it)`);
console.log(`dataflow: ${flow.length ? `${flow.length} finding(s), advisory` : "ok"} (every required read written on every route into its reader)`);

// ---- 2. proof per end
const spawned = new Set();
for (const { chart } of Object.values(lib)) {
  const w = (s) => {
    spawnedBy(s).forEach((n) => spawned.add(n));
    (s.states ?? []).forEach(w);
  };
  w(chart);
}
const produced = (pname, path, ev) => {
  const l = cases.leaves[path];
  if (!l) return undefined; // not a table leaf (a composite exit, an engine event)
  return (l.produced?.[ev] ?? 0) > 0;
};
const proof = ["# Proof per end (static.mjs)", "", "Each end each process can reach, with the shortest sequence of events from the start (layer 1, routes) and, per step, whether a layer-2 case of that leaf's table sends that event (✓), or the engine sends it (engine), or no case does (✗). No run.", ""];
const proofSummary = [];
const walked = {}; // process → end → the route that walks with the data (the per-end paths below)
for (const [pname, o] of Object.entries(routes.processes)) {
  proof.push(`## ${pname}${spawned.has(pname) ? " (spawned)" : " (root)"}`, "");
  const ends = [...new Set(o.routes.map((r) => r.end).filter(Boolean))];
  const byP = leafIndex(lib[pname].chart);
  const engineSent = (st) => ENGINE.has(st.event) || byP[st.leaf]?.s?.rounds?.onExhausted === st.event || Object.values(byP[st.leaf]?.s?.after ?? {}).includes(st.event);
  let ok = 0;
  for (const end of ends) {
    const toEnd = o.routes.filter((r) => r.end === end).sort((a, b) => a.route.length - b.route.length);
    let sims = toEnd.slice(0, 30).map((r) => simulate(pname, r.route, paramsOf(pname)));
    let fi = sims.findIndex((x) => x.ok);
    if (fi < 0) {
      // no covering route walks: splice a prefix of any route onto a suffix of a route to this end, at a leaf both enter
      const sig = new Set(toEnd.map((r) => r.route.join()));
      const more = [];
      for (const R of toEnd.slice(0, 10))
        for (let k = 1; k < R.route.length; k++) {
          const x = stepOf(R.route[k]).path;
          for (const Q of o.routes) {
            const j = Q.route.findIndex((p) => stepOf(p).path === x);
            if (j < 1) continue;
            const route = [...Q.route.slice(0, j), ...R.route.slice(k)];
            const key = route.join();
            if (!sig.has(key)) { sig.add(key); more.push({ end, route }); }
          }
        }
      more.sort((a, b) => a.route.length - b.route.length);
      for (const r of more.slice(0, 80)) {
        const sim = simulate(pname, r.route, paramsOf(pname));
        if (sim.ok) { toEnd.unshift(r); sims = [sim, ...sims]; fi = 0; break; }
      }
    }
    const best = fi >= 0 ? toEnd[fi] : toEnd[0];
    if (fi >= 0) ((walked[pname] ??= {})[end] = { end, route: best.route, sim: sims[fi] });
    if (process.env.STATIC_DEBUG && fi < 0) for (let q = 0; q < sims.length; q++) console.error(`DEBUG ${end}: ${toEnd[q].route.map((p) => stepOf(p).leaf + ":" + stepOf(p).event).join(" ")} BREAKS ${sims[q].at}`);
    let all = fi >= 0;
    const steps = best.route.map((p) => {
      const st = stepOf(p);
      const pr = engineSent(st) ? "engine" : produced(pname, st.path, st.event) === false ? "✗" : "✓";
      if (pr === "✗") all = false;
      return `${st.leaf}:${st.event} ${pr}`;
    });
    if (all) ok++;
    proof.push(`- \`${end}\`${all ? "" : ` (no route to it walks with the data: the shortest breaks at ${sims[0]?.at ?? "?"}; a rule case in processes/cases.json may give it, else the end is unreachable with real data)`}: ${steps.join(" → ")}`);
  }
  proof.push("");
  proofSummary.push(`${pname} ${ok}/${ends.length} ends`);
}
writeFileSync(join(out, "proof.md"), `${proof.join("\n")}\n`);
console.log(`proof: ${proofSummary.join("; ")} reached by events the rules send (logs/check/proof.md)`);

// ---- 3. the smoke path
if (!argv.includes("--no-smoke")) {
  const file = join(work, "paths", "smoke.json");
  let own = false;
  if (existsSync(file))
    try {
      own = JSON.parse(readFileSync(file, "utf8")).generated !== true;
    } catch {
      own = true;
    }
  const roots = Object.keys(lib).filter((n) => !spawned.has(n));
  if (own) console.log("smoke: paths/smoke.json is the session's own (no \"generated\": true): kept");
  if (roots.length) {
    const valueOf = (sch, name) => {
      if (!sch) return `smoke ${name}`;
      if (sch.default !== undefined) return sch.default;
      if (sch.enum?.length) return sch.enum[0];
      if (sch.examples?.length) return sch.examples[0];
      switch (sch.type) {
        case "integer":
        case "number":
          return sch.minimum ?? (sch.exclusiveMinimum !== undefined ? sch.exclusiveMinimum + 1 : 1);
        case "boolean":
          return false;
        case "array":
          return [];
        case "object":
          return {};
        default:
          return sch.format === "date" ? "2026-01-15" : sch.format === "email" ? "someone@example.com" : sch.format === "uri" ? "https://example.com/smoke" : `Smoke test: ${sch.description ? sch.description.replace(/\.$/, "") : name}`.slice(0, sch.maxLength ?? 160);
      }
    };
    // a case's placeholder text ("x", "") becomes a readable value, so a real agent fed the smoke answers has something to work on
    const smokeParams = (pname) => Object.fromEntries(Object.entries(lib[pname].manifest.parameters?.properties ?? {}).filter(([, v]) => v.default === undefined).map(([k, v]) => [k, valueOf(v, k)]));
    const complete = (value, schema) => {
      const v = { ...(value ?? {}) };
      for (const k of Object.keys(v)) if (v[k] === null || typeof v[k] === "symbol") delete v[k];
      for (const k of Object.keys(v)) if (typeof v[k] === "string" && /^(x|other|)$/.test(v[k]) && !schema?.properties?.[k]?.enum) { if (v[k] === "" && !(schema?.required ?? []).includes(k)) delete v[k]; else v[k] = valueOf(schema?.properties?.[k], k); }
      for (const k of schema?.required ?? []) if (v[k] === undefined || v[k] === "") v[k] = valueOf(schema.properties?.[k], k);
      return v;
    };
    // a variable a later decision needs, traced to the form field an earlier rule `set`s it from
    // ("set": { "request": "forms.fillIn.value" } and a case with request.amount = 1001 → fillIn's amount 1001)
    const wantedFields = (pname, route) => {
      const by = leafIndex(lib[pname].chart);
      const want = {}; // formId → { field: value }
      const sets = []; // [var, formId, fieldPath]
      for (const p of route) {
        const st = stepOf(p);
        const s = by[st.leaf]?.s;
        for (const r of s?.table ?? [])
          if (r.event === st.event)
            for (const [v, e] of Object.entries(r.set ?? {})) {
              const m = /^forms\.(\w+)\.value((?:\.\w+)*)$/.exec(String(e).trim());
              if (m) sets.push([v, m[1], m[2].slice(1)]);
            }
        if (s?.asks && Object.keys(s.asks).length) continue;
        const sv = cases.leaves[st.path]?.samples?.[st.event]?.vars ?? {};
        for (const [k, val] of Object.entries(sv)) {
          const keys = k.split(".");
          for (const [v, form, field] of sets) {
            if (keys[0] !== v) continue;
            const rest = [...(field ? field.split(".") : []), ...keys.slice(1)];
            if (rest.length === 1) (want[form] ??= {})[rest[0]] = val;
          }
        }
      }
      return want;
    };
    const answersFor = (pname, route, sim) => {
      const by = leafIndex(lib[pname].chart);
      const tableStep = (p) => cases.tables[stepOf(p).path] && !engineSentIn(pname, stepOf(p));
      const simForms = sim?.ok ? sim.forms.slice() : undefined;
      const want = wantedFields(pname, route);
      const ans = [];
      for (const p of route) {
        const st = stepOf(p);
        const s = by[st.leaf]?.s;
        if (!s) continue;
        const simStep = tableStep(p) ? simForms?.shift() : undefined;
        const raw = simStep && simStep.leaf === st.leaf ? simStep.forms : undefined;
        const sample = raw ? Object.fromEntries(Object.entries(raw).filter(([, f]) => f.status === "answered" || f.status === "declined").map(([id, f]) => [id, f.status === "answered" ? { value: f.value } : { decline: f.reason || "declined" }])) : cases.leaves[st.path]?.samples?.[st.event]?.forms ?? {};
        for (const [id, ask] of Object.entries(s.asks ?? {})) {
          const f = sample[id];
          if (f?.decline) ans.push({ request: id, decline: f.decline });
          else {
            const schema = ask.kind === "approval" ? { required: ["decision"], properties: { decision: { enum: ["approve"] } } } : ask.kind === "choice" ? { required: ["choice"], properties: { choice: { enum: (ask.options ?? []).map((o) => o.value) } } } : ask.schema;
            ans.push({ request: id, value: complete({ ...(f?.value ?? {}), ...(want[id] ?? {}) }, schema) });
          }
        }
        // a spawned child: its own smoke answers, for up to three children
        for (const child of spawnedBy(s)) {
          const cr = pick(child);
          if (cr) for (let i = 0; i < 3; i++) ans.push(...answersFor(child, cr.route, cr.sim));
        }
      }
      return ans;
    };
    const clocky = (pname, r) => {
      const by = leafIndex(lib[pname].chart);
      return r.route.some((p) => {
        const st = stepOf(p);
        const s = by[st.leaf]?.s;
        return Object.values(s?.after ?? {}).includes(st.event) || Object.values(s?.at ?? {}).includes(st.event) || st.event === "timedOut";
      });
    };
    function pick(pname) {
      const rs = routes.processes[pname]?.routes ?? [];
      // one loop round through a person (a send-back to an earlier form, answered again the same way) is wanted;
      // an agent's own revise round and any second round are not
      const by = leafIndex(lib[pname].chart);
      const loopless = (r) => {
        const leaves = r.route.map((p) => stepOf(p).leaf);
        const counts = {};
        for (const l of leaves) counts[l] = (counts[l] ?? 0) + 1;
        if (Object.values(counts).some((n) => n > 2)) return false;
        if (r.route.some((p) => ["revise", "reask"].includes(stepOf(p).event))) return false;
        const twice = Object.keys(counts).filter((l) => counts[l] === 2);
        return twice.length === 0 ? 1 : twice.every((l) => by[l]?.s?.asks && Object.keys(by[l].s.asks).length) ? 2 : false;
      };
      const happy = rs.filter((r) => r.end && !UNHAPPY.test(r.end) && !/failure/.test(r.kind));
      const pool = (happy.length ? happy : rs).filter((r) => !clocky(pname, r));
      const cands = (pool.length ? pool : happy.length ? happy : rs).slice();
      // a loop through a person spliced onto a success route: a route's prefix up to its second entry of a form
      // leaf, then a success route's suffix from that leaf (no covering route takes a loop to a success end)
      // v23: bounded (A4 s3: 133 routes, the unbounded splice never finished): the first 60 routes, the 30 base
      // candidates, at most 300 spliced
      const base = cands.slice(0, 30);
      const seenSig = new Set(cands.map((c) => c.route.join()));
      for (const L of rs.slice(0, 60))
        for (let j = 1; j < L.route.length && cands.length < 330; j++) {
          const x = stepOf(L.route[j]).leaf;
          const i = L.route.slice(0, j).findIndex((p) => stepOf(p).leaf === x);
          if (i < 0 || !(by[x]?.s?.asks && Object.keys(by[x].s.asks).length)) continue;
          for (const H of base) {
            const k = H.route.findIndex((p) => stepOf(p).leaf === x);
            if (k < 0) continue;
            const route = [...L.route.slice(0, j), ...H.route.slice(k)];
            const sig = route.join();
            if (!seenSig.has(sig)) { seenSig.add(sig); cands.push({ kind: "spliced", end: H.end, route }); }
          }
          break;
        }
      const key = new Map(cands.map((c) => [c, [Number(loopless(c)), new Set(c.route.map((p) => stepOf(p).leaf)).size, c.route.length]]));
      cands.sort((a, b) => key.get(b)[0] - key.get(a)[0] || key.get(b)[1] - key.get(a)[1] || key.get(a)[2] - key.get(b)[2]);
      // the first of the 20 best that walks with the data
      for (const c of cands.slice(0, 20)) {
        c.sim = simulate(pname, c.route, paramsOf(pname));
        if (c.sim.ok) return c;
      }
      return cands[0];
    }
    const root = roots[0];
    const pathFor = (r, note) => {
      const props = lib[root].manifest.parameters?.properties ?? {};
      const params = {};
      // never a value from a run home or an earlier trace's fixtures copy (A2 s4: a repo inside .home/gen-…/world)
      const usable = (v) => v !== undefined && !/^(x|)$/.test(String(v)) && !/\/\.home\/|\/world(\/|$)|^\/fixtures/.test(String(v));
      for (const [k, sch] of Object.entries(props)) if (sch.default === undefined) params[k] = r.sim?.ok && usable(r.sim.known[k]) ? r.sim.known[k] : valueOf(sch, k);
      // a parameter the route's cases fixed differently from its default (a decision on it)
      for (const [k, sch] of Object.entries(props)) if (sch.default !== undefined && r.sim?.ok && r.sim.known[k] !== undefined && JSON.stringify(r.sim.known[k]) !== JSON.stringify(sch.default)) params[k] = usable(r.sim.known[k]) ? r.sim.known[k] : valueOf({ ...sch, default: undefined }, k);
      // a path-like parameter with a fake: point it at the fixtures
      for (const [k, v] of Object.entries(params)) if (typeof v === "string" && /^Smoke test/.test(v) && /repo|path|dir|folder|file/i.test(k) && existsSync(join(work, "fixtures"))) params[k] = "$FIXTURES";
      const by = leafIndex(lib[root].chart);
      const routeCheck = r.route.filter((p) => !by[stepOf(p).leaf]?.s?.states?.length).map((p) => `${stepOf(p).leaf}:${stepOf(p).event}`);
      return { generated: true, note, process: root, expect: r.end, params, answers: answersFor(root, r.route, r.sim), route: routeCheck };
    };
    mkdirSync(join(work, "paths"), { recursive: true });
    let smokeEnd;
    if (!own) {
      const r = pick(root);
      if (!r) console.log(`smoke: no route of ${root} reaches an end: no smoke path`);
      else {
        const path = pathFor(r, "Generated by static.mjs from a route that walks with layer 2's cases (skill v23). Edit it and remove \"generated\" to keep your version.");
        smokeEnd = r.end;
        writeFileSync(file, `${JSON.stringify(path, null, 2)}\n`);
        console.log(`smoke: paths/smoke.json generated: ${root} to \`${r.end}\` through ${path.route.length} steps, ${path.answers.length} answers${roots.length > 1 ? ` (other roots not smoked: ${roots.slice(1).join(", ")})` : ""}`);
      }
    } else smokeEnd = (() => { try { return JSON.parse(readFileSync(file, "utf8")).expect; } catch { return undefined; } })();
    // v21: one path per domain end of the root the shared generator (paths/gen-<end>*.json) and the smoke leave without
    // one, from the route proof.md walked; engine ends (failed, childFailed, timedOut, checkFailed) need a failing stand-in
    const have = readdirSync(join(work, "paths")).filter((f) => f.endsWith(".json"));
    for (const f of have) if (/^walk-/.test(f)) { try { if (JSON.parse(readFileSync(join(work, "paths", f), "utf8")).generated) rmSync(join(work, "paths", f)); } catch {} }
    // v23: every path the folder keeps covers its end (a session's own `own-*` path too, A3 s4)
    const covered = new Set([smokeEnd, ...have.filter((f) => !/^walk-/.test(f) && !/^real-/.test(f)).map((f) => { try { return JSON.parse(readFileSync(join(work, "paths", f), "utf8")).expect; } catch { return undefined; } })]);
    const ownWalk = (end) => { const f = join(work, "paths", `walk-${end}.json`); if (!existsSync(f)) return false; try { return JSON.parse(readFileSync(f, "utf8")).generated !== true; } catch { return true; } };
    const made = [];
    for (const [end, r] of Object.entries(walked[root] ?? {})) {
      if (covered.has(end) || ownWalk(end) || ["failed", "childFailed", "timedOut", "checkFailed", "cancel"].includes(end) || argv.includes("--no-walk")) continue;
      writeFileSync(join(work, "paths", `walk-${end}.json`), `${JSON.stringify(pathFor(r, "Generated by static.mjs: a route to this end that walks with layer 2's cases (skill v23)."), null, 2)}\n`);
      made.push(end);
    }
    if (made.length) console.log(`walk: paths/walk-<end>.json generated for ${made.map((e) => `\`${e}\``).join(", ")} (ends no other generated path reaches)`);
  }
}
writeFileSync(join(out, "static.json"), `${JSON.stringify({ flow, proof: proofSummary }, null, 1)}\n`);
