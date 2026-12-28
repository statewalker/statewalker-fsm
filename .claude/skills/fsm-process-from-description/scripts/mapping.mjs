#!/usr/bin/env node
// Lints <work>/MAPPING.md against the charts and the path files; prints one line per problem, exits 1 when any.
//   node mapping.mjs <work>
// - every state and event key of processes/*/process.fsm.json appears in MAPPING.md under the same name;
// - each event description names one fact: no " or ", no " and " before a second verb (chart.md, "An event is one fact");
// - an event the Cast gives to (check), (decision), (handler), (join) or (clock) is not worded as a role's act ("The <role> …");
// - every end of a root process (one no state spawns) is backticked in MAPPING.md's Goals (SKILL step 3);
// - each (state, event) has one sender in the Cast (`event` or `event` (`State`) in the sends column, `State` (`event`) in states);
// - once paths/ holds path files: a backticked name after "path"/"paths" is a path file, and a row naming a path and a
//   check of it (`route`, `visits`, `children`, `files`, `forms`, `vars`, `params`, never path names) holds against that
//   path file: the file has that check, and the file names after a `files` check (`fixtures/.server/log.jsonl`) appear in it.
// It reads only JSON, so it runs before validate.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const work = process.argv[2];
const problems = [];
const mappingFile = join(work, "MAPPING.md");
const mapping = existsSync(mappingFile) ? readFileSync(mappingFile, "utf8") : "";
if (!mapping) problems.push("MAPPING.md: missing or empty");

const keys = new Set();
const events = []; // { proc, state, event, text }
const charts = new Map();
const walk = (s, n) => {
  keys.add(`${n}/${s.key}`);
  // An events table (a list of rules): each rule's event, its text the first description given;
  // its rounds' send-back and exhaustion events too. Else a map { event: text }.
  const declared = new Map();
  if (Array.isArray(s.events)) {
    for (const r of s.events)
      if (r?.event && (!declared.has(r.event) || !declared.get(r.event)))
        declared.set(r.event, r.description ?? "");
    if (s.rounds)
      for (const e of [s.rounds.event ?? "revise", s.rounds.onExhausted])
        if (e && !declared.has(e)) declared.set(e, "");
  } else
    for (const [e, v] of Object.entries(s.events ?? {}))
      declared.set(e, typeof v === "string" ? v : (v?.description ?? ""));
  for (const [e, text] of declared) {
    keys.add(`${n}/${e}`);
    events.push({ proc: n, state: s.key, event: e, text });
  }
  (s.states ?? []).forEach((c) => walk(c, n));
};
const processes = join(work, "processes");
for (const d of existsSync(processes) ? readdirSync(processes) : []) {
  const f = join(processes, d, "process.fsm.json");
  if (!existsSync(f)) continue;
  try {
    const chart = JSON.parse(readFileSync(f, "utf8"));
    charts.set(d, chart);
    walk(chart, d);
  } catch (e) {
    problems.push(
      `MAPPING.md: cannot read processes/${d}/process.fsm.json (${e.message.split("\n")[0]})`,
    );
  }
}
const has = (k) => new RegExp(`(^|[^A-Za-z0-9_])${k}([^A-Za-z0-9_]|$)`).test(mapping);
const lack = [...keys].filter((k) => !has(k.split("/")[1]));
if (lack.length) problems.push(`MAPPING.md lacks: ${lack.join(" ")}`);

// One fact per event: " or ", or " and " before a second verb ("and sent it back" names the route, not a fact).
const unquoted = (t) => t.replace(/"[^"]*"|“[^”]*”/g, '""');
const VERB =
  "(?:\\w+ed|left|gave|found|kept|wrote|said|made|took|chose|put|got|ran|told|saw|knew|built)";
const twoFacts = new RegExp(
  `\\bor\\b|\\band (?!sent\\b)(?:(?:the|its|their|a|an|no) \\w+ )?${VERB}\\b`,
);
for (const ev of events) {
  const m = unquoted(ev.text).match(twoFacts);
  if (m)
    problems.push(
      `processes/${ev.proc}/process.fsm.json: ${ev.state}.${ev.event} "${ev.text}" joins two facts ("${m[0]}"): one event per fact, or the fact they share (chart.md, An event is one fact)`,
    );
}

