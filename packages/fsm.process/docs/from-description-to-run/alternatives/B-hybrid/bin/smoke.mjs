#!/usr/bin/env node
// The smoke path, made by code: no agent writes it. From layer 1's covering routes (routes.mjs) it takes the root
// process's first route ending on its main end (fixtures/smoke-params.json's `expect` when given, else the first route
// not ending on an engine failure), and answers each form on that route, and on the first covering route of each child
// it spawns, with a value its rules accept for the route's event: candidates from the form's schema (enums, bounds,
// defaults) and the rules' own literals, each combination evaluated by the engine's evaluateTable. Agent states play
// the library's own stand-ins. Writes <work>/paths/smoke.json:
//   { process, expect, params, route, answers, "smoke": true }
// params: fixtures/smoke-params.json ({ "params": {…}, "expect"? } or the parameters alone), else the manifest's
// defaults and a placeholder per required one. Exit 1 when no route or no root is found.
//   node smoke.mjs <work>      SKILL_SCRIPTS: the skill's scripts folder (default: the repository's)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const scripts = resolve(process.env.SKILL_SCRIPTS ?? join(here, "../../../../../../../.claude/skills/fsm-process-from-description/scripts"));
const { loadLibrary, routesOf, spawnedBy } = await import(pathToFileURL(join(scripts, "routes.mjs")).href);
const work = resolve(process.argv[2] ?? ".");
const ENGINE = new Set(["failed", "timedOut", "childFailed", "checkFailed", "cancel", "cancelled"]);
const loaded = await loadLibrary(work);
const { lib, engine } = loaded;
const routes = routesOf(work, loaded, { replay: false });

const spawned = new Set();
const walkAll = (s, f) => {
  f(s);
  for (const c of s.states ?? []) walkAll(c, f);
};
for (const { raw } of Object.values(lib)) walkAll(raw, (s) => spawnedBy(s).forEach((p) => spawned.add(p)));
const roots = Object.keys(lib).filter((n) => !spawned.has(n));
const size = (n) => {
  let k = 0;
  walkAll(lib[n].raw, () => k++);
  return k;
};
const root = roots.sort((a, b) => size(b) - size(a))[0];
if (!root) {
  console.log("smoke: no root process (every process is spawned by another)");
  process.exit(1);
}
const hintFile = join(work, "fixtures", "smoke-params.json");
const hint = existsSync(hintFile) ? JSON.parse(readFileSync(hintFile, "utf8")) : undefined;
const hintParams = hint && typeof hint.params === "object" ? hint.params : hint && !("expect" in hint) ? hint : undefined;
const paramsOf = (name, given = {}) => {
  const props = lib[name].manifest.parameters?.properties ?? {};
  const out = {};
  for (const [k, p] of Object.entries(props)) if (p.default !== undefined) out[k] = p.default;
  for (const k of lib[name].manifest.parameters?.required ?? []) if (out[k] === undefined) out[k] = placeholder(props[k] ?? {}, k);
  return { ...out, ...given };
};
const params = paramsOf(root, hintParams ?? {});

function placeholder(p, name) {
  if (p.enum) return p.enum[0];
  if (p.type === "integer" || p.type === "number") return p.minimum ?? 1;
  if (p.type === "boolean") return false;
  if (p.type === "array") return [placeholder(p.items ?? { type: "string" }, name)];
  if (p.type === "object") return {};
  return existsSync(join(work, "fixtures", name)) ? `$FIXTURES/${name}` : `Smoke ${name}`;
}

const covers = (name) => routes.processes[name]?.cover ?? [];
const pick = (name, expect) => covers(name).find((r) => (expect ? r.at(-1).endsWith(`:${expect}`) : !ENGINE.has(r.at(-1).split(":").at(-1)))) ?? covers(name)[0];
const route = pick(root, hint?.expect);
if (!route) {
  console.log(`smoke: ${root} has no covering route`);
  process.exit(1);
}

