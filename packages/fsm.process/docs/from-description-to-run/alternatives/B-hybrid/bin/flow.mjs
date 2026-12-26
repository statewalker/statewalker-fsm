#!/usr/bin/env node
// The route-sensitive data-flow check, the minimum the hybrid needs until the shared `check.sh --static` lands:
// along every route layer 1 walks (routes.mjs: each pair, each bound, each loop up to its cap), each variable or file a
// leaf reads as required must be written by an earlier step of that route, or be a parameter, a constant or an import.
// What writes: a leaf's declared outputs, the `set` of the rule whose event the route takes, the leaf's `write`
// entries, a spawn's `into`. Advice only (one line each, `FLOW <Process>/<State> reads <what> unwritten on N route(s),
// e.g. <route>`); exit 0 always.
//   node flow.mjs <work>      SKILL_SCRIPTS: the skill's scripts folder (default: the repository's)
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const scripts = resolve(process.env.SKILL_SCRIPTS ?? join(here, "../../../../../../../.claude/skills/fsm-process-from-description/scripts"));
const { loadLibrary, routesOf } = await import(pathToFileURL(join(scripts, "routes.mjs")).href);
const work = resolve(process.argv[2] ?? ".");
if (!existsSync(join(work, "processes"))) {
  console.log("flow: no processes/");
  process.exit(0);
}
let loaded;
try {
  loaded = await loadLibrary(work);
} catch (e) {
  console.log(`flow: the library does not load: ${e.message}`);
  process.exit(0);
}
const routes = routesOf(work, loaded, { replay: false });
const findings = new Map();
let checked = 0;
for (const [name, { chart, raw, manifest }] of Object.entries(loaded.lib)) {
  const leaves = new Map();
  const walk = (s) => {
    leaves.set(s.key, s);
    for (const c of s.states ?? []) walk(c);
  };
  walk(raw);
  const start = new Set([
    ...Object.keys(manifest.parameters?.properties ?? {}).map((k) => `var:${k}`),
    ...Object.keys(raw.constants ?? {}).map((k) => `var:${k}`),
    ...(raw.imports?.files ?? raw.imports ?? []).flatMap((i) => (typeof i === "string" ? [`file:${i}`] : i?.path ? [`file:${i.path}`] : [])),
  ]);
  // what an ancestor composite declares as an input is the parent's (inherited), not checked here
  for (const r of routes.processes[name]?.routes ?? []) {
    checked++;
    const written = new Set(start);
    for (const pair of r.route) {
      const at = pair.lastIndexOf(":");
      const key = pair.slice(0, at).split("/").at(-1);
      const event = pair.slice(at + 1);
      const s = leaves.get(key);
      if (!s) continue;
      for (const v of s.inputs?.variables ?? []) if (v.required !== false && !written.has(`var:${v.name}`)) note(name, key, `variable ${v.name}`, r);
      for (const f of s.inputs?.files ?? []) if (f.required !== false && !written.has(`file:${f.path}`)) note(name, key, `file ${f.path}`, r);
      if (["failed", "timedOut", "childFailed", "cancel"].includes(event)) continue;
      for (const v of s.outputs?.variables ?? []) written.add(`var:${v.name}`);
      for (const f of s.outputs?.files ?? []) written.add(`file:${f.path}`);
      for (const w of s.write ?? []) written.add(`file:${w.path}`);
      if (s.spawn?.into) written.add(`var:${s.spawn.into}`);
      const rules = Array.isArray(s.events) ? s.events : [];
      for (const rule of rules.filter((x) => x.event === event)) for (const k of Object.keys(rule.set ?? {})) written.add(`var:${k}`);
    }
  }
}
function note(proc, state, what, r) {
  const k = `${proc}/${state} reads ${what}`;
  const o = findings.get(k) ?? { n: 0, example: r.route.map((p) => p.slice(proc.length + 1)).join(" ") };
  o.n++;
  findings.set(k, o);
}
for (const [k, o] of findings) console.log(`FLOW ${k} unwritten on ${o.n} route(s), e.g. ${o.example.slice(0, 300)}`);
console.log(`flow: ${findings.size ? `${findings.size} finding(s)` : "ok"} (${checked} routes walked; advice)`);
