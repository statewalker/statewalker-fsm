// The optional smoke run of the static check (static.mjs --smoke): one path file generated in code, no agent writing it.
// It takes one covering route of layer 1 to the root's main end (its first declared end that is no decline, refusal or
// failure; the route taking the most leaves, with no timer and no send-back), walks it with the engine's own table
// functions (evaluateEntry, evaluateTable) over simulated data, and at each leaf picks the smallest input that takes the
// route's event: a form's answer from its schema (enums, the rules' literals, bounds ±1, "x"), a decline when the event
// needs one; an agent's outputs from its output schema (the event it must claim plus schema-minimal values) and the
// files its rules read; a spawn's children walked the same way to the end its join needs. The answers go to a path file
// and the outputs to stand-in rows (scripted/standins.json, played by lib/standins.ts), written into a copy of the work
// folder (<work>/.home/_smoke), where check.sh runs that one path once. A leaf whose events come from trigger code has no
// table to solve: the smoke run is then not generated, and says where.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const UNHAPPY = /^(declin|reject|refus|fail|timedOut|timeout|checkFailed|childFailed|abandon|cancel|expired|withdraw|unconfirm|missing|outOfScope|stopped|escalat)/i;
const ENGINE = new Set(["failed", "timedOut", "childFailed", "checkFailed"]);
const SEND_BACK = new Set(["revise", "reask"]);
const LIT = String.raw`("(?:[^"\\]|\\.)*"|true|false|-?\d+(?:\.\d+)?)`;
const CAP = 600;
const BRANCH = 10; // inputs tried a step before the search backtracks past it
const BUDGET = 4000; // steps of one search

class SmokeError extends Error {}

const clone = (x) => (x === undefined ? undefined : structuredClone(x));
const parseLit = (s) => JSON.parse(s);

/** Literal hints the rules give an accessor (`forms.f.value.x`, `outputs.x`): values to try first. */
function hintsOf(text, acc) {
  const e = acc.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const out = [];
  for (const m of text.matchAll(new RegExp(`${e}\\s*(==|!=)\\s*${LIT}`, "g"))) out.push(parseLit(m[2]));
  for (const m of text.matchAll(new RegExp(`${e}\\s+in\\s+\\[([^\\]]*)\\]`, "g"))) for (const l of m[1].matchAll(new RegExp(LIT, "g"))) out.push(parseLit(l[1]));
  for (const m of text.matchAll(new RegExp(`${e}\\s*(<=|>=|<|>)\\s*(-?\\d+(?:\\.\\d+)?)`, "g"))) {
    const b = Number(m[2]);
    out.push(b, b + 1, b - 1);
  }
  for (const m of text.matchAll(new RegExp(`${e}\\.(?:contains|startsWith|endsWith)\\(${LIT}\\)`, "g"))) out.push(String(parseLit(m[1])));
  return out;
}