const literals = (text) => [...String(text).matchAll(/("(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?|true|false)/g)].map((m) => JSON.parse(m[1]));
function candidates(prop, rulesText, field) {
  const lits = literals(rulesText.split(field).slice(1).map((s) => s.slice(0, 60)).join(" "));
  if (prop.enum) return [...prop.enum];
  if (prop.type === "boolean") return [true, false];
  if (prop.type === "integer" || prop.type === "number") {
    const nums = lits.filter((x) => typeof x === "number").flatMap((x) => [x, x + 1, x - 1]);
    return [...new Set([...(prop.default !== undefined ? [prop.default] : []), ...nums, prop.minimum ?? 1, 1, 0, 100, 5000])].filter((x) => (prop.minimum === undefined || x >= prop.minimum) && (prop.maximum === undefined || x <= prop.maximum) && (prop.type === "number" || Number.isInteger(x)));
  }
  if (prop.type === "array") return [[placeholder(prop.items ?? { type: "string" }, field)], []];
  if (prop.type === "object") return [{}];
  const strs = lits.filter((x) => typeof x === "string" && x);
  return [...new Set([...(prop.default !== undefined ? [prop.default] : []), `Smoke test ${field}: a plain, complete answer.`, ...strs])];
}

const tables = new Map();
function tableOf(name, leaf) {
  const k = `${name}/${leaf.key}`;
  if (!tables.has(k)) {
    const { chart, manifest } = lib[name];
    try {
      tables.set(k, engine.compileTable({ state: leaf, agent: false, parameters: manifest.parameters, variables: engine.chartVariableSchemas(chart), constants: chart.constants }).table);
    } catch {
      tables.set(k, undefined);
    }
  }
  return tables.get(k);
}
const dataOf = (leaf, vars, forms) => ({ vars, files: {}, forms, children: [], shared: {}, state: { visit: 1, enteredAt: 0, key: leaf.key, reason: "" } });
let budget = 20000;
/** The values of each ask of a form leaf giving `event`, with what the rule assigns: [{ answer, assign, forms }]. */
function answersFor(name, leaf, event, vars, forms) {
  const table = tableOf(name, leaf);
  if (!table) return [];
  const text = (leaf.table ?? []).map((r) => `${r.when} ${Object.values(r.set ?? {}).join(" ")}`).join(" ");
  const out = [];
  const tryData = (answer, f) => {
    if (--budget < 0) return;
    try {
      const p = engine.evaluateTable(table, dataOf(leaf, vars, f)).proposal;
      if (p?.event === event) out.push({ answer, assign: p.assign ?? {}, forms: f });
    } catch {}
  };
  for (const [id, ask] of Object.entries(leaf.asks ?? {})) {
    tryData({ request: id, decline: "smoke run" }, { ...forms, [id]: { status: "declined", value: {}, reason: "smoke run" } });
    const props = schemaOf(ask).properties ?? {};
    const fields = Object.keys(props);
    const lists = fields.map((f) => candidates(props[f], text, f).slice(0, 8));
    const idx = fields.map(() => 0);
    for (let tried = 0; tried < 3000 && out.length < 12 && budget > 0; tried++) {
      const value = Object.fromEntries(fields.map((f, i) => [f, lists[i][idx[i]]]).filter(([, v]) => v !== undefined));
      tryData({ request: id, value }, { ...forms, [id]: { status: "answered", value, reason: "" } });
      let i = 0;
      while (i < idx.length && ++idx[i] >= lists[i].length) idx[i++] = 0;
      if (i >= idx.length) break;
    }
  }
  return out;
}

/** A form's answer schema: its own, or the engine's for an approval or a choice (definitions/requests.ts). */
function schemaOf(ask) {
  if (ask.schema) return ask.schema;
  if (ask.kind === "approval") return { properties: { decision: { type: "string", enum: ["approve", "reject"] }, comment: { type: "string" } } };
  if (ask.kind === "choice") return { properties: { choice: { type: "string", enum: (ask.options ?? []).map((o) => (typeof o === "string" ? o : o.value)) } } };
  return {};
}

/** Answers for the steps from i on, backtracking over each form's accepted values so later decisions hold. */
function solve(name, leaves, steps, i, vars, forms) {
  if (i >= steps.length) return [];
  const pair = steps[i];
  const at = pair.lastIndexOf(":");
  const leaf = leaves.get(pair.slice(0, at).split("/").at(-1));
  const event = pair.slice(at + 1);
  if (!leaf) return solve(name, leaves, steps, i + 1, vars, forms);
  if (leaf.asks && Object.keys(leaf.asks).length && !leaf.agent) {
    for (const c of answersFor(name, leaf, event, vars, forms)) {
      const rest = solve(name, leaves, steps, i + 1, { ...vars, ...c.assign }, c.forms);
      if (rest) return [c.answer, ...rest];
      if (budget < 0) break;
    }
    return undefined;
  }
  const table = !leaf.agent && leaf.table ? tableOf(name, leaf) : undefined;
  if (table) {
    try {
      const p = engine.evaluateTable(table, dataOf(leaf, vars, forms)).proposal;
      if (p && p.event !== event) return undefined;
      return solve(name, leaves, steps, i + 1, { ...vars, ...(p?.assign ?? {}) }, forms);
    } catch {}
  }
  return solve(name, leaves, steps, i + 1, vars, forms);
}

const answers = [];
const notes = [];
function walkRoute(name, steps, vars, depth) {
  const leaves = new Map();
  walkAll(lib[name].chart, (s) => leaves.set(s.key, s));
  const found = solve(name, leaves, steps, 0, { ...vars }, {});
  if (found) answers.push(...found);
  else notes.push(`${name}: no form answers found that keep to the route (the forms on it are left unanswered)`);
  for (const pair of steps) {
    const leaf = leaves.get(pair.slice(0, pair.lastIndexOf(":")).split("/").at(-1));
    if (!leaf) continue;
    for (const child of spawnedBy(leaf)) {
      if (depth > 3 || !lib[child]) continue;
      const each = leaf.spawn?.forEach ? (/params\.(\w+)/.exec(leaf.spawn.forEach)?.[1] ?? /vars\.(\w+)/.exec(leaf.spawn.forEach)?.[1]) : undefined;
      const n = each && Array.isArray(vars[each]) ? vars[each].length : leaf.spawn?.forEach ? 2 : 1;
      const cr = pick(child);
      if (!cr) continue;
      for (let k = 0; k < n; k++) walkRoute(child, cr, paramsOf(child), depth + 1);
      if (leaf.spawn?.forEach && !(each && Array.isArray(vars[each]))) notes.push(`${name}/${leaf.key} spawns ${child} per item of ${leaf.spawn.forEach}: answered for 2 items`);
    }
  }
}
walkRoute(root, route, { ...params }, 0);
const path = {
  process: root,
  expect: route.at(-1).split(":").at(-1),
  ...(Object.keys(params).length ? { params } : {}),
  route: route.map((p) => p.slice(root.length + 1)),
  answers,
  smoke: true,
};
mkdirSync(join(work, "paths"), { recursive: true });
writeFileSync(join(work, "paths", "smoke.json"), `${JSON.stringify(path, null, 1)}\n`);
console.log(`smoke: ${root}, ${route.length} steps to ${path.expect}, ${answers.length} answers${hint ? " (fixtures/smoke-params.json)" : ""}`);
for (const n of notes) console.log(`  ${n}`);
