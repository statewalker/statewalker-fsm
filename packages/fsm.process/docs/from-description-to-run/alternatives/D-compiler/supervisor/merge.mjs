#!/usr/bin/env node
// merge.mjs: the supervisor's top model + the sub-processes' parts -> one D model, with the contract checks.
//   node merge.mjs --top top.json --contracts contracts.json --parts <dir> --out model.json [--only <Process>]
// <dir>/<Process>/part.json is a part ({ process, departures?, assumptions? }). A contract with no part (or every
// contract but --only's, when given) is filled with a stub: the contract's parameters and ends, one write step that
// writes its exports, one decision reaching each end. The stub lets a part be checked alone, with compile.ts --check.
// Prints one `CONTRACT <process>: ...` line per contract fault (a part that differs from its contract): these are
// integration faults found in code, before the compiler runs. Exit 0 when there is none, 2 when there are.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const top = JSON.parse(readFileSync(arg("--top"), "utf8"));
const { contracts } = JSON.parse(readFileSync(arg("--contracts"), "utf8"));
const partsDir = arg("--parts"), only = arg("--only"), out = arg("--out");
const faults = [];
const names = (xs, k) => (xs ?? []).map((x) => x[k]).sort();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function stub(c) {
  const ends = c.ends ?? [];
  return {
    name: c.process, description: c.description, outcome: c.outcome, src: c.src ?? "(supervisor) contract",
    parameters: c.parameters ?? [], cells: [],
    steps: [
      { id: "StubExports", kind: "write", src: "(engine) stub of the contract", description: "Write the contract's exports.", outcome: "The exports exist.",
        files: (c.exports ?? []).map((e) => ({ path: e.path, content: (e.headings ?? []).map((h) => `## ${h}\n\nstub\n`).join("\n") || "stub\n", shared: true })),
        event: "stubWritten", eventDescription: "The handler wrote the stub exports.", next: { stubWritten: "StubEnd" } },
      { id: "StubEnd", kind: "decision", src: "(engine) stub of the contract", description: "Reach one of the contract's ends.", outcome: "The process is at an end.",
        branches: ends.map((e, i) => ({ event: `stub${e.event[0].toUpperCase()}${e.event.slice(1)}`, description: `The stub reached ${e.event}.`, when: i === ends.length - 1 ? "true" : "false" })),
        next: Object.fromEntries(ends.map((e) => [`stub${e.event[0].toUpperCase()}${e.event.slice(1)}`, e.event])) },
    ],
    ends,
  };
}
function conform(c, p) {
  const at = `CONTRACT ${c.process}`;
  if (p.name !== c.process) faults.push(`${at}: the part is named ${p.name}`);
  if (!same(names(p.parameters, "name"), names(c.parameters, "name"))) faults.push(`${at}: parameters [${names(p.parameters, "name")}] differ from the contract's [${names(c.parameters, "name")}]`);
  if (!same(names(p.ends, "event"), names(c.ends, "event"))) faults.push(`${at}: ends [${names(p.ends, "event")}] differ from the contract's [${names(c.ends, "event")}]`);
  for (const e of p.ends ?? []) { const ce = (c.ends ?? []).find((x) => x.event === e.event); if (ce && !!ce.success !== !!e.success) faults.push(`${at}: end ${e.event} success ${!!e.success}, contract ${!!ce.success}`); }
  const shared = (p.steps ?? []).flatMap((s) => (s.files ?? []).filter((f) => f.shared).map((f) => f.path));
  for (const e of c.exports ?? []) if (!shared.includes(e.path)) faults.push(`${at}: no shared write of the export ${e.path} (shared writes: ${shared.join(", ") || "none"})`);
  for (const f of shared) if (!(c.exports ?? []).some((e) => e.path === f)) faults.push(`${at}: writes ${f} to the shared data, which the contract does not export`);
  const roles = new Set((top.roles ?? []).map((r) => r.id));
  for (const s of p.steps ?? []) if (s.role && !roles.has(s.role)) faults.push(`${at}: step ${s.id} uses role ${s.role}, which the supervisor did not declare`);
  // a part may spawn a process that has its own contract (s7: Lane and Release spawn Gate), never one of its own
  for (const s of p.steps ?? []) if (s.kind === "spawn" && !contracts.some((x) => x.process === s.spawn?.process)) faults.push(`${at}: step ${s.id} spawns ${s.spawn?.process}, which has no contract: a part may not add a process`);
}
const model = structuredClone(top);
model.processes = [...model.processes.filter((p) => !contracts.some((c) => c.process === p.name))];
for (const c of contracts) {
  const f = partsDir && join(partsDir, c.process, "part.json");
  const use = !(only && only !== c.process) && f && existsSync(f);
  if (!use) { if (!only) faults.push(`CONTRACT ${c.process}: no part was written; a stub stands in`); model.processes.push(stub(c)); continue; }
  const part = JSON.parse(readFileSync(f, "utf8"));
  conform(c, part.process);
  model.processes.push(part.process);
  for (const k of ["departures", "assumptions", "outOfScope"]) if (part[k]?.length) model[k] = [...(model[k] ?? []), ...part[k].map((x) => typeof x === "string" ? `[${c.process}] ${x}` : { ...x, what: `[${c.process}] ${x.what}` })];
}
writeFileSync(out, JSON.stringify(model, null, 1) + "\n");
for (const l of faults) console.log(l);
process.exit(faults.length ? 2 : 0);