// Sections of MAPPING.md by heading.
const section = (name) => {
  const out = [];
  let on = false;
  for (const line of mapping.split("\n")) {
    if (/^#+\s/.test(line)) on = new RegExp(`^#+\\s+${name}\\b`, "i").test(line);
    else if (on) out.push(line);
  }
  return out;
};
const ticks = (t) => [...t.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
const squash = (t) => t.toLowerCase().replace(/[^a-z0-9]/g, "");

// Senders: each (state, event) has one sender in the Cast; one the Cast gives to a check, decision, handler, join or
// clock is not worded as a role's act.
const rows = [];
for (const line of section("Cast")) {
  const cells = line
    .split("|")
    .slice(1, -1)
    .map((c) => c.trim());
  if (cells.length < 3 || /^-+$/.test(cells[0]) || cells[0] === "role") continue;
  const kind = /^\((\w+)/.exec(cells[0])?.[1];
  rows.push({
    cells,
    kind,
    role: kind
      ? undefined
      : cells[0]
          .replace(/\(.*$/, "")
          .replace(/`[^`]*`/g, "")
          .trim(),
  });
}
const roles = new Set(
  rows
    .filter((r) => r.role)
    .flatMap((r) => r.role.split(/\s*[/,]\s*/))
    .map(squash)
    .filter(Boolean),
);
const senders = new Map(); // "State.event" → [row]
for (const row of rows) {
  const states = new Set(ticks(row.cells[1]));
  const given = []; // [event, Set of states | undefined]
  for (const m of row.cells[1].matchAll(/`([^`]+)`\s*\(([^)]*)\)/g))
    ticks(m[2]).forEach((e) => given.push([e, new Set([m[1]])]));
  for (const m of row.cells[2].matchAll(/`([^`]+)`(?:\s*\(([^)]*)\))?/g)) {
    const only = new Set(ticks(m[2] ?? "").filter((t) => events.some((e) => e.state === t)));
    given.push([m[1], only.size ? only : undefined]);
  }
  for (const [event, only] of given) {
    let sent = events.filter((e) => e.event === event && (only ?? states).has(e.state));
    if (!sent.length && !only) sent = events.filter((e) => e.event === event);
    for (const ev of sent) {
      const k = `${ev.proc}/${ev.state}.${ev.event}`;
      if (!(senders.get(k) ?? []).includes(row)) senders.set(k, [...(senders.get(k) ?? []), row]);
    }
  }
}
// "The <role> …" (not "The <role>'s …"): a role as the subject
const roleSubject = (text) => {
  const words =
    text
      .match(/^The ((?:[A-Za-z-]+ ?){1,3})/)?.[1]
      ?.trim()
      .split(" ") ?? [];
  return words.some(
    (_, i) =>
      roles.has(squash(words.slice(0, i + 1).join(""))) &&
      !text.slice(4).startsWith(`${words.slice(0, i + 1).join(" ")}'`),
  );
};
for (const ev of events) {
  const by = senders.get(`${ev.proc}/${ev.state}.${ev.event}`) ?? [];
  const where = `processes/${ev.proc}/process.fsm.json: ${ev.state}.${ev.event}`;
  if (by.length > 1)
    problems.push(
      `MAPPING.md Cast: ${ev.state}.${ev.event} has ${by.length} senders (${by.map((r) => r.cells[0]).join("; ")}): one sender per event in a state`,
    );
  const engine = by.find((r) => /^(check|decision|handler|join|clock)$/.test(r.kind ?? ""));
  if (engine && roleSubject(ev.text))
    problems.push(
      `${where} "${ev.text}": the Cast gives it to (${engine.kind}), so its subject is the ${engine.kind}, not a role ("The check found …")`,
    );
}

// Root ends: each end a root process (one no state spawns) can reach is backticked in Goals, with the fact true there.
const spawned = new Set();
const spawnsOf = (s) => {
  (s.spawns ?? []).forEach((n) => spawned.add(n));
  (s.states ?? []).forEach(spawnsOf);
};
charts.forEach(spawnsOf);
const goals = section("Goals").join("\n");
for (const [name, chart] of charts) {
  if (spawned.has(name)) continue;
  const ends = [
    ...new Set(
      (chart.transitions ?? []).filter((t) => t[2] === "" && t[1] !== "*").map((t) => t[1]),
    ),
  ];
  const missing = ends.filter((e) => !ticks(goals).includes(e));
  if (missing.length)
    problems.push(
      `MAPPING.md Goals: \`${name}\` can end on ${missing.map((e) => `\`${e}\``).join(", ")}, which Goals does not name: name each, backticked, beside the outcome fact true there (SKILL step 3)`,
    );
}

const pathsDir = join(work, "paths");
const paths = new Map();
for (const f of existsSync(pathsDir) ? readdirSync(pathsDir) : []) {
  if (!f.endsWith(".json")) continue;
  const text = readFileSync(join(pathsDir, f), "utf8");
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = undefined;
  }
  paths.set(f.slice(0, -5), { text, json });
}
const CHECKS = new Set(["route", "visits", "children", "files", "forms", "vars", "params"]);
const pathName = (t) => t.match(/^paths\/(.+)\.json$/)?.[1] ?? t;
const fileLike = (t) =>
  !/\s/.test(t) && !/^[A-Z]/.test(t) && (/\.[a-z0-9]+$/i.test(t) || t.includes("/"));

if (paths.size)
  mapping.split("\n").forEach((line, i) => {
    const row = `MAPPING.md line ${i + 1}`;
    // names after "path"/"paths" must be path files
    for (const m of line.matchAll(/\bpaths?\s+((?:`[^`]+`(?:,\s*|\s+and\s+)?)+)/g))
      for (const t of m[1].match(/`[^`]+`/g).map((x) => pathName(x.slice(1, -1))))
        if (CHECKS.has(t)) break;
        else if (!paths.has(t)) problems.push(`${row}: no path file paths/${t}.json`);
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
        if (!p.json) {
          problems.push(`${row}: paths/${name}.json is not valid JSON`);
          return;
        }
        if (p.json[t] === undefined) {
          problems.push(`${row}: paths/${name}.json has no \`${t}\` check`);
          return;
        }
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