/** Candidate values for one schema, smallest first. */
function candidates(schema = {}, hints = [], params = {}) {
  const out = [];
  const t = schema.type ?? (schema.enum ? typeof schema.enum[0] : undefined);
  if (schema.enum) return [...new Set([...hints.filter((h) => schema.enum.includes(h)), ...schema.enum])];
  if (schema.const !== undefined) return [schema.const];
  if (t === "string") {
    const min = schema.minLength ?? 0;
    for (const h of hints) if (typeof h === "string") out.push(h);
    out.push("x".padEnd(Math.max(1, min), "x"), "Example text.");
    return [...new Set(out.filter((v) => v.length >= min && (schema.maxLength === undefined || v.length <= schema.maxLength)))];
  }
  if (t === "integer" || t === "number") {
    for (const h of hints) if (typeof h === "number") out.push(h);
    for (const v of Object.values(params)) if (typeof v === "number") out.push(v, v + 1, v - 1);
    out.push(schema.minimum ?? 1, 0, 1, 2, 1000000000001);
    return [...new Set(out.filter((v) => (schema.minimum === undefined || v >= schema.minimum) && (schema.maximum === undefined || v <= schema.maximum) && (t === "number" || Number.isInteger(v))))];
  }
  if (t === "boolean") return [...new Set([...hints.filter((h) => typeof h === "boolean"), true, false])];
  if (t === "array") {
    const item = candidates(schema.items ?? { type: "string" }, [], params)[0];
    const n = Math.max(1, schema.minItems ?? 1);
    return [Array(n).fill(item), [], [item, item]];
  }
  if (t === "object" || schema.properties) return [objectBase(schema, () => [], params)];
  return ["x"];
}
function objectBase(schema, hintFor, params) {
  const o = {};
  for (const k of schema.required ?? []) o[k] = candidates(schema.properties?.[k], hintFor(k), params)[0];
  return o;
}
/** A value of `schema` whose every array (nested ones too) has `n` items, every field filled. */
function filled(schema = {}, n, hint) {
  const t = schema.type ?? (schema.enum ? typeof schema.enum[0] : schema.properties ? "object" : undefined);
  if (schema.enum) return hint !== undefined && schema.enum.includes(hint) ? hint : schema.enum[0];
  if (t === "array") return Array.from({ length: Math.max(n, schema.minItems ?? 0) }, (_, i) => filled(schema.items ?? { type: "string" }, n, undefined, i));
  if (t === "object") return Object.fromEntries(Object.entries(schema.properties ?? {}).map(([k, v]) => [k, filled(v, n)]));
  if (t === "string") return typeof hint === "string" ? hint : `x${arguments[3] ?? ""}`;
  return candidates(schema, hint === undefined ? [] : [hint])[0];
}
/** Objects for a schema, each once: the base (required fields), then one field at a time through its values, then pairs. */
function* objects(schema, hintFor, params, samples = []) {
  const seen = new Set();
  for (const o of objectsRaw(schema, hintFor, params, samples)) {
    const k = JSON.stringify(o);
    if (seen.has(k)) continue;
    seen.add(k);
    yield o;
  }
}
function* objectsRaw(schema, hintFor, params, samples = []) {
  const props = schema.properties ?? {};
  const base = objectBase(schema, hintFor, params);
  yield base;
  {
    // every field filled with its first value (time fields with now)
    const all = { ...base };
    for (const [k, v] of Object.entries(props)) all[k] = (/(At|Time|Ms)$/.test(k) || /epoch/i.test(v?.description ?? "")) && (v?.type === "integer" || v?.type === "number") ? Date.now() : (all[k] ?? candidates(v, hintFor(k), params)[0]);
    yield all;
  }
  for (const n of [1, 2, 3]) {
    const o = {};
    for (const [k, v] of Object.entries(props)) o[k] = filled(v, n, hintFor(k)[0]);
    yield o;
  }
  // the library's own samples (stand-in rows, path answers) after the generated values, before the wider search
  for (const x of samples) if (x && typeof x === "object") yield clone(x);
  // a time field (`pagedAt`, epoch milliseconds) gets now first: timers count from the run's clock
  const timeLike = (k, v) => (v?.type === "integer" || v?.type === "number") && (/(At|Time|Ms)$/.test(k) || /epoch/i.test(v?.description ?? ""));
  const fields = Object.keys(props).map((k) => ({ k, vals: [...(timeLike(k, props[k]) ? [Date.now()] : []), ...candidates(props[k], hintFor(k), params)], req: (schema.required ?? []).includes(k) }));
  let n = 0;
  for (const f of fields) for (const v of f.vals) if (n++ < CAP) yield { ...base, [f.k]: v };
  for (let i = 0; i < fields.length; i++)
    for (let j = i + 1; j < fields.length; j++)
      for (const a of fields[i].vals) for (const b of fields[j].vals) if (n++ < CAP) yield { ...base, [fields[i].k]: a, [fields[j].k]: b };
  // every optional field filled with its hinted value
  const all = { ...base };
  for (const f of fields) all[f.k] = f.vals[0];
  yield all;
}

