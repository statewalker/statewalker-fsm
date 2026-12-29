#!/usr/bin/env node
// interactions.mjs <model.json> [--log <log.json>]: who tells whom what, by code alone.
// From a model: which role's words another role's form or prompt shows (a value is followed from the step that made it
// through decisions, files, a child's parameters and the shared data), and whose step opens whose. Prints JSON:
//   tells    [{from, to, carries, at}]      `to` is shown what `from` gave
//   follows  [{from, to, at}]               `to` is asked once `from` has acted, and shown nothing of it
//   unread   [{file, at}]                   a text code wrote that no person or agent is shown
//   together [{at, roles}]                  roles asked at the same time (a spawn's children)
//   endless  [{at, role}]                   a form another than the starter must answer, with no deadline: silence stops it
//   kept     [{cell, from, at}]             what a role answered and no other role is ever shown
// With --log (a run of play.ts): the exact sequence diagram of that run, as Mermaid.
import { readFileSync } from "node:fs";

const [file, flag, logFile] = process.argv.slice(2);
const m = JSON.parse(readFileSync(file, "utf8"));
const kindOf = Object.fromEntries(m.roles.map((r) => [r.id, r.kind]));
const START = m.roles.find((r) => r.starts)?.id ?? "caller";

if (flag === "--log") {
  const log = JSON.parse(readFileSync(logFile, "utf8"));
  const id = (s) => s.replace(/[^A-Za-z0-9]+/g, "_");
  const say = (s) =>
    s
      .replace(/\[form:[\s\S]*$/, "")
      .replace(/\s+/g, " ")
      .replace(/[;#]/g, ",")
      .slice(0, 110);
  const who = [
    ...new Set(
      log.flatMap((e) => [e.person ?? e.to, e.from]).filter((x) => x && x !== "assistant"),
    ),
  ];
  const out = [
    "sequenceDiagram",
    "  participant P as Process",
    ...who.map((w) => `  participant ${id(w)} as ${w}`),
  ];
  let day = "";
  for (const e of log) {
    const at = new Date(e.at).toISOString().slice(0, 16).replace("T", " ");
    const note = at === day ? "" : `  Note over P: ${at}`;
    const line =
      e.kind === "message"
        ? `  P->>${id(e.person ?? e.to)}: ${say(e.text)}`
        : e.kind === "reply" || e.kind === "late"
          ? `  ${id(e.from)}->>P: ${e.kind === "late" ? "(too late) " : ""}${say(e.text)}`
          : e.kind === "end"
            ? `  Note over P: ends ${say(e.text)}`
            : "";
    if (!line) continue;
    if (note) out.push(note);
    day = at;
    out.push(line);
  }
  console.log(out.join("\n"));
  process.exit(0);
}

const byName = Object.fromEntries(m.processes.map((p) => [p.name, p]));
const enter = (p, to) => {
  const ph = (p.phases ?? []).find((x) => x.id === to);
  return ph ? enter(p, ph.steps[0]) : to;
};
/** The cells, parameters and shared files an expression or a text names. */
function named(p, x) {
  const s = typeof x === "string" ? x : JSON.stringify(x ?? "");
  const got = new Set([...s.matchAll(/(?:vars|params|inputs)\.(\w+)/g)].map((q) => q[1]));
  for (const q of s.matchAll(/files\[\\?["']([^"'\\]+)/g)) got.add(q[1]);
  for (const q of s.matchAll(/shared\[\s*\\?["']([^"'\\]+)/g))
    got.add(`shared:${q[1].split("/")[0]}`);
  for (const q of s.matchAll(/\\?["']([^"'\\]+\/[^"'\\]*)\\?["'] in shared/g))
    got.add(`shared:${q[1].split("/")[0]}`);
  for (const c of p.cells ?? []) if (c.kind === "file" && s === c.name) got.add(c.name);
  return got;
}
// origins: process → step → cell → who made what stands in it; shared data and a child's parameters are the run's
const at = {};
const shared = {};
const params = {};
const add = (o, k, set) => {
  o[k] ??= new Set();
  const n = o[k].size;
  for (const x of set) o[k].add(x);
  return o[k].size > n;
};
params[m.processes[0].name] = Object.fromEntries(
  (m.processes[0].parameters ?? []).map((x) => [x.name, new Set([START])]),
);
const look = (p, here, names) => {
  const set = new Set();
  for (const n of names) {
    const from = n.startsWith("shared:") ? shared[n] : (here[n] ?? params[p.name]?.[n]);
    for (const x of from ?? []) set.add(x);
  }
  return set;
};
const setsOf = (s) => [
  s.set,
  s.deadline?.set,
  ...[...(s.answers ?? []), ...(s.outcomes ?? []), ...(s.branches ?? [])].map((a) => a.set),
];
let changed = true;
for (let round = 0; changed && round < 60; round++) {
  changed = false;
  for (const p of m.processes) {
    at[p.name] ??= {};
    for (const s of p.steps) {
      at[p.name][s.id] ??= {};
      const here = at[p.name][s.id];
      const out = Object.fromEntries(Object.entries(here).map(([k, v]) => [k, new Set(v)]));
      const made = {};
      const actor = s.kind === "form" || s.kind === "agent" ? s.role : undefined;
      for (const set of setsOf(s))
        for (const [cell, x] of Object.entries(set ?? {}))
          add(made, cell, actor ? [actor] : look(p, here, named(p, x)));
      if (s.kind === "agent") for (const w of s.writes ?? []) add(made, w, [s.role]);
      for (const f of s.files ?? []) {
        const from = look(p, here, named(p, f.content));
        if (f.shared) changed = add(shared, `shared:${f.path.split("/")[0]}`, from) || changed;
        else add(made, f.path, from);
      }
      for (const [k, v] of Object.entries(made)) out[k] = v;
      if (s.spawn) {
        const c = s.spawn.process;
        params[c] ??= {};
        const items = look(p, here, named(p, s.spawn.forEach));
        for (const [k, x] of Object.entries(s.spawn.parameters ?? {}))
          changed =
            add(params[c], k, /\bitem\b/.test(x) ? items : look(p, here, named(p, x))) || changed;
      }
      for (const to of Object.values(s.next ?? {})) {
        const t = enter(p, to);
        if (!p.steps.some((x) => x.id === t)) continue;
        at[p.name][t] ??= {};
        for (const [k, v] of Object.entries(out)) changed = add(at[p.name][t], k, v) || changed;
      }
    }
  }
}
const shows = (p, s) => {
  if (s.kind === "agent")
    return new Set([...(s.reads ?? []).map((r) => r.replace(/\?$/, "")), ...named(p, s.brief)]);
  const f = s.form ?? {};
  const got = named(p, [f.message, f.defaults, f.options, f.fields]);
  if (f.display) got.add(f.display);
  return got;
};
/** The roles whose act comes just before a step, over steps of code; a child's first step follows its parent's. */
function before(p, id, seen = new Set()) {
  const roles = new Set();
  const key = `${p.name}/${id}`;
  if (seen.has(key)) return roles;
  seen.add(key);
  const first = enter(p, p.start ?? p.steps[0].id) === id;
  if (first) {
    if (p === m.processes[0]) roles.add(START);
    for (const q of m.processes)
      for (const s of q.steps)
        if (s.spawn?.process === p.name) for (const r of before(q, s.id, seen)) roles.add(r);
  }
  for (const s of p.steps)
    if (Object.values(s.next ?? {}).some((t) => enter(p, t) === id)) {
      if (s.kind === "form" || s.kind === "agent") roles.add(s.role);
      else if (s.spawn) for (const r of actorsOf(byName[s.spawn.process])) roles.add(r);
      else for (const r of before(p, s.id, seen)) roles.add(r);
    }
  return roles;
}
function actorsOf(p, seen = new Set()) {
  if (seen.has(p.name)) return new Set();
  seen.add(p.name);
  const got = new Set();
  for (const s of p.steps) {
    if (s.role && (s.kind === "form" || s.kind === "agent")) got.add(s.role);
    if (s.spawn) for (const r of actorsOf(byName[s.spawn.process], seen)) got.add(r);
  }
  return got;
}
const tells = {};
const follows = {};
const shown = {};
for (const p of m.processes)
  for (const s of p.steps) {
    if (s.kind !== "form" && s.kind !== "agent") continue;
    const cells = shows(p, s);
    shown[p.name] ??= new Set();
    for (const c of cells) shown[p.name].add(c);
    const told = new Set();
    for (const c of cells)
      for (const from of look(p, at[p.name][s.id] ?? {}, [c]))
        if (from !== s.role) {
          told.add(from);
          const way = `${from} → ${s.role}`;
          tells[way] ??= {
            from,
            to: s.role,
            carries: new Set(),
            at: new Set(),
          };
          const t = tells[way];
          t.carries.add(c);
          t.at.add(`${p.name}/${s.id}`);
        }
    for (const from of before(p, s.id))
      if (from !== s.role && !told.has(from)) {
        const way = `${from} → ${s.role}`;
        follows[way] ??= { from, to: s.role, at: new Set() };
        follows[way].at.add(`${p.name}/${s.id}`);
      }
  }
const flat = (o) =>
  Object.values(o).map((x) =>
    Object.fromEntries(Object.entries(x).map(([k, v]) => [k, v instanceof Set ? [...v] : v])),
  );
const texts = m.processes.map((p) => JSON.stringify(p));
const unread = m.processes.flatMap((p) =>
  p.steps
    .filter((s) => s.kind === "write")
    .flatMap((s) => (s.files ?? []).map((f) => ({ f, s })))
    .filter(({ f }) =>
      f.shared
        ? !texts.some(
            (t) =>
              new RegExp(
                `shared\\[\\s*\\\\?["']${f.path.split("/")[0].replace(/\W/g, "\\$&")}`,
              ).test(t) ||
              (t.includes(`${f.path.split("/")[0]}/`) && /in shared/.test(t)),
          )
        : !shown[p.name]?.has(f.path),
    )
    .map(({ f, s }) => ({ file: f.path, at: `${p.name}/${s.id}` })),
);
const together = m.processes.flatMap((p) =>
  p.steps
    .filter((s) => s.spawn)
    .map((s) => ({
      at: `${p.name}/${s.id}`,
      forEach: s.spawn.forEach.slice(0, 80),
      roles: [...actorsOf(byName[s.spawn.process])],
    })),
);
const steps = m.processes.flatMap((p) => p.steps);
const endless = m.processes.flatMap((p) =>
  p.steps
    .filter((s) => s.kind === "form" && s.role !== START && !s.deadline)
    .map((s) => ({ at: `${p.name}/${s.id}`, role: s.role })),
);
// texts people answered; followed by name through the cells of the whole model, so a value handed on renamed counts as kept
const carried = new Set(Object.values(tells).flatMap((t) => [...t.carries]));
const kept = m.processes.flatMap((p) =>
  p.steps
    .filter((s) => s.kind === "form")
    .flatMap((s) =>
      [
        ...new Set(
          (s.answers ?? []).flatMap((a) =>
            Object.entries(a.set ?? {})
              .filter(([, x]) => /answer\./.test(x))
              .map(([c]) => c),
          ),
        ),
      ]
        .filter(
          (c) =>
            !carried.has(c) &&
            !m.processes.some((q) =>
              q.steps.some((x) => (x.files ?? []).some((f) => named(q, f.content).has(c))),
            ),
        )
        .map((cell) => ({ cell, from: s.role, at: `${p.name}/${s.id}` })),
    ),
);
console.log(
  JSON.stringify(
    {
      roles: m.roles.map((r) => ({
        id: r.id,
        kind: r.kind,
        acts: steps.filter((s) => s.role === r.id && ["form", "agent"].includes(s.kind)).length,
      })),
      processes: m.processes.map((p) => ({ name: p.name, roles: [...actorsOf(p)] })),
      tells: flat(tells),
      follows: flat(follows),
      together,
      unread,
      endless,
      kept,
      people: Object.keys(kindOf).filter((r) => kindOf[r] === "person").length,
    },
    null,
    1,
  ),
);
