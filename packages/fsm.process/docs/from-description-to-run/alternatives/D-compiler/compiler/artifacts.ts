// Model → prompts, stand-in rows (default rows from the output schemas, plus one row per agent visit of each
// generated path), the generated paths themselves, and the fixtures of outside systems.
import { askIdOf, toolsOf, allReads } from "./chart.ts";
import { type Edge, type Json, type Model, type Process, type Step, cellOf, edgesOf, entryStep, kebab, paramOf, stepOf } from "./model.ts";
import { type Hop, type Route, cellSample, childRoute, coveringRoutes, mustWritten, sample } from "./routes.ts";

// ---------------------------------------------------------------------------------------------
// Prompts

export function promptOf(m: Model, p: Process, s: Step): string {
  const must = mustWritten(p).get(s.id) ?? new Set();
  const lines: string[] = [s.brief!.trim(), ""];
  const reads = allReads(p, s).filter((r) => cellOf(p, r.name));
  const params = (s.reads ?? []).map((r) => r.replace(/\?$/, "")).filter((r) => paramOf(p, r) && !cellOf(p, r));
  if (reads.length || params.length) {
    lines.push("## What to read", "");
    for (const prm of params) lines.push(`- \`${prm}\` (a start parameter, through \`read_data\`): ${paramOf(p, prm)!.description}`);
    for (const r of reads) {
      const c = cellOf(p, r.name)!;
      const when = must.has(r.name) ? "" : " It may be absent: then go on without it.";
      lines.push(c.kind === "file" ? `- the file \`${c.name}\` (\`Read\` it): ${c.description}${when}` : `- the variable \`${c.name}\` (through \`read_data\`): ${c.description}${when}`);
    }
    lines.push("");
  }
  lines.push("## What to produce", "");
  for (const w of s.writes ?? []) {
    const c = cellOf(p, w)!;
    if (c.kind === "file") lines.push(`- Write the file \`${c.name}\`: ${c.description}${c.headings?.length ? ` It has the headings ${c.headings.map((h) => `\`## ${h}\``).join(", ")}.` : ""} Read it first when it exists (Write refuses to replace a file you have not read).`);
    else lines.push(`- Return the variable \`${c.name}\` through \`submit_outputs\`: ${c.description} ${shapeOf(c.schema)}`);
  }
  lines.push(`- Return the variable \`event\` through \`submit_outputs\`, one of:`);
  for (const o of s.outcomes ?? []) {
    const needs = (o.requires ?? []).map((r) => `\`${r}\``);
    lines.push(`  - \`${o.event}\`: ${o.description}${needs.length ? ` It needs ${needs.join(", ")}.` : ""}${o.check ? ` The run checks: \`${o.check}\`.` : ""}`);
  }
  lines.push("", "When the run sent your last answer back (\"How the previous visit ended\"), fix only what it names, keeping the rest.");
  if (s.ask) lines.push("", "You may ask a person a question with the `ask` tool when the work cannot go on without their answer.");
  const sys = m.roles.filter((r) => r.kind === "system" && r.fake?.tool && (s.tools ?? []).includes("Bash"));
  for (const r of sys) lines.push("", `${r.description} is reached with the \`${r.fake!.tool}\` command (Bash)${r.fake!.param ? `, on the resource the start parameter \`${r.fake!.param}\` names` : ""}. When it cannot be reached, write nothing and return no event.`);
  return `${lines.join("\n").trim()}\n`;
}

const shapeOf = (sc: Json): string => {
  if (!sc) return "";
  if (sc.enum) return `Exactly one of ${sc.enum.map((x: string) => `\`${x}\``).join(", ")}.`;
  if (sc.type === "array") return `A JSON list${sc.items?.type === "object" ? ` of objects with ${Object.keys(sc.items.properties ?? {}).map((k) => `\`${k}\``).join(", ")}` : sc.items?.type ? ` of ${sc.items.type}s` : ""}.`;
  if (sc.type === "object") return `A JSON object with ${Object.keys(sc.properties ?? {}).map((k) => `\`${k}\``).join(", ")}.`;
  if (sc.type === "integer") return "A whole number.";
  if (sc.type === "number") return "A number.";
  if (sc.type === "boolean") return "true or false.";
  return "Plain text.";
};

// ---------------------------------------------------------------------------------------------
// Stand-ins

type Row = { when?: Json; attempt?: number; outputs?: Json; files?: Json; fail?: string; summary?: string };

function outcomeRow(p: Process, s: Step, event: string, visit: number | string, example?: Json): Row {
  const o = (s.outcomes ?? []).find((x) => x.event === event) ?? s.outcomes![0];
  const outputs: Json = { event: o.event };
  const files: Json = {};
  const i = typeof visit === "number" ? visit : 1;
  for (const w of s.writes ?? []) {
    const c = cellOf(p, w)!;
    const ex = example?.[w] ?? o.example?.[w];
    if (c.kind === "file") files[w] = ex ?? (typeof visit === "number" ? cellSample(p, w, i) : String(cellSample(p, w, 1)).replace(/sample 1\./g, "sample {{visit}}."));
    else outputs[w] = ex ?? cellSample(p, w, i);
  }
  const row: Row = { outputs };
  if (Object.keys(files).length) row.files = files;
  return row;
}
function malformedRow(s: Step, event: string): Row {
  const o = (s.outcomes ?? []).find((x) => x.event === event) ?? s.outcomes![0];
  return { outputs: { event: (o.requires ?? []).length ? o.event : `${o.event}Unchecked` }, summary: "A malformed answer: the run sends it back." };
}
export function defaultRows(p: Process): Record<string, Row[]> {
  const out: Record<string, Row[]> = {};
  for (const s of p.steps) if (s.kind === "agent") out[s.id] = [{ ...outcomeRow(p, s, s.outcomes![0].event, "{{visit}}"), summary: `${s.id}: the first outcome, from the output schemas.` }];
  return out;
}

// ---------------------------------------------------------------------------------------------
// Generated paths

type Slot = { obj: Json; key: string; fn?: string };
const slotValue = (sl: Slot) => { const v = sl.obj[sl.key]; return sl.fn === "trim" && typeof v === "string" ? v.trim() : sl.fn === "string" ? String(v) : v; };
export type GenPath = { name: string; why: string; json: Json; rows: Record<string, Record<string, Row[]>> };

function baseAnswer(s: Step, visit: number): Json {
  const f = s.form!;
  if (f.kind === "approval") return { decision: "approve" };
  if (f.kind === "choice") return { choice: f.options![0].value };
  const v: Json = {};
  for (const x of f.fields ?? []) v[x.name] = x.example ?? sample({ type: x.type, enum: x.enum, format: x.format, minimum: x.minimum }, x.name, visit);
  return v;
}
function applyWhen(s: Step, value: Json, when: Json) {
  if (!when) return;
  if (typeof when === "object") { for (const [k, v] of Object.entries(when)) value[k] = Array.isArray(v) ? v[0] : v; return; }
  for (const m of String(when).matchAll(/answer\.(\w+)\s*==\s*("(?:[^"\\]|\\.)*"|true|false|-?\d+(?:\.\d+)?)/g)) value[m[1]] = JSON.parse(m[2]);
  for (const m of String(when).matchAll(/answer\.(\w+)\s+in\s+\[\s*("(?:[^"\\]|\\.)*")/g)) value[m[1]] = JSON.parse(m[2]);
  for (const m of String(when).matchAll(/answer\.(\w+)\s*(>=?|<=?)\s*(-?\d+(?:\.\d+)?)/g)) { const n = Number(m[3]); value[m[1]] = m[2] === ">" ? n + 1 : m[2] === "<" ? n - 1 : n; }
  if (s.form?.kind === "approval" && value.decision === "reject") value.comment ??= "Please change the part named here.";
}

/** The answer a generated path gives for one of a form's answers (fields from the schema, the answer's when applied). */
export function answerValue(s: Step, ev: string, visit: number): Json | undefined {
  const a = (s.answers ?? []).find((x) => x.event === ev && !x.declined);
  if (!a) return undefined;
  const value = baseAnswer(s, visit);
  applyWhen(s, value, a.when);
  for (const r of a.require ?? []) if (value[r] === undefined || value[r] === "") value[r] = `${r} ${visit}`;
  return value;
}

function formAnswers(p: Process, s: Step, e: Edge, visit: number, env: Json, slot: Record<string, Slot>, params: Json, opened = 1): { answer?: Json } {
  const id = askIdOf(s);
  if (e.how === "decline") return { answer: { request: id, decline: "Declined on a generated path." } };
  if (e.how === "deadline") { if (s.deadline?.at && paramOf(p, s.deadline.at)) params[s.deadline.at] = "$NOW+1500"; return {}; }
  const ev = e.how === "exhausted" ? e.loop!.event : e.event;
  const a = (s.answers ?? []).find((x) => x.event === ev && !x.declined)!;
  const value = baseAnswer(s, visit);
  // a pre-filled field keeps the value the person was shown
  let edited = opened > 1;
  for (const [f, expr] of Object.entries(s.form?.defaults ?? {})) {
    const mm = /^\s*vars\.(\w+)\s*$/.exec(expr);
    if (!(mm && env[mm[1]] !== undefined && f in value)) continue;
    value[f] = env[mm[1]];
    // the first time a pre-filled form is answered, the person changes one text; later rounds resubmit it unchanged
    if (!edited && typeof value[f] === "string") { value[f] = `${value[f]} (edited)`; edited = true; }
  }
  applyWhen(s, value, a.when);
  if (s.form?.kind === "approval" && value.decision === "reject") value.comment ??= "Please change the part named here.";
  for (const r of a.require ?? []) if (value[r] === undefined || value[r] === "") value[r] = `${r} ${visit}`;
  if (e.how === "exhausted") { for (const k of Object.keys(e.loop!.exhausted.set ?? {})) { env[k] = undefined; delete slot[k]; } return { answer: { request: id, value } }; }
  for (const [k, expr] of Object.entries(a.set ?? {})) {
    const mm = /^\s*(?:(trim|string|int)\(\s*)?answer\.(\w+)\s*\)?\s*$/.exec(expr);
    if (mm) { const v = value[mm[2]]; env[k] = mm[1] === "trim" && typeof v === "string" ? v.trim() : mm[1] === "string" ? String(v) : v; slot[k] = { obj: value, key: mm[2], fn: mm[1] }; }
    else { const lit = /^\s*("(?:[^"\\]|\\.)*"|true|false|-?\d+)\s*$/.exec(expr); env[k] = lit ? JSON.parse(lit[1]) : undefined; delete slot[k]; }
  }
  return { answer: { request: id, value } };
}

function witness(p: Process, ex: Json, env: Json, slot: Record<string, Slot>, params: Json, notes: string[]) {
  for (const [k, v] of Object.entries(ex ?? {})) {
    if (paramOf(p, k) && !cellOf(p, k)) { params[k] = v; continue; }
    const sl = slot[k];
    if (sl) { sl.obj[sl.key] = v; env[k] = v; }
    else notes.push(`no writer of ${k} before it is read`);
  }
}

export function generatePaths(m: Model, root: Process): { paths: GenPath[]; routes: Route[]; notes: string[] } {
  const routes = coveringRoutes(root);
  // steps on a cycle: a path pins their visits, so a path without the loop is told from one with it
  const succ = (id: string) => edgesOf(root, stepOf(root, id)!).filter((e) => e.to).map((e) => entryStep(root, e.to)!);
  const cyclic = new Set<string>();
  for (const st of root.steps) {
    const seen = new Set<string>(); const todo = succ(st.id);
    while (todo.length) { const x = todo.pop()!; if (x === st.id) { cyclic.add(st.id); break; } if (seen.has(x)) continue; seen.add(x); todo.push(...succ(x)); }
  }
  const notes: string[] = [];
  const paths: GenPath[] = [];
  for (const r of routes) {
    const env: Json = {};
    const slot: Record<string, Slot> = {};
    const params: Json = {};
    const answers: Json[] = [];
    const rows: Record<string, Record<string, Row[]>> = { [root.name]: {} };
    const opened: Record<string, number> = {};
    const lastAnswer: Record<string, { event: string; visit: number }> = {};
    const shown: { key: string; env: Json; slot?: Slot }[] = [];
    const forms: Json = {};
    const files: Json = {};
    const visits: Record<string, number> = {};
    for (const fake of m.roles.filter((x) => x.fake?.param && paramOf(root, x.fake.param))) params[fake.fake!.param!] = `$FIXTURES/${fake.fake!.at ?? ""}`.replace(/\/$/, "");
    for (const h of r.hops) {
      const s = stepOf(root, h.e.step)!;
      visits[s.id] = (visits[s.id] ?? 0) + 1;
      if (s.kind === "form") {
        const id = askIdOf(s);
        const n = (opened[id] = (opened[id] ?? 0) + 1);
        for (const mm of s.form!.message.matchAll(/\$\{\s*(?:string\(\s*)?vars\.(\w+)\s*\)?\s*\}/g)) {
          shown.push({ key: `${id}#${n}`, env: env[mm[1]], slot: slot[mm[1]] ? { ...slot[mm[1]] } : undefined });
        }
        const repeat = r.repeat && lastAnswer[id] && h.e.how !== "decline" && h.e.event === lastAnswer[id].event;
        const { answer } = formAnswers(root, s, h.e, repeat ? lastAnswer[id].visit : h.visit, env, slot, params, n);
        if (answer) { answers.push(answer); lastAnswer[id] ??= { event: h.e.event, visit: h.visit }; }
      } else if (s.kind === "agent") {
        const list = (rows[root.name][s.id] ??= []);
        let row: Row;
        if (h.e.how === "revise" || h.e.how === "checkFailed") row = malformedRow(s, s.outcomes![0].event);
        else if (h.e.how === "failed") row = { fail: "The stand-in could not work on this generated path." };
        else {
          const ev = h.e.how === "exhausted" ? h.e.loop!.event : h.e.event;
          row = outcomeRow(root, s, ev, h.visit);
          for (const w of s.writes ?? []) if (cellOf(root, w)?.kind === "var") { env[w] = row.outputs[w]; slot[w] = { obj: row.outputs, key: w }; }
          const o = (s.outcomes ?? []).find((x) => x.event === ev)!;
          for (const [k, expr] of Object.entries(h.e.how === "exhausted" ? {} : o.set ?? {})) { const mm = /^\s*outputs\.(\w+)\s*$/.exec(expr); if (mm && row.outputs[mm[1]] !== undefined) { env[k] = row.outputs[mm[1]]; slot[k] = { obj: row.outputs, key: mm[1] }; } else { env[k] = undefined; delete slot[k]; } }
          for (const w of s.writes ?? []) { const c = cellOf(root, w); if (c?.kind === "file" && c.headings?.length && (o.requires ?? []).includes(w)) files[w] = c.headings.map((x) => `\n## ${x}`); }
        }
        list.push({ when: { path: r.name }, attempt: h.visit, ...row });
      } else if (s.kind === "decision") {
        const b = (s.branches ?? []).find((x) => x.event === (h.e.how === "exhausted" ? h.e.loop!.event : h.e.event));
        witness(root, b?.example, env, slot, params, notes);
      } else if (s.kind === "spawn" && h.e.how === "join") {
        const sp = s.spawn!;
        const child = m.processes.find((x) => x.name === sp.process)!;
        const lv = /^\s*vars\.(\w+)\s*$/.exec(sp.forEach);
        const list = lv ? env[lv[1]] ?? cellSample(root, lv[1]) : undefined;
        const n = Array.isArray(list) ? list.length : 2;
        const hops = childRoute(child, sp.join.ends);
        if (!hops) { notes.push(`${r.name}: no route of ${child.name} reaches ${sp.join.ends.join(", ")} through forms and first outcomes`); continue; }
        for (let k = 0; k < n; k++) {
          const cenv: Json = {};
          const cslot: Record<string, Slot> = {};
          const cparams: Json = {};
          for (const ch of hops) {
            const cs = stepOf(child, ch.e.step)!;
            if (cs.kind === "form") { const { answer } = formAnswers(child, cs, ch.e, ch.visit, cenv, cslot, cparams); if (answer) answers.push(answer); }
            else if (cs.kind === "decision") { const b = (cs.branches ?? []).find((x) => x.event === ch.e.event); witness(child, b?.example, cenv, cslot, cparams, []); }
          }
        }
      }
      if (["write", "branch", "join", "missing", "exhausted"].includes(h.e.how) && s.kind !== "form" && s.kind !== "agent") for (const k of h.e.writes) { env[k] = undefined; delete slot[k]; }
      if (h.e.loop) { env[h.e.loop.id] = undefined; delete slot[h.e.loop.id]; }
    }
    // what each form showed, read once the decisions' examples have set the values they need
    for (const x of shown) {
      const raw = x.slot ? slotValue(x.slot) : x.env;
      const v = typeof raw === "number" ? String(raw) : raw;
      if (typeof v === "string" && v.length >= 3 && !v.includes("\n") && !(forms[x.key] ??= []).includes(v)) forms[x.key].push(v);
    }
    for (const k of Object.keys(forms)) if (!forms[k].length) delete forms[k];
    // the final value of each variable the path knows (answered, returned by a stand-in row)
    const finalVars: Json = {};
    for (const c of root.cells ?? []) {
      if (c.kind !== "var") continue;
      const raw = slot[c.name] ? slotValue(slot[c.name]) : env[c.name];
      if (raw === undefined || raw === null || (typeof raw === "object" && !Array.isArray(raw))) continue;
      if (Array.isArray(raw) && raw.some((x) => typeof x === "object")) continue;
      finalVars[c.name] = raw;
    }
    const route = r.hops.filter((h) => h.e.how !== "revise").map((h) => `${h.e.step}:${h.e.event}`);
    const json: Json = { process: root.name, expect: r.end };
    if (Object.keys(params).length) json.params = params;
    json.route = route;
    const looping = Object.fromEntries(Object.entries(visits).filter(([k, v]) => v > 1 || cyclic.has(k)));
    if (Object.keys(looping).length) json.visits = looping;
    if (Object.keys(forms).length) json.forms = forms;
    if (Object.keys(files).length) json.files = files;
    if (Object.keys(finalVars).length) json.vars = finalVars;
    json.answers = answers;
    paths.push({ name: r.name, why: r.why, json, rows });
  }
  return { paths, routes, notes };
}