/** Text a rule reads from a file: its literals joined, a heading per hasMarkdownHeading. */
function fileContent(text, path) {
  const e = path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = [];
  for (const m of text.matchAll(new RegExp(`hasMarkdownHeading\\(files\\["${e}"\\],\\s*${LIT}\\)`, "g"))) parts.push(`# ${parseLit(m[1])}`, "Text.");
  for (const m of text.matchAll(new RegExp(`files\\["${e}"\\]\\.(?:contains|startsWith|endsWith)\\(${LIT}\\)`, "g"))) parts.push(String(parseLit(m[1])));
  return `${parts.length ? parts.join("\n") : "# Draft\n\nText."}\n`;
}

/** A library's smoke route walker over the engine's table functions. */
function Walker(loaded, engine, routes, work) {
  // the library's own samples come first: its stand-in rows' outputs and its paths' answers (schema-valid, authored)
  const standins = {};
  const pathAnswers = {};
  if (work) {
    for (const proc of Object.keys(loaded.lib)) {
      const f = join(work, "processes", proc, "scripted", "standins.json");
      if (existsSync(f)) try { standins[proc] = JSON.parse(readFileSync(f, "utf8")); } catch {}
    }
    const pdir = join(work, "paths");
    if (existsSync(pdir))
      for (const f of readdirSync(pdir).filter((x) => x.endsWith(".json")))
        try {
          for (const a of JSON.parse(readFileSync(join(pdir, f), "utf8")).answers ?? []) if (a.value !== undefined) (pathAnswers[a.request] ??= []).push(a.value);
        } catch {}
  }
  const { compileTable, chartVariableSchemas, evaluateTable, evaluateEntry } = engine;
  const compiled = {};
  const leafOf = (proc, key) => {
    let found;
    const walk = (s, parent) => {
      if (s.key === key) found ??= { s, parent };
      for (const c of s.states ?? []) walk(c, s);
    };
    walk(loaded.lib[proc].chart);
    return found;
  };
  const tableOf = (proc, s) => {
    const id = `${proc}/${s.key}`;
    if (!(id in compiled)) {
      const p = loaded.lib[proc];
      const agent = p.prompts.includes(s.key);
      compiled[id] = s.table ? compileTable({ state: s, agent, parameters: p.manifest.parameters, variables: chartVariableSchemas(p.chart), constants: p.chart.constants }).table : undefined;
    }
    return compiled[id];
  };
  const answers = [];
  const rows = {};
  /** The process's route to `end`: the covering route taking the most leaves, with no timer and no send-back. */
  const routeTo = (proc, end) => {
    const rs = (routes.processes[proc]?.routes ?? []).filter((r) => r.end === end);
    const timers = new Set();
    const walk = (s) => {
      for (const v of [...Object.values(s.after ?? {}), ...Object.values(s.at ?? {})]) timers.add(`${s.key}:${v}`);
      for (const c of s.states ?? []) walk(c);
    };
    walk(loaded.lib[proc].chart);
    const leafEv = (pair) => `${pair.slice(0, pair.lastIndexOf(":")).split("/").at(-1)}:${pair.slice(pair.lastIndexOf(":") + 1)}`;
    const ok = rs.filter((r) => !r.route.some((p) => timers.has(leafEv(p)) || SEND_BACK.has(p.slice(p.lastIndexOf(":") + 1))));
    const score = (r) => new Set(r.route.map((p) => p.slice(0, p.lastIndexOf(":")))).size * 100 - r.route.length;
    return (ok.length ? ok : rs).sort((a, b) => score(b) - score(a))[0];
  };
  const mainEnd = (proc) => {
    const declared = [...new Set((loaded.lib[proc].chart.transitions ?? []).filter((t) => t[2] === "" && t[1] !== "*").map((t) => t[1]))];
    const reached = new Set((routes.processes[proc]?.routes ?? []).map((r) => r.end));
    // the happy end whose route takes the most leaves (resolved over falseAlarm)
    const leaves = (e) => new Set(routeTo(proc, e)?.route.map((p) => p.slice(0, p.lastIndexOf(":"))) ?? []).size;
    const pick = (es) => es.sort((a, b) => leaves(b) - leaves(a))[0];
    return pick(declared.filter((e) => !UNHAPPY.test(e) && !ENGINE.has(e) && reached.has(e))) ?? pick(declared.filter((e) => !ENGINE.has(e) && reached.has(e)));
  };
  const paramsOf = (proc, given = {}) => {
    const props = loaded.lib[proc].manifest.parameters?.properties ?? {};
    const out = {};
    for (const [k, s] of Object.entries(props)) if (s.default !== undefined) out[k] = s.default;
    for (const k of loaded.lib[proc].manifest.parameters?.required ?? []) if (!(k in out)) out[k] = candidates(props[k])[0];
    return { ...out, ...given };
  };
  /** Walks `proc` to `end` from `params`; returns its final data (vars, files, shared written). */
  const walkProcess = (proc, end, params, shared, depth = 0) => {
    if (depth > 3) throw new SmokeError(`${proc}: children nested too deep`);
    const route = routeTo(proc, end);
    if (!route) throw new SmokeError(`${proc}: no covering route ends ${end}`);
    const data = { vars: { ...params }, files: {}, shared };
    walkPairs(proc, route.route, data, {}, depth);
    return { route, data };
  };
  /** Steps `pairs` (`Stack/Leaf:event`) over `data`, each with the smallest input that takes its event. */
  // one step's options: each a way to take the pair's event (the inputs it needs), applied by `take()`
  function* stepOptions(proc, pair, data, visits, depth, onEntry) {
    {
      const i = pair.lastIndexOf(":");
      const key = pair.slice(0, i).split("/").at(-1);
      const ev = pair.slice(i + 1);
      const { s } = leafOf(proc, key);
      visits[key] = (visits[key] ?? 0) + 1;
      const table = tableOf(proc, s);
      if (!table) throw new SmokeError(`${proc}/${key} is code (a trigger): no table to derive its input from`);
      const state = { visit: visits[key], enteredAt: 0, key, reason: "" };
      const base = { vars: data.vars, files: data.files, forms: {}, children: [], shared: data.shared, state };
      const plan = evaluateEntry(table, base);
      if (onEntry?.(key, plan, data) === "stop") {
        yield { stop: true };
        return;
      }
      if (plan.problems.length) throw new SmokeError(`${proc}/${key}: its entry fails on the simulated data: ${plan.problems[0]}`);
      const enter = () => {
        for (const w of plan.writes) (w.shared ? data.shared : data.files)[w.path] = w.content;
        if (plan.into) data.vars[plan.into] = plan.spawns.map((x) => x.key);
      };
      enter();
      const after = (hit) => {
        Object.assign(data.vars, hit.proposal?.assign ?? {});
        const counter = table.rounds?.counter ?? table.reask?.counter;
        if (counter && SEND_BACK.has(ev)) data.vars[counter] = (Number(data.vars[counter]) || 0) + 1;
      };
      let found = 0;
      const text = (s.table ?? []).map((r) => [r.when, ...Object.values(r.set ?? {})].join("\n")).join("\n");
      const agent = loaded.lib[proc].prompts.includes(key);
      const wants = (out) => (SEND_BACK.has(ev) ? !out.proposal && !out.failure : out.proposal?.event === ev);
      let hit;
      if (plan.spawns.length) {
        // the children: each walked to an end its join rule accepts
        const childProc = plan.spawns[0].process;
        const ends = Object.keys(routes.processes[childProc] ? Object.fromEntries((routes.processes[childProc].routes ?? []).map((r) => [r.end, 1])) : {});
        for (const e of [mainEnd(childProc), ...ends].filter(Boolean)) {
          const children = plan.spawns.map((c) => ({ key: c.key, status: "done", end: e, process: c.process, parameters: c.parameters }));
          const trial = evaluateTable(table, { ...base, children, shared: { ...data.shared } });
          if (!wants(trial)) continue;
          for (const c of plan.spawns) walkProcess(c.process, e, paramsOf(c.process, c.parameters), data.shared, depth + 1);
          hit = evaluateTable(table, { ...base, children, shared: data.shared });
          if (!wants(hit)) throw new SmokeError(`${proc}/${key}: the join takes ${hit.proposal?.event ?? "nothing"} once the children's shared writes are in, not ${ev}`);
          after(hit);
          found++;
          yield {};
          return;
        }
        if (!found) throw new SmokeError(`${proc}/${key}: no child end makes its join take ${ev}`);
      } else if (agent) {
        const outSpec = s.outputs?.variables ?? [];
        const schema = { type: "object", properties: Object.fromEntries(outSpec.map((v) => [v.name, v.schema ?? {}])), required: outSpec.filter((v) => v.required !== false).map((v) => v.name) };
        const rule = (s.table ?? []).find((r) => r.event === ev);
        const claim = /outputs\.event\s*==\s*"([^"]+)"/.exec(String(rule?.when ?? ""))?.[1] ?? (SEND_BACK.has(ev) ? undefined : ev);
        const files = Object.fromEntries((s.outputs?.files ?? []).filter((f) => f.required !== false).map((f) => [f.path.replace(/^\/+/, ""), fileContent(text, f.path.replace(/^\/+/, ""))]));
        for (const m of text.matchAll(/files\["([^"]+)"\]/g)) if (!(m[1] in data.files)) files[m[1]] ??= fileContent(text, m[1]);
        const hintFor = (k) => (k === "event" ? (claim ? [claim] : []) : hintsOf(text, `outputs.${k}`));
        const samples = (standins[proc]?.[key] ?? []).map((r) => r.outputs).filter(Boolean);
        for (const o of objects(schema, hintFor, data.vars, samples)) {
          if (claim && "event" in schema.properties) o.event = claim;
          const out = evaluateTable(table, { ...base, vars: { ...data.vars, ...o }, files: { ...data.files, ...files } });
          if (!wants(out)) continue;
          (rows[proc] ??= {})[key] ??= [];
          rows[proc][key].push({ attempt: visits[key], ...(Object.keys(files).length ? { files } : {}), outputs: o });
          Object.assign(data.vars, o);
          Object.assign(data.files, files);
          after(out);
          found++;
          yield {};
          if (found >= BRANCH) return;
        }
        if (!found) throw new SmokeError(`${proc}/${key}: no schema-minimal output of its agent takes ${ev}`);
      } else if (Object.keys(s.asks ?? {}).length) {
        const ids = Object.keys(s.asks);
        // a decline first when the event's rule reads one, else answers
        const rule = (s.table ?? []).find((r) => r.event === ev);
        const declines = /\.status\s*==\s*"declined"/.test(String(rule?.when ?? ""));
        for (const id of ids) {
          const schema = s.asks[id].schema ?? { type: "object" };
          const tries = declines ? [{ status: "declined", value: {}, reason: "Not now." }] : [];
          if (!declines) for (const v of objects(schema, (k) => hintsOf(text, `forms.${id}.value.${k}`), data.vars, pathAnswers[id] ?? [])) tries.push({ status: "answered", value: v, reason: "" });
          for (const f of tries) {
            const out = evaluateTable(table, { ...base, forms: { [id]: f } });
            if (!wants(out)) continue;
            answers.push(f.status === "declined" ? { request: id, decline: f.reason } : { request: id, value: f.value });
            after(out);
            found++;
            yield {};
            if (found >= BRANCH) return;
          }
        }
        if (!found) throw new SmokeError(`${proc}/${key}: no answer its form schema allows takes ${ev}`);
      } else {
        hit = evaluateTable(table, base);
        if (!wants(hit)) throw new SmokeError(`${proc}/${key}: the simulated data takes ${hit.proposal?.event ?? "no event"}, not ${ev} (the route's earlier inputs decide it)`);
        after(hit);
        yield {};
      }
    }
  }
  /** Steps `pairs` (`Stack/Leaf:event`) over `data`, each with the smallest input that takes its event; when a later
   * step finds none, an earlier step tries its next input (backtracking, at most BRANCH inputs a step, BUDGET steps). */
  const walkPairs = (proc, pairs, data, visits, depth = 0, onEntry) => {
    let budget = BUDGET;
    let deepest;
    const snap = () => ({ d: structuredClone({ vars: data.vars, files: data.files, shared: data.shared }), v: { ...visits }, a: answers.length, r: structuredClone(rows) });
    const restore = (x) => {
      for (const k of ["vars", "files", "shared"]) {
        for (const p of Object.keys(data[k])) delete data[k][p];
        Object.assign(data[k], structuredClone(x.d[k]));
      }
      for (const p of Object.keys(visits)) delete visits[p];
      Object.assign(visits, x.v);
      answers.length = x.a;
      for (const p of Object.keys(rows)) delete rows[p];
      Object.assign(rows, structuredClone(x.r));
    };
    const go = (i) => {
      if (i >= pairs.length) return true;
      if (budget-- <= 0) throw new SmokeError(`${proc}: no inputs found within ${BUDGET} steps (${deepest?.message ?? "the search ran out"})`);
      const at = snap();
      try {
        for (const o of stepOptions(proc, pairs[i], data, visits, depth, onEntry)) {
          if (o.stop || go(i + 1)) return true;
          restore(at);
        }
      } catch (e) {
        if (!(e instanceof SmokeError)) throw e;
        if (!deepest || i >= deepest.i) deepest = { i, message: e.message };
        restore(at);
        return false;
      }
      return false;
    };
    if (!go(0)) throw new SmokeError(deepest?.message ?? `${proc}: no inputs take the route`);
  };
  /** The data a process holds on entering a state: the parent's witness to its spawning state first (the spawn's
   * parameters), then its own witness. `witnessOf(proc)` gives { pairs, spawner: { parent, key, pairs } }. */
  const dataAt = (proc, pairs, witnessOf, depth = 0) => {
    let params = paramsOf(proc);
    const up = witnessOf(proc);
    const shared = {};
    if (up?.spawner && depth < 3) {
      const parent = up.spawner.parent;
      const pd = dataAt(parent, up.spawner.pairs, witnessOf, depth + 1);
      let spawnParams;
      walkPairs(parent, [`${up.spawner.key}:__entry`], pd, {}, 0, (key, plan) => {
        spawnParams = plan.spawns.find((x) => x.process === proc)?.parameters;
        return "stop";
      });
      if (spawnParams) params = paramsOf(proc, spawnParams);
      Object.assign(shared, pd.shared);
    }
    const data = { vars: { ...params }, files: {}, shared };
    walkPairs(proc, pairs, data, {});
    return data;
  };
  /** Whether some input the schemas allow makes `key` take `ev`, with the data a witness route leaves. */
  const produce = (proc, pairs, key, ev, witnessOf) => {
    try {
      const data = dataAt(proc, pairs, witnessOf);
      const before = answers.length;
      walkPairs(proc, [`${key}:${ev}`], data, {}, 0);
      answers.length = before;
      return { ok: true };
    } catch (e) {
      if (e instanceof SmokeError) return { ok: false, reason: e.message };
      throw e;
    }
  };
  return { walkProcess, mainEnd, paramsOf, answers, rows, produce };
}

