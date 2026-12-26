#!/usr/bin/env node
// Lints <work>/MAPPING.md against the charts and the path files; prints one line per problem, exits 1 when any.
//   node mapping.mjs <work>
// - every state and event key of processes/*/process.fsm.json appears in MAPPING.md under the same name;
// - a row naming a path (a backticked path name, or `paths/<name>.json`) and a check of it (`route`, `visits`,
//   `children`, `files`, `forms`, `vars`, `params`) holds against that path file: the file has that check, and the
//   file names after a `files` check (`fixtures/.server/log.jsonl`) appear in it;
// - a backticked name after the word "path" or "paths" is a path file.
// It reads only JSON, so it runs before validate.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const work = process.argv[2];
const problems = [];
const mappingFile = join(work, "MAPPING.md");
const mapping = existsSync(mappingFile) ? readFileSync(mappingFile, "utf8") : "";
if (!mapping) problems.push("MAPPING.md: missing or empty");

const keys = new Set();
const walk = (s, n) => {
  keys.add(`${n}/${s.key}`);
  Object.keys(s.events ?? {}).forEach((e) => keys.add(`${n}/${e}`));
  (s.states ?? []).forEach((c) => walk(c, n));
};
const processes = join(work, "processes");
for (const d of existsSync(processes) ? readdirSync(processes) : []) {
  const f = join(processes, d, "process.fsm.json");
  if (!existsSync(f)) continue;
  try { walk(JSON.parse(readFileSync(f, "utf8")), d); }
  catch (e) { problems.push(`MAPPING.md: cannot read processes/${d}/process.fsm.json (${e.message.split("\n")[0]})`); }
}
const has = (k) => new RegExp(`(^|[^A-Za-z0-9_])${k}([^A-Za-z0-9_]|$)`).test(mapping);
const lack = [...keys].filter((k) => !has(k.split("/")[1]));
if (lack.length) problems.push(`MAPPING.md lacks: ${lack.join(" ")}`);

const pathsDir = join(work, "paths");
const paths = new Map();
for (const f of existsSync(pathsDir) ? readdirSync(pathsDir) : []) {
  if (!f.endsWith(".json")) continue;
  const text = readFileSync(join(pathsDir, f), "utf8");
  let json;
  try { json = JSON.parse(text); } catch { json = undefined; }
  paths.set(f.slice(0, -5), { text, json });
}
const CHECKS = new Set(["route", "visits", "children", "files", "forms", "vars", "params"]);
const pathName = (t) => (t.match(/^paths\/(.+)\.json$/)?.[1] ?? t);
const fileLike = (t) => !/\s/.test(t) && !/^[A-Z]/.test(t) && (/\.[a-z0-9]+$/i.test(t) || t.includes("/"));

mapping.split("\n").forEach((line, i) => {
  const row = `MAPPING.md line ${i + 1}`;
  // names after "path"/"paths" must be path files
  for (const m of line.matchAll(/\bpaths?\s+((?:`[^`]+`(?:,\s*|\s+and\s+)?)+)/g))
    for (const t of m[1].match(/`[^`]+`/g).map((x) => pathName(x.slice(1, -1))))
      if (!paths.has(t)) problems.push(`${row}: no path file paths/${t}.json`);
  // each check token belongs to the nearest path named before it in its cell (else after it)
  const cells = line.split("|");
  for (const cell of cells) {
    const tokens = [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
    const refs = tokens.map((t, j) => (paths.has(pathName(t)) ? j : -1)).filter((j) => j >= 0);
    if (!refs.length) continue;
    tokens.forEach((t, j) => {
      if (!CHECKS.has(t)) return;
      const ref = [...refs].reverse().find((r) => r < j) ?? refs.find((r) => r > j);
      const name = pathName(tokens[ref]);
      const p = paths.get(name);
      if (!p.json) { problems.push(`${row}: paths/${name}.json is not valid JSON`); return; }
      if (p.json[t] === undefined) { problems.push(`${row}: paths/${name}.json has no \`${t}\` check`); return; }
      if (t !== "files") return;
      const next = refs.find((r) => r > j) ?? tokens.length;
      for (const f of tokens.slice(j + 1, next).filter(fileLike)) {
        const alt = f.startsWith("fixtures/") ? f.replace(/^fixtures\//, "$FIXTURES/") : f;
        if (!Object.keys(p.json.files).some((k) => k.includes(f) || k.includes(alt)))
          problems.push(`${row}: paths/${name}.json checks no file \`${f}\``);
      }
    });
  }
});

for (const p of problems) console.log(p);
process.exit(problems.length ? 1 : 0);