// ---------------------------------------------------------------------------------------------
// Fixtures

export function fixtures(m: Model): Record<string, string> {
  const out: Record<string, string> = {};
  const gits: string[] = [];
  for (const r of m.roles) {
    const f = r.fake;
    if (!f) continue;
    for (const [path, text] of Object.entries(f.files ?? {})) out[path] = text;
    if (f.git) gits.push(f.git);
    if (f.tool) {
      out[`bin/${f.tool}`] = `#!/bin/sh\nexec node "$(dirname "$0")/../.server/${f.tool}.mjs" "$@"\n`;
      out[`.server/${f.tool}.json`] = `${JSON.stringify({ tool: f.tool, responses: f.responses ?? [] }, null, 2)}\n`;
      out[`.server/${f.tool}.mjs`] = FAKE;
    }
  }
  if (gits.length) out["setup.sh"] = `#!/bin/sh\n# Makes each fake repository a git repository with one commit at a fixed date (ids are fixed).\nset -e\n${gits.map((g) => `(cd "${g}" && git init -q -b main && git add -A && GIT_AUTHOR_DATE=2026-01-01T00:00:00Z GIT_COMMITTER_DATE=2026-01-01T00:00:00Z git -c user.name=fixture -c user.email=fixture@example.org commit -q -m "Initial state")`).join("\n")}\n`;
  return out;
}

const FAKE = `// A fake of an outside system's CLI: answers each call from <tool>.json (the first response whose
// "match", a regular expression, matches the arguments joined by spaces) and logs it to log.jsonl.
import { appendFileSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const tool = basename(fileURLToPath(import.meta.url), ".mjs");
const args = process.argv.slice(2);
const line = args.join(" ");
const { responses } = JSON.parse(readFileSync(join(here, tool + ".json"), "utf8"));
const hit = responses.find((r) => new RegExp(r.match).test(line));
appendFileSync(join(here, "log.jsonl"), JSON.stringify({ tool, args, matched: hit ? hit.match : null }) + "\\n");
if (!hit) { process.stderr.write(tool + ": unknown command: " + line + "\\n"); process.exit(1); }
if (hit.stdout) process.stdout.write(hit.stdout.endsWith("\\n") ? hit.stdout : hit.stdout + "\\n");
process.exit(hit.exit ?? 0);
`;

export { kebab };
export type { Row, Hop };