/** Builds the smoke path of the library's root and runs it once. */
export { Walker, SmokeError };

export function smoke(work, loaded, engine, routes, { run = true } = {}) {
  const spawned = new Set();
  for (const p of Object.values(loaded.lib)) {
    const walk = (s) => {
      if (s.spawn?.process) spawned.add(s.spawn.process);
      for (const x of s.spawns ?? []) spawned.add(typeof x === "string" ? x : x?.process);
      for (const c of s.states ?? []) walk(c);
    };
    walk(p.chart);
  }
  const root = Object.keys(loaded.lib).find((n) => !spawned.has(n)) ?? Object.keys(loaded.lib)[0];
  const w = Walker(loaded, engine, routes, work);
  const end = w.mainEnd(root);
  if (!end) return { status: "NOT GENERATED", reason: `${root} has no reachable end` };
  // the start parameters: the paths' own, when one gives them (fixtures), else defaults and schema-minimal values
  let given = {};
  const pdir = join(work, "paths");
  if (existsSync(pdir))
    for (const f of readdirSync(pdir).filter((f) => f.endsWith(".json")).sort()) {
      try {
        const p = JSON.parse(readFileSync(join(pdir, f)));
        if (p.process === root && p.params && Object.keys(p.params).length) {
          given = p.params;
          break;
        }
      } catch {}
    }
  let walked;
  try {
    walked = w.walkProcess(root, end, w.paramsOf(root, given), {});
  } catch (e) {
    if (e instanceof SmokeError) return { status: "NOT GENERATED", reason: e.message, end, root };
    throw e;
  }
  const pathFile = { process: root, expect: end, ...(Object.keys(given).length ? { params: given } : {}), route: walked.route.route.map((p) => `${p.slice(0, p.lastIndexOf(":")).split("/").at(-1)}:${p.slice(p.lastIndexOf(":") + 1)}`), answers: w.answers };
  const out = { status: "GENERATED", root, end, path: pathFile, rows: w.rows };
  mkdirSync(join(work, "logs", "check"), { recursive: true });
  writeFileSync(join(work, "logs", "check", "smoke.path.json"), `${JSON.stringify(pathFile, null, 1)}\n`);
  if (!run) return out;
  // a copy of the work folder: the generated rows replace its stand-ins there, never in the work folder itself
  const copy = join(work, ".home", "_smoke");
  rmSync(copy, { recursive: true, force: true });
  mkdirSync(copy, { recursive: true });
  for (const d of ["processes", "fixtures"]) if (existsSync(join(work, d))) cpSync(join(work, d), join(copy, d), { recursive: true });
  mkdirSync(join(copy, "paths"), { recursive: true });
  writeFileSync(join(copy, "paths", "smoke.json"), `${JSON.stringify(pathFile, null, 1)}\n`);
  for (const [proc, byState] of Object.entries(w.rows)) {
    const dir = join(copy, "processes", proc);
    mkdirSync(join(dir, "scripted"), { recursive: true });
    mkdirSync(join(dir, "lib"), { recursive: true });
    // the last row of each state also plays without its attempt (a visit the route did not foresee)
    for (const rs of Object.values(byState)) rs.push({ ...rs.at(-1), attempt: undefined });
    writeFileSync(join(dir, "scripted", "standins.json"), `${JSON.stringify(byState, null, 1)}\n`);
    cpSync(join(here, "standins.ts"), join(dir, "lib", "standins.ts"));
    for (const f of readdirSync(join(dir, "scripted"))) if (f.endsWith(".ts")) rmSync(join(dir, "scripted", f));
    writeFileSync(join(dir, "scripted", "index.ts"), `// Generated by the static check's smoke run (smoke.mjs).\nimport { play } from "../lib/standins.ts";\n${Object.keys(byState).map((k) => `export const ${k} = play(${JSON.stringify(k)});`).join("\n")}\n`);
  }
  const t = performance.now();
  const r = spawnSync("bash", [join(here, "check.sh"), copy, "smoke"], { encoding: "utf8", env: { ...process.env, CHECK_LAYERS: "0", CHECK_LIMIT: process.env.CHECK_LIMIT ?? "120" } });
  const line = (r.stdout ?? "").split("\n").find((l) => /^(PASS|FAIL|NOT ENDED|REFUSED) /.test(l)) ?? (r.stdout ?? "").split("\n").filter(Boolean).slice(-3).join(" / ");
  return { ...out, status: /^PASS /.test(line) ? "PASS" : "FAIL", line: line.trim(), ms: Math.round(performance.now() - t), copy };
}
