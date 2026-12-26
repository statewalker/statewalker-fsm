// The static layer after routes and rules (skill v20): what a run would show about data, proved without a run, and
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
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { casesOf, mustAssigned } from "./cases.mjs";
import { loadLibrary, routesOf, spawnedBy } from "./routes.mjs";

const argv = process.argv.slice(2);
const work = resolve(argv[0] ?? ".");
const out = argv.includes("--out") ? resolve(argv[argv.indexOf("--out") + 1]) : join(work, "logs", "check");
mkdirSync(out, { recursive: true });
const ENGINE = new Set(["failed", "timedOut", "childFailed", "checkFailed", "revise", "reask", "cancel"]);
const UNHAPPY = /^(declin|reject|refus|fail|timedOut|timeout|checkFailed|childFailed|abandon|cancel|expired|withdraw|unconfirm|missing|outOfScope|stopped|stuck|unconfigured|unmatched|notDone|blocked)/i;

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
    for (const v of varsIn([s.asks, s.write, s.spawn])) reads.add(v);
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
for (const [pname, o] of Object.entries(routes.processes)) {
  proof.push(`## ${pname}${spawned.has(pname) ? " (spawned)" : " (root)"}`, "");
  const ends = [...new Set(o.routes.map((r) => r.end).filter(Boolean))];
  const byP = leafIndex(lib[pname].chart);
  const engineSent = (st) => ENGINE.has(st.event) || byP[st.leaf]?.s?.rounds?.onExhausted === st.event || Object.values(byP[st.leaf]?.s?.after ?? {}).includes(st.event);
  let ok = 0;
  for (const end of ends) {
    const best = o.routes.filter((r) => r.end === end).sort((a, b) => a.route.length - b.route.length)[0];
    let all = true;
    const steps = best.route.map((p) => {
      const st = stepOf(p);
      const pr = engineSent(st) ? "engine" : produced(pname, st.path, st.event) === false ? "✗" : "✓";
      if (pr === "✗") all = false;
      return `${st.leaf}:${st.event} ${pr}`;
    });
    if (all) ok++;
    proof.push(`- \`${end}\`${all ? "" : " (a step without a case)"}: ${steps.join(" → ")}`);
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
  else if (roots.length) {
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
          return sch.format === "date" ? "2026-01-15" : sch.format === "email" ? "someone@example.com" : `Smoke test ${name}`.slice(0, sch.maxLength ?? 99);
      }
    };
    const complete = (value, schema) => {
      const v = { ...(value ?? {}) };
      for (const k of Object.keys(v)) if (v[k] === null || typeof v[k] === "symbol") delete v[k];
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
    const answersFor = (pname, route) => {
      const by = leafIndex(lib[pname].chart);
      const want = wantedFields(pname, route);
      const ans = [];
      for (const p of route) {
        const st = stepOf(p);
        const s = by[st.leaf]?.s;
        if (!s) continue;
        const sample = cases.leaves[st.path]?.samples?.[st.event]?.forms ?? {};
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
          if (cr) for (let i = 0; i < 3; i++) ans.push(...answersFor(child, cr.route));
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
      const loopless = (r) => new Set(r.route.map((p) => stepOf(p).leaf)).size === r.route.length;
      const happy = rs.filter((r) => r.end && !UNHAPPY.test(r.end) && !/failure/.test(r.kind));
      const pool = (happy.length ? happy : rs).filter((r) => !clocky(pname, r));
      const cands = (pool.length ? pool : happy.length ? happy : rs).slice();
      cands.sort((a, b) => (loopless(b) - loopless(a)) || (new Set(b.route.map((p) => stepOf(p).leaf)).size - new Set(a.route.map((p) => stepOf(p).leaf)).size) || a.route.length - b.route.length);
      return cands[0];
    }
    const root = roots[0];
    const r = pick(root);
    if (!r) console.log(`smoke: no route of ${root} reaches an end: no smoke path`);
    else {
      const props = lib[root].manifest.parameters?.properties ?? {};
      const required = new Set(lib[root].manifest.parameters?.required ?? []);
      const params = {};
      for (const [k, sch] of Object.entries(props)) if (sch.default === undefined && (required.has(k) || true)) params[k] = valueOf(sch, k);
      const by = leafIndex(lib[root].chart);
      const routeCheck = r.route.filter((p) => !by[stepOf(p).leaf]?.s?.states?.length).map((p) => `${stepOf(p).leaf}:${stepOf(p).event}`);
      const path = {
        generated: true,
        note: "Generated by static.mjs from layer 1's covering route and layer 2's cases (skill v20). Edit it and remove \"generated\" to keep your version.",
        process: root,
        expect: r.end,
        params,
        answers: answersFor(root, r.route),
        route: routeCheck,
      };
      mkdirSync(join(work, "paths"), { recursive: true });
      writeFileSync(file, `${JSON.stringify(path, null, 2)}\n`);
      const others = readdirSync(join(work, "paths")).filter((f) => f.endsWith(".json") && f !== "smoke.json" && !f.startsWith("real-"));
      console.log(`smoke: paths/smoke.json generated: ${root} to \`${r.end}\` through ${routeCheck.length} steps, ${path.answers.length} answers${roots.length > 1 ? ` (other roots not smoked: ${roots.slice(1).join(", ")})` : ""}${others.length ? `; ${others.length} other path file(s) run too` : ""}`);
    }
  }
}
writeFileSync(join(out, "static.json"), `${JSON.stringify({ flow, proof: proofSummary }, null, 1)}\n`);
