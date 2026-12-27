// Model → prompts, stand-in rows (default rows from the output schemas, plus one row per agent visit of each
// generated path), the generated paths themselves, and the fixtures of outside systems.
import { allReads, askIdOf, toolsOf, withdrawIdOf } from "./chart.ts";
import {
  cellOf,
  countAt,
  type Edge,
  edgesOf,
  entryStep,
  type Json,
  kebab,
  listAt,
  type Model,
  type Process,
  paramOf,
  type Step,
  stepOf,
} from "./model.ts";
import {
  cellSample,
  childCovering,
  childRoute,
  coveringRoutes,
  type Hop,
  mustWritten,
  type Route,
  sample,
  searchRoute,
} from "./routes.ts";

// ---------------------------------------------------------------------------------------------
// Prompts

export function promptOf(m: Model, p: Process, s: Step): string {
  const must = mustWritten(p).get(s.id) ?? new Set();
  const lines: string[] = [s.brief!.trim(), ""];
  const reads = allReads(p, s).filter((r) => cellOf(p, r.name));
  const params = (s.reads ?? [])
    .map((r) => r.replace(/\?$/, ""))
    .filter((r) => paramOf(p, r) && !cellOf(p, r));
  if (reads.length || params.length) {
    lines.push("## What to read", "");
    for (const prm of params)
      lines.push(
        `- \`${prm}\` (a start parameter, through \`read_data\`): ${paramOf(p, prm)!.description}`,
      );
    for (const r of reads) {
      const c = cellOf(p, r.name)!;
      const when = must.has(r.name) ? "" : " It may be absent: then go on without it.";
      lines.push(
        c.kind === "file"
          ? `- the file \`${c.name}\` (\`Read\` it): ${c.description}${when}`
          : `- the variable \`${c.name}\` (through \`read_data\`): ${c.description}${when}`,
      );
    }
    lines.push("");
  }
  lines.push("## What to produce", "");
  for (const w of s.writes ?? []) {
    const c = cellOf(p, w)!;
    if (c.kind === "file")
      lines.push(
        `- Write the file \`${c.name}\`: ${c.description}${c.headings?.length ? ` It has the headings ${c.headings.map((h) => `\`## ${h}\``).join(", ")}.` : ""} Read it first when it exists (Write refuses to replace a file you have not read).`,
      );
    else
      lines.push(
        `- Return the variable \`${c.name}\` through \`submit_outputs\`: ${c.description} ${shapeOf(c.schema)}`,
      );
  }
  lines.push(`- Return the variable \`event\` through \`submit_outputs\`, one of:`);
  for (const o of s.outcomes ?? []) {
    const needs = (o.requires ?? []).map((r) => `\`${r}\``);
    lines.push(
      `  - \`${o.event}\`: ${o.description}${needs.length ? ` It needs ${needs.join(", ")}.` : ""}${o.check ? ` The run checks: \`${o.check}\`.` : ""}`,
    );
  }
  lines.push(
    "",
    'When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.',
  );
  if (s.ask)
    lines.push(
      "",
      "You may ask a person a question with the `ask` tool when the work cannot go on without their answer.",
    );
  const sys = m.roles.filter(
    (r) => r.kind === "system" && r.fake?.tool && (s.uses ?? []).includes(r.id),
  );
  for (const r of sys)
    lines.push(
      "",
      `${r.description} is reached with the \`${r.fake!.tool}\` command (Bash)${r.fake!.param ? `, on the resource the start parameter \`${r.fake!.param}\` names` : ""}.`,
    );
  return `${lines.join("\n").trim()}\n`;
}

const shapeOf = (sc: Json): string => {
  if (!sc) return "";
  if (sc.enum) return `Exactly one of ${sc.enum.map((x: string) => `\`${x}\``).join(", ")}.`;
  if (sc.type === "array")
    return `A JSON list${
      sc.items?.type === "object"
        ? ` of objects with ${Object.keys(sc.items.properties ?? {})
            .map((k) => `\`${k}\``)
            .join(", ")}`
        : sc.items?.type
          ? ` of ${sc.items.type}s`
          : ""
    }.`;
  if (sc.type === "object")
    return `A JSON object with ${Object.keys(sc.properties ?? {})
      .map((k) => `\`${k}\``)
      .join(", ")}.`;
  if (sc.type === "integer") return "A whole number.";
  if (sc.type === "number") return "A number.";
  if (sc.type === "boolean") return "true or false.";
  return "Plain text.";
};

// ---------------------------------------------------------------------------------------------
// Stand-ins

type Row = {
  when?: Json;
  attempt?: number;
  outputs?: Json;
  files?: Json;
  fail?: string;
  summary?: string;
};

function outcomeRow(
  p: Process,
  s: Step,
  event: string,
  visit: number | string,
  example?: Json,
): Row {
  const o = (s.outcomes ?? []).find((x) => x.event === event) ?? s.outcomes![0];
  const outputs: Json = { event: o.event };
  const files: Json = {};
  const i = typeof visit === "number" ? visit : 1;
  const own = new Set([
    ...(o.requires ?? []),
    ...Object.keys(o.example ?? {}),
    ...Object.keys(example ?? {}),
  ]);
  for (const w of s.writes ?? []) {
    if (!own.has(w)) continue;
    const c = cellOf(p, w)!;
    const ex = example?.[w] ?? o.example?.[w];
    if (c.kind === "file")
      files[w] =
        ex ??
        (typeof visit === "number"
          ? cellSample(p, w, i)
          : String(cellSample(p, w, 1)).replace(/sample 1\./g, "sample {{visit}}."));
    else outputs[w] = ex ?? cellSample(p, w, i);
  }
  const row: Row = { outputs };
  if (Object.keys(files).length) row.files = files;
  return row;
}
function malformedRow(s: Step, event: string): Row {
  const o = (s.outcomes ?? []).find((x) => x.event === event) ?? s.outcomes![0];
  return {
    outputs: { event: (o.requires ?? []).length ? o.event : `${o.event}Unchecked` },
    summary: "A malformed answer: the run sends it back.",
  };
}
export function defaultRows(p: Process): Record<string, Row[]> {
  const out: Record<string, Row[]> = {};
  for (const s of p.steps)
    if (s.kind === "agent")
      out[s.id] = [
        {
          ...outcomeRow(p, s, s.outcomes![0].event, "{{visit}}"),
          summary: `${s.id}: the first outcome, from the output schemas.`,
        },
      ];
  return out;
}

// ---------------------------------------------------------------------------------------------
// Generated paths

type Slot = { obj: Json; key: string; fn?: string; files?: Json; also?: Json[] };
const slotValue = (sl: Slot) => {
  const v = sl.obj[sl.key];
  return sl.fn === "trim" && typeof v === "string" ? v.trim() : sl.fn === "string" ? String(v) : v;
};
export type PlanStep = {
  step: string;
  event: string;
  how: string;
  visit: number;
  answer?: Json;
  row?: Row;
  childEnd?: string;
  childVisits?: Record<string, number>;
  childAt?: number;
  childRouteSteps?: string[];
  simVars?: Json;
  simFiles?: Json;
  childEnds?: string[];
};
export type GenPath = {
  name: string;
  why: string;
  json: Json;
  rows: Record<string, Record<string, Row[]>>;
  plan: PlanStep[];
  speculative?: boolean;
};

function baseAnswer(s: Step, visit: number): Json {
  const f = s.form!;
  if (f.kind === "approval") return { decision: "approve" };
  if (f.kind === "choice") return { choice: f.options![0].value };
  const v: Json = {};
  for (const x of f.fields ?? [])
    v[x.name] =
      x.example ??
      sample({ type: x.type, enum: x.enum, format: x.format, minimum: x.minimum }, x.name, visit);
  return v;
}
function applyWhen(s: Step, value: Json, when: Json) {
  if (!when) return;
  if (typeof when === "object") {
    for (const [k, v] of Object.entries(when)) value[k] = Array.isArray(v) ? v[0] : v;
    return;
  }
  for (const m of String(when).matchAll(
    /answer\.(\w+)\s*==\s*("(?:[^"\\]|\\.)*"|true|false|-?\d+(?:\.\d+)?)/g,
  ))
    value[m[1]] = JSON.parse(m[2]);
  for (const m of String(when).matchAll(/answer\.(\w+)\s+in\s+\[\s*("(?:[^"\\]|\\.)*")/g))
    value[m[1]] = JSON.parse(m[2]);
  for (const m of String(when).matchAll(/answer\.(\w+)\s*(>=?|<=?)\s*(-?\d+(?:\.\d+)?)/g)) {
    const n = Number(m[3]);
    value[m[1]] = m[2] === ">" ? n + 1 : m[2] === "<" ? n - 1 : n;
  }
  if (s.form?.kind === "approval" && value.decision === "reject")
    value.comment ??= "Please change the part named here.";
}

/** The answer a generated path gives for one of a form's answers (fields from the schema, the answer's when applied). */
export function answerValue(s: Step, ev: string, visit: number): Json | undefined {
  const a = (s.answers ?? []).find((x) => x.event === ev && !x.declined);
  if (!a) return undefined;
  const value = baseAnswer(s, visit);
  applyWhen(s, value, a.when);
  for (const r of a.require ?? [])
    if (value[r] === undefined || value[r] === "") value[r] = `${r} ${visit}`;
  return value;
}

/**
 * Answers that must name something the run made (a heading of the outline, an item of a list an agent returned):
 * a field compared, in any expression of the process, with a property of a list cell's items gets the first item's
 * value from the simulated data (a list field gets a list of it).
 */
function runtimeIds(p: Process, s: Step, value: Json, env: Json) {
  const exprs = JSON.stringify([
    s.answers,
    (p.steps ?? []).map((x) => [x.branches, x.answers, x.spawn, x.files]),
  ]);
  for (const f of s.form?.fields ?? []) {
    if (f.enum || (f.type !== "string" && f.type !== "array")) continue;
    // the cells set from this field
    const cells = new Set<string>([f.name]);
    for (const a of s.answers ?? [])
      for (const [k, x] of Object.entries(a.set ?? {}))
        if (new RegExp(`answer\\.${f.name}\\b`).test(x)) cells.add(k);
    let hit: { list: string; prop: string } | undefined;
    for (const m of exprs.matchAll(
      /vars\.(\w+)\.(?:exists|all|filter|map|exists_one)\((\w+),([^()]*(?:\([^()]*\))?[^()]*)\)/g,
    )) {
      const [, list, v, body] = m;
      if (!Array.isArray(env[list]) || typeof env[list][0] !== "object") continue;
      const prop = new RegExp(`\\b${v}\\.(\\w+)`).exec(body)?.[1];
      const refs = [...cells].some(
        (c) =>
          new RegExp(`(answer|vars)\\.${c}\\b|\\b${c}\\b`).test(body) ||
          exprs.includes(`vars.${c}.exists(`) ||
          exprs.includes(`vars.${c}.all(`),
      );
      if (prop && refs && env[list][0][prop] !== undefined) {
        hit = { list, prop };
        break;
      }
    }
    if (!hit) continue;
    const v = env[hit.list][env[hit.list].length > 1 ? 1 : 0][hit.prop];
    value[f.name] = f.type === "array" ? [v] : String(v);
  }
}

/** A route's patch for one step (`{"vars.x": v, "answer.f": v}`), as plain values per prefix. */
export function patchOf(p: Process, w: Json | undefined, prefix: string): Json {
  const out: Json = {};
  for (const [k, v0] of Object.entries(w ?? {})) {
    const [pre, name] = [k.slice(0, k.indexOf(".")), k.slice(k.indexOf(".") + 1)];
    if (pre !== prefix) continue;
    let v: Json = v0;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      if ((v as Json).$absent) continue;
      const schema = cellOf(p, name)?.schema ?? paramOf(p, name)?.schema;
      if ((v as Json).$present) v = cellSample(p, name);
      else if ((v as Json).$size !== undefined) {
        const n = (v as Json).$size as number;
        if (schema?.type === "string") v = n ? "x".repeat(n) : "";
        else {
          const items = schema?.items;
          v = Array.from({ length: n }, (_, k) => sample(items, name.replace(/s$/, ""), k + 1));
        }
      }
    }
    // an enum takes another of its values, never an invented one
    const en =
      prefix === "answer" ? undefined : (cellOf(p, name)?.schema ?? paramOf(p, name)?.schema)?.enum;
    out[name] = otherOf(en, v);
  }
  return out;
}
const otherOf = (en: Json[] | undefined, v: Json) =>
  en && typeof v === "string" && !en.includes(v)
    ? (en.find((x) => x !== v.replace(/-other$/, "")) ?? en[0])
    : v;

function formAnswers(
  p: Process,
  s: Step,
  e: Edge,
  visit: number,
  env: Json,
  slot: Record<string, Slot>,
  params: Json,
  opened = 1,
  patch?: Json,
): { answer?: Json } {
  const id = askIdOf(s);
  if (e.how === "decline")
    return { answer: { request: id, decline: "Declined on a generated path." } };
  if (e.how === "deadline") {
    if (s.deadline?.at && paramOf(p, s.deadline.at)) params[s.deadline.at] = "$NOW+1500";
    return {};
  }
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
    if (!edited && typeof value[f] === "string") {
      value[f] = `${value[f]} (edited)`;
      edited = true;
    }
  }
  applyWhen(s, value, a.when);
  if (s.form?.kind === "approval" && value.decision === "reject")
    value.comment ??= "Please change the part named here.";
  for (const r of a.require ?? [])
    if (value[r] === undefined || value[r] === "") value[r] = `${r} ${visit}`;
  runtimeIds(p, s, value, env);
  if (patch)
    for (const [k, v] of Object.entries(patch))
      value[k] = otherOf(s.form?.fields?.find((x) => x.name === k)?.enum, v);
  if (e.how === "exhausted") {
    for (const k of Object.keys(e.loop!.exhausted.set ?? {})) {
      env[k] = undefined;
      delete slot[k];
    }
    return { answer: { request: id, value } };
  }
  for (const [k, expr] of Object.entries(a.set ?? {})) {
    const mm =
      /^\s*(?:(trim|string|int)\(\s*)?answer\.(\w+)\s*\)?\s*$/.exec(expr) ??
      (() => {
        const h =
          /^\s*has\(\s*answer\.(\w+)\s*\)\s*\?\s*(?:(trim)\(\s*)?answer\.(\w+)\s*\)?\s*:\s*""\s*$/.exec(
            expr,
          );
        return h && h[1] === h[3] ? ([h[0], h[2], h[1]] as unknown as RegExpExecArray) : null;
      })();
    if (mm) {
      const v = value[mm[2]];
      env[k] =
        mm[1] === "trim" && typeof v === "string" ? v.trim() : mm[1] === "string" ? String(v) : v;
      slot[k] = { obj: value, key: mm[2], fn: mm[1] };
    } else {
      const lit = /^\s*("(?:[^"\\]|\\.)*"|true|false|-?\d+)\s*$/.exec(expr);
      env[k] = lit ? JSON.parse(lit[1]) : undefined;
      delete slot[k];
    }
  }
  return { answer: { request: id, value } };
}

function witness(
  p: Process,
  ex: Json,
  env: Json,
  slot: Record<string, Slot>,
  params: Json,
  notes: string[],
  soft = false,
  pinned?: Set<string>,
) {
  for (const [k, v] of Object.entries(ex ?? {})) {
    // a last branch's example gives way to a value an earlier decision's example set
    if (soft && pinned?.has(k)) continue;
    if (!soft) pinned?.add(k);
    if (paramOf(p, k) && !cellOf(p, k)) {
      params[k] = v;
      continue;
    }
    const sl = slot[k];
    if (sl) {
      const old = sl.obj[sl.key];
      sl.obj[sl.key] = v;
      env[k] = v;
      // a stand-in's file that quotes the old value quotes the new one (a severity named in diagnosis.md)
      if (sl.files && typeof old !== "object" && old !== undefined)
        for (const f of Object.keys(sl.files))
          if (typeof sl.files[f] === "string")
            sl.files[f] = sl.files[f].split(String(old)).join(String(v));
      // earlier rounds of a repeated loop answered the same, so they stay the same as this one
      for (const o of sl.also ?? []) if (sl.key in o) o[sl.key] = v;
    } else notes.push(`no writer of ${k} before it is read`);
  }
}

/** How a decision of a process goes on the given variables (the engine's own table), when its rules can tell. */
export type Decide = (process: string, step: string, vars: Json) => string | undefined;

/** The answers a spawn's children (and theirs) need on their own routes: each item along the route its parameters select. */
function descendAnswers(
  m: Model,
  parent: Process,
  s: Step,
  vars: Json,
  decide: Decide | undefined,
  depth: number,
): Json[] {
  const sp = s.spawn!;
  const child = m.processes.find((x) => x.name === sp.process);
  if (!child || depth > 3) return [];
  const lv = /^\s*vars\.(\w+)\s*$/.exec(sp.forEach);
  let list: Json = lv ? (vars[lv[1]] ?? cellSample(parent, lv[1])) : undefined;
  if (!lv && /^\s*\[/.test(sp.forEach)) {
    try {
      list = JSON.parse(sp.forEach);
    } catch {
      list = undefined;
    }
  }
  const n = Array.isArray(list) ? list.length : 2;
  const out: Json[] = [];
  for (let k = 0; k < n; k++) {
    const item = Array.isArray(list) ? list[k] : undefined;
    const ip: Json = {};
    for (const prm of child.parameters ?? [])
      if (prm.default !== undefined) ip[prm.name] = prm.default;
    for (const [name, expr] of Object.entries(sp.parameters ?? {})) {
      const e = expr.trim();
      const mm = /^item(?:\.(\w+))?$/.exec(e);
      if (mm) ip[name] = mm[1] ? item?.[mm[1]] : item;
      else if (/^(vars|params)\.(\w+)$/.test(e)) ip[name] = vars[e.replace(/^(vars|params)\./, "")];
    }
    for (const cs of child.steps)
      for (const set of [
        cs.set,
        ...(cs.answers ?? []).map((a) => a.set),
        ...(cs.branches ?? []).map((b) => b.set),
      ])
        for (const [cell, x] of Object.entries(set ?? {})) {
          const pm = /^\s*params\.(\w+)\s*$/.exec(x);
          if (pm && ip[pm[1]] !== undefined) ip[cell] = ip[pm[1]];
        }
    const hops = childRoute(
      child,
      sp.join.ends,
      decide ? (st) => decide(child.name, st, ip) : undefined,
    );
    if (!hops) continue;
    const env: Json = { ...ip };
    const slot: Record<string, Slot> = {};
    for (const ch of hops) {
      const cs = stepOf(child, ch.e.step)!;
      if (cs.kind === "form") {
        const { answer } = formAnswers(child, cs, ch.e, ch.visit, env, slot, {});
        if (answer) out.push(answer);
      } else if (cs.kind === "decision") {
        const b = (cs.branches ?? []).find((x) => x.event === ch.e.event);
        witness(child, b?.example, env, slot, {}, []);
      } else if (cs.kind === "spawn" && ch.e.how === "join")
        out.push(...descendAnswers(m, child, cs, env, decide, depth + 1));
    }
  }
  return out;
}

export function generatePaths(
  m: Model,
  root: Process,
  decide?: Decide,
): { paths: GenPath[]; routes: Route[]; notes: string[] } {
  const routes = coveringRoutes(root);
  // steps on a cycle: a path pins their visits, so a path without the loop is told from one with it
  const cyclicOf = (p: Process) => {
    const succ = (id: string) =>
      edgesOf(p, stepOf(p, id)!)
        .filter((e) => e.to)
        .map((e) => entryStep(p, e.to)!);
    const out = new Set<string>();
    for (const st of p.steps) {
      const seen = new Set<string>();
      const todo = succ(st.id);
      while (todo.length) {
        const x = todo.pop()!;
        if (x === st.id) {
          out.add(st.id);
          break;
        }
        if (seen.has(x)) continue;
        seen.add(x);
        todo.push(...succ(x));
      }
    }
    return out;
  };
  const cyclic = cyclicOf(root);
  const notes: string[] = [];
  const paths: GenPath[] = [];
  // a child's loops and branches: the first success route again, every child of a spawn taking that child route
  for (const s of root.steps) {
    if (s.kind !== "spawn") continue;
    const happy =
      routes.find(
        (r) =>
          root.ends.some((e) => e.event === r.end && e.success !== false) &&
          r.hops.some((h) => h.e.step === s.id && h.e.how === "join"),
      ) ?? routes.find((r) => r.hops.some((h) => h.e.step === s.id && h.e.how === "join"));
    if (!happy) {
      notes.push(`no route through ${s.id}'s join: ${s.spawn!.process}'s own routes go untested`);
      continue;
    }
    const child = m.processes.find((x) => x.name === s.spawn!.process)!;
    for (const cr of childCovering(child, s.spawn!.join.ends)) {
      let name = `${kebab(child.name)}-${kebab(cr.hops.find((x) => x.e.how === "exhausted")?.e.loop?.id ?? cr.hops[cr.hops.length - 1].e.event)}`;
      for (let i = 2; routes.some((x) => x.name === name); i++)
        name = `${name.replace(/-\d+$/, "")}-${i}`;
      routes.push({
        name,
        why: `${cr.why}, on the route of \`${happy.name}\``,
        hops: happy.hops,
        end: happy.end,
        child: { [child.name]: cr.hops },
      });
    }
  }
  for (const r of routes) {
    const env: Json = {};
    const slot: Record<string, Slot> = {};
    const params: Json = {};
    const answers: Json[] = [];
    const rows: Record<string, Record<string, Row[]>> = { [root.name]: {} };
    const opened: Record<string, number> = {};
    const lastAnswer: Record<string, { event: string; visit: number }> = {};
    const shown: { key: string; env: Json; slot?: Slot }[] = [];
    const earlier: Record<string, Json[]> = {};
    const childCount: Record<string, number> = {};
    const pinned = new Set<string>();
    const forms: Json = {};
    const files: Json = {};
    const visits: Record<string, number> = {};
    for (const prm of root.parameters ?? [])
      if (prm.example !== undefined) params[prm.name] = prm.example;
    for (const fake of m.roles.filter((x) => x.fake?.param && paramOf(root, x.fake.param)))
      params[fake.fake!.param!] = `$FIXTURES/${fake.fake!.at ?? ""}`.replace(/\/$/, "");
    const plan: PlanStep[] = [];
    let broken = false;
    for (const h of r.hops) {
      const s = stepOf(root, h.e.step)!;
      visits[s.id] = (visits[s.id] ?? 0) + 1;
      const ps: PlanStep = { step: s.id, event: h.e.event, how: h.e.how, visit: h.visit };
      plan.push(ps);
      if (h.e.how === "withdraw") {
        if (s.kind === "form") countAt(opened, askIdOf(s));
        ps.answer = { request: withdrawIdOf(s), value: {} };
        answers.push(ps.answer);
      } else if (s.kind === "form") {
        const id = askIdOf(s);
        const n = countAt(opened, id);
        for (const mm of s.form!.message.matchAll(
          /\$\{\s*(?:string\(\s*)?vars\.(\w+)\s*\)?\s*\}/g,
        )) {
          shown.push({
            key: `${id}#${n}`,
            env: env[mm[1]],
            slot: slot[mm[1]] ? { ...slot[mm[1]] } : undefined,
          });
        }
        const repeat =
          r.repeat && lastAnswer[id] && h.e.how !== "decline" && h.e.event === lastAnswer[id].event;
        const pf = r.patch?.[s.id];
        if (pf)
          witness(
            root,
            { ...patchOf(root, pf, "vars"), ...patchOf(root, pf, "params") },
            env,
            slot,
            params,
            notes,
            false,
            pinned,
          );
        const { answer } = formAnswers(
          root,
          s,
          h.e,
          repeat ? lastAnswer[id].visit : h.visit,
          env,
          slot,
          params,
          n,
          pf ? patchOf(root, pf, "answer") : undefined,
        );
        if (answer) {
          ps.answer = answer;
          answers.push(answer);
          lastAnswer[id] ??= { event: h.e.event, visit: h.visit };
          if (r.repeat && answer.value) {
            const prev = listAt(earlier, id);
            for (const k of Object.keys(slot))
              if (slot[k].obj === answer.value) slot[k].also = [...prev];
            prev.push(answer.value);
          }
        }
      } else if (s.kind === "agent") {
        const list = listAt(rows[root.name], s.id);
        let row: Row;
        if (h.e.how === "revise" || h.e.how === "checkFailed")
          row = malformedRow(s, s.outcomes![0].event);
        else if (h.e.how === "failed")
          row = { fail: "The stand-in could not work on this generated path." };
        else {
          const ev = h.e.how === "exhausted" ? h.e.loop!.event : h.e.event;
          row = outcomeRow(root, s, ev, h.visit);
          if (r.patch?.[s.id]) {
            const po = {
              ...patchOf(root, r.patch[s.id], "vars"),
              ...patchOf(root, r.patch[s.id], "outputs"),
            };
            row = { ...row, outputs: { ...(row.outputs ?? {}), ...po } };
          }
          for (const w of s.writes ?? [])
            if (cellOf(root, w)?.kind === "var") {
              env[w] = row.outputs[w];
              slot[w] = { obj: row.outputs, key: w, files: row.files };
            }
          const o = (s.outcomes ?? []).find((x) => x.event === ev)!;
          for (const [k, expr] of Object.entries(h.e.how === "exhausted" ? {} : (o.set ?? {}))) {
            const mm = /^\s*outputs\.(\w+)\s*$/.exec(expr);
            if (mm && row.outputs[mm[1]] !== undefined) {
              env[k] = row.outputs[mm[1]];
              slot[k] = { obj: row.outputs, key: mm[1] };
            } else {
              env[k] = undefined;
              delete slot[k];
            }
          }
          for (const w of s.writes ?? []) {
            const c = cellOf(root, w);
            if (c?.kind === "file" && c.headings?.length && (o.requires ?? []).includes(w))
              files[w] = c.headings.map((x) => `\n## ${x}`);
          }
        }
        ps.row = row;
        list.push({ when: { path: r.name }, attempt: h.visit, ...row });
      } else if (s.kind === "decision") {
        const bs = s.branches ?? [];
        const b = bs.find(
          (x) => x.event === (h.e.how === "exhausted" ? h.e.loop!.event : h.e.event),
        );
        const pw = r.patch?.[s.id]
          ? { ...patchOf(root, r.patch[s.id], "vars"), ...patchOf(root, r.patch[s.id], "params") }
          : undefined;
        witness(
          root,
          pw ? { ...(b?.example ?? {}), ...pw } : b?.example,
          env,
          slot,
          params,
          notes,
          !pw && b === bs[bs.length - 1],
          pinned,
        );
      } else if (s.kind === "spawn" && (h.e.how === "missing" || h.e.how === "childFailed")) {
        // the first item stops on an end the join does not wait for (missing), or every item's agent fails (childFailed)
        const sp = s.spawn!;
        const child = m.processes.find((x) => x.name === sp.process)!;
        const lv = /^\s*vars\.(\w+)\s*$/.exec(sp.forEach);
        let list = lv ? (env[lv[1]] ?? cellSample(root, lv[1])) : undefined;
        if (!lv && /^\s*\[/.test(sp.forEach)) {
          try {
            list = JSON.parse(sp.forEach);
          } catch {
            list = undefined;
          }
        }
        const n = Array.isArray(list) ? list.length : 2;
        const start = {
          step: entryStep(child, child.start ?? child.steps[0].id)!,
          counts: {},
          visits: {},
        };
        if (h.e.how === "missing") {
          const short = searchRoute(
            child,
            start,
            (e) =>
              !e.to &&
              !sp.join.ends.includes(e.end ?? e.event) &&
              !["failed", "childFailed", "timedOut"].includes(e.end ?? e.event),
          );
          // the other items go their own way (each item's parameters decide its branches)
          const ipOf = (k: number): Json => {
            const item = Array.isArray(list) ? list[k] : undefined;
            const out: Json = {};
            for (const prm of child.parameters ?? [])
              if (prm.default !== undefined) out[prm.name] = prm.default;
            for (const [name, expr] of Object.entries(sp.parameters ?? {})) {
              const e2 = expr.trim();
              const mm = /^item(?:\.(\w+))?$/.exec(e2);
              if (mm) out[name] = mm[1] ? item?.[mm[1]] : item;
              else if (/^vars\.(\w+)$/.test(e2)) out[name] = env[e2.slice(5)];
              else if (/^params\.(\w+)$/.test(e2))
                out[name] = params[e2.slice(7)] ?? paramOf(root, e2.slice(7))?.default;
            }
            for (const cs of child.steps)
              for (const set of [
                cs.set,
                ...(cs.answers ?? []).map((a) => a.set),
                ...(cs.branches ?? []).map((b) => b.set),
              ])
                for (const [cell, x] of Object.entries(set ?? {})) {
                  const pm = /^\s*params\.(\w+)\s*$/.exec(x);
                  if (pm && out[pm[1]] !== undefined) out[cell] = out[pm[1]];
                }
            return out;
          };
          const normalFor = (k: number) =>
            childRoute(
              child,
              sp.join.ends,
              decide ? (st) => decide(child.name, st, ipOf(k)) : undefined,
            );
          const normal = normalFor(Math.min(1, n - 1));
          if (!short || !normal) {
            notes.push(`${r.name}: no route of ${child.name} ends outside the join`);
            broken = true;
          } else {
            ps.childEnds = [];
            for (let k = 0; k < n; k++) {
              const hops = k === 0 ? short : (normalFor(k) ?? normal);
              const last = hops[hops.length - 1].e;
              ps.childEnds.push(last.end ?? last.event);
              const cenv: Json = {};
              const cslot: Record<string, Slot> = {};
              for (const ch of hops) {
                const cs = stepOf(child, ch.e.step)!;
                if (cs.kind === "form") {
                  const { answer } = formAnswers(child, cs, ch.e, ch.visit, cenv, cslot, {});
                  if (answer) answers.push(answer);
                }
              }
            }
            if (
              normal.some((x) => stepOf(child, x.e.step)?.kind === "agent") ||
              short.some((x) => stepOf(child, x.e.step)?.kind === "agent")
            ) {
              notes.push(`${r.name}: ${child.name}'s agents play their default rows`);
            }
          }
        } else {
          // every child's first agent fails: its forms before that are answered
          const hops = childRoute(child, sp.join.ends) ?? [];
          const at = hops.findIndex((x) => stepOf(child, x.e.step)?.kind === "agent");
          if (at < 0) {
            broken = true;
            notes.push(`${r.name}: ${child.name} has no agent on its route to fail`);
          } else {
            const agent = stepOf(child, hops[at].e.step)!;
            rows[child.name] ??= {};
            listAt(rows[child.name], agent.id).push({
              when: { path: r.name },
              fail: "The stand-in could not work on this generated path.",
            });
            for (let k = 0; k < n; k++) {
              const cenv: Json = {};
              const cslot: Record<string, Slot> = {};
              for (const ch of hops.slice(0, at)) {
                const cs = stepOf(child, ch.e.step)!;
                if (cs.kind === "form") {
                  const { answer } = formAnswers(child, cs, ch.e, ch.visit, cenv, cslot, {});
                  if (answer) answers.push(answer);
                }
              }
            }
          }
        }
      } else if (s.kind === "spawn" && h.e.how === "join") {
        const sp = s.spawn!;
        const child = m.processes.find((x) => x.name === sp.process)!;
        const lv = /^\s*vars\.(\w+)\s*$/.exec(sp.forEach);
        let list = lv ? (env[lv[1]] ?? cellSample(root, lv[1])) : undefined;
        if (!lv && /^\s*\[/.test(sp.forEach)) {
          try {
            list = JSON.parse(sp.forEach);
          } catch {
            list = undefined;
          }
        }
        const n = Array.isArray(list) ? list.length : 2;
        if (((lv && Array.isArray(env[lv[1]])) || (!lv && Array.isArray(list))) && !sp.skipIf)
          childCount[child.name] = (childCount[child.name] ?? 0) + n;
        const own = r.child?.[child.name];
        // each item's parameters, where they are plain (item, item.<field>, vars.<cell>, params.<name>)
        const itemParams = (k: number): Json => {
          const out: Json = {};
          const item = Array.isArray(list) ? list[k] : undefined;
          for (const prm of child.parameters ?? [])
            if (prm.default !== undefined) out[prm.name] = prm.default;
          for (const [name, expr] of Object.entries(sp.parameters ?? {})) {
            const e = expr.trim();
            const mm = /^item(?:\.(\w+))?$/.exec(e) ?? undefined;
            if (mm) out[name] = mm[1] ? item?.[mm[1]] : item;
            else if (/^vars\.(\w+)$/.test(e)) out[name] = env[e.slice(5)];
            else if (/^params\.(\w+)$/.test(e))
              out[name] = params[e.slice(7)] ?? paramOf(root, e.slice(7))?.default;
          }
          // cells a child step sets straight from a parameter
          for (const cs of child.steps)
            for (const set of [
              cs.set,
              ...(cs.answers ?? []).map((a) => a.set),
              ...(cs.branches ?? []).map((b) => b.set),
            ])
              for (const [cell, x] of Object.entries(set ?? {})) {
                const pm = /^\s*params\.(\w+)\s*$/.exec(x);
                if (pm && out[pm[1]] !== undefined) out[cell] = out[pm[1]];
              }
          return out;
        };
        const decideFor = (k: number) =>
          decide ? (st: string) => decide(child.name, st, itemParams(k)) : undefined;
        const natural = (k: number) => childRoute(child, sp.join.ends, decideFor(k));
        // a child route of its own goes to the first item whose parameters let its decisions go that way
        // a decision reading the child's own cells (a position in its list, a counter) decides per visit: only the
        // decisions on the parameters alone are held to the item
        const onParams = (st: Step) =>
          !allReads(child, st).some((x) => cellOf(child, x.name) && !paramOf(child, x.name));
        const agrees = (k: number) =>
          !!own &&
          own.every((x) => {
            const st = stepOf(child, x.e.step);
            if (st?.kind !== "decision" || !onParams(st)) return true;
            const d = decideFor(k)?.(x.e.step);
            return d === undefined || d === x.e.event;
          });
        let ownAt = own ? Array.from({ length: n }, (_, k) => k).find(agrees) : undefined;
        // no item goes that way: rewrite the first item (in the list a step of this route made) so that its
        // parameters take the child's decisions the way the child route needs, from their examples
        if (own && ownAt === undefined && lv && Array.isArray(env[lv[1]]) && env[lv[1]].length) {
          const items = env[lv[1]];
          for (const x of own) {
            const cs = stepOf(child, x.e.step);
            if (cs?.kind !== "decision") continue;
            const b = (cs.branches ?? []).find((y) => y.event === x.e.event);
            for (const [k, v] of Object.entries(b?.example ?? {})) {
              const bind = (sp.parameters ?? {})[k]?.trim();
              const mm = bind ? /^item(?:\.(\w+))?$/.exec(bind) : null;
              if (!mm) continue;
              if (mm[1] && items[0] && typeof items[0] === "object") items[0][mm[1]] = v;
              else if (!mm[1]) items[0] = v;
            }
          }
          if (agrees(0)) {
            ownAt = 0;
            notes.push(
              `${r.name}: the first item of ${lv[1]} rewritten so that ${child.name} goes that way`,
            );
          }
        }
        if (own && ownAt === undefined) {
          notes.push(`${r.name}: no item's parameters take ${child.name} that way`);
          broken = true;
        }
        const routeFor = (k: number) => (own && k === ownAt ? own : natural(k));
        const hops = own && ownAt !== undefined ? own : routeFor(0);
        ps.childAt = ownAt ?? 0;
        if (own)
          ps.childRouteSteps = own
            .filter((x) => x.e.how !== "revise")
            .map((x) => `${x.e.step}:${x.e.event}`);
        if (hops?.length) {
          const last = hops[hops.length - 1].e;
          ps.childEnd = last.end ?? last.event;
          const cyc = cyclicOf(child);
          ps.childVisits = {};
          for (const st of cyc) ps.childVisits[st] = hops.filter((x) => x.e.step === st).length;
        }
        if (!hops) {
          notes.push(
            `${r.name}: no route of ${child.name} reaches ${sp.join.ends.join(", ")} through forms and first outcomes`,
          );
          continue;
        }
        rows[child.name] ??= {};
        const crows = rows[child.name];
        for (let k = 0; k < n; k++) {
          const ihops = routeFor(k) ?? hops;
          const cenv: Json = {};
          const cslot: Record<string, Slot> = {};
          const cparams: Json = {};
          for (const ch of ihops) {
            const cs = stepOf(child, ch.e.step)!;
            if (cs.kind === "form") {
              const { answer } = formAnswers(child, cs, ch.e, ch.visit, cenv, cslot, cparams);
              if (answer) answers.push(answer);
            } else if (cs.kind === "decision") {
              const b = (cs.branches ?? []).find((x) => x.event === ch.e.event);
              witness(child, b?.example, cenv, cslot, cparams, []);
            } else if (cs.kind === "spawn" && ch.e.how === "join")
              answers.push(
                ...descendAnswers(m, child, cs, { ...itemParams(k), ...cenv }, decide, 1),
              );
            else if (cs.kind === "agent" && own && k === ownAt) {
              // every child plays the same rows (keyed by the path and the visit)
              let row: Row;
              if (ch.e.how === "revise" || ch.e.how === "checkFailed")
                row = malformedRow(cs, cs.outcomes![0].event);
              else if (ch.e.how === "failed")
                row = { fail: "The stand-in could not work on this generated path." };
              else
                row = outcomeRow(
                  child,
                  cs,
                  ch.e.how === "exhausted" ? ch.e.loop!.event : ch.e.event,
                  ch.visit,
                );
              for (const w of cs.writes ?? [])
                if (cellOf(child, w)?.kind === "var" && row.outputs?.[w] !== undefined) {
                  cenv[w] = row.outputs[w];
                  cslot[w] = { obj: row.outputs, key: w, files: row.files };
                }
              listAt(crows, cs.id).push({ when: { path: r.name }, attempt: ch.visit, ...row });
            }
          }
        }
      }
      if (
        ["write", "branch", "join", "missing", "exhausted"].includes(h.e.how) &&
        s.kind !== "form" &&
        s.kind !== "agent"
      )
        for (const k of h.e.writes) {
          env[k] = undefined;
          delete slot[k];
        }
      if (h.e.loop) {
        env[h.e.loop.id] = undefined;
        delete slot[h.e.loop.id];
      }
    }
    // what each form showed, read once the decisions' examples have set the values they need
    for (const x of shown) {
      const raw = x.slot ? slotValue(x.slot) : x.env;
      const v = typeof raw === "number" ? String(raw) : raw;
      if (
        typeof v === "string" &&
        v.length >= 3 &&
        !v.includes("\n") &&
        !listAt(forms, x.key).includes(v)
      )
        forms[x.key].push(v);
    }
    for (const k of Object.keys(forms)) if (!forms[k].length) delete forms[k];
    // the final value of each variable the path knows (answered, returned by a stand-in row)
    const finalVars: Json = {};
    for (const c of root.cells ?? []) {
      if (c.kind !== "var") continue;
      const raw = slot[c.name] ? slotValue(slot[c.name]) : env[c.name];
      if (raw === undefined || raw === null || (typeof raw === "object" && !Array.isArray(raw)))
        continue;
      if (Array.isArray(raw) && raw.some((x) => typeof x === "object")) continue;
      finalVars[c.name] = raw;
    }
    const route = r.hops.filter((h) => h.e.how !== "revise").map((h) => `${h.e.step}:${h.e.event}`);
    for (const h of r.hops) {
      const s = stepOf(root, h.e.step)!;
      if (s.kind !== "write" || h.e.how !== "write") continue;
      for (const f of s.files ?? []) {
        if (f.shared || f.path.includes("${") || f.when) continue;
        const lits = f.content.split(/\$\{(?:[^{}]|\{[^{}]*\})*\}/);
        const heads = lits.flatMap((x) =>
          x
            .split("\n")
            .filter((l) => /^#{1,4} \S/.test(l))
            .map((l) => `\n${l}`),
        );
        if (heads.length) files[f.path] = [...new Set([...(files[f.path] ?? []), ...heads])];
      }
    }
    const json: Json = { process: root.name, expect: r.end };
    if (Object.keys(params).length) json.params = params;
    json.route = route;
    const looping = Object.fromEntries(
      Object.entries(visits).filter(([k, v]) => v > 1 || cyclic.has(k)),
    );
    if (Object.keys(looping).length) json.visits = looping;
    if (Object.keys(forms).length) json.forms = forms;
    if (Object.keys(files).length) json.files = files;
    if (Object.keys(finalVars).length) json.vars = finalVars;
    if (Object.keys(childCount).length) json.children = childCount;
    json.answers = answers;
    if (broken) continue;
    // a path whose child takes a route of its own, stops short or fails is speculative: the replay does not follow
    // the children, so check.sh drops it when it does not pass (logs/speculative.txt), never the other paths
    const speculative =
      !!r.child ||
      r.hops.some(
        (h) =>
          h.e.how === "missing" ||
          h.e.how === "childFailed" ||
          (h.e.how === "withdraw" && stepOf(root, h.e.step)?.kind === "spawn"),
      );
    paths.push({
      name: r.name,
      why: r.why,
      json,
      rows,
      plan,
      ...(speculative ? { speculative } : {}),
    });
  }
  return { paths, routes, notes: [...new Set(notes)] };
}

// ---------------------------------------------------------------------------------------------
// Fixtures

export function fixtures(m: Model): Record<string, string> {
  const out: Record<string, string> = {};
  const gits: string[] = [];
  const commits: Record<
    string,
    { branch?: string; message: string; files?: Record<string, string> }[]
  > = {};
  for (const r of m.roles) {
    const f = r.fake;
    if (!f) continue;
    for (const [path, text] of Object.entries(f.files ?? {})) out[path] = text;
    if (f.git) gits.push(f.git);
    if (f.commits?.length && f.git) commits[f.git] = f.commits;
    if (f.tool) {
      out[`bin/${f.tool}`] =
        `#!/bin/sh\nexec node "$(dirname "$0")/../.server/${f.tool}.mjs" "$@"\n`;
      out[`.server/${f.tool}.json`] =
        `${JSON.stringify({ tool: f.tool, responses: f.responses ?? [] }, null, 2)}\n`;
      out[`.server/${f.tool}.mjs`] = FAKE;
    }
  }
  if (gits.length) {
    const L = [
      "#!/bin/sh",
      "# Makes each fake repository a git repository: its files as the first commit on main, then each further commit",
      "# on its branch, at fixed dates (so ids are fixed).",
      "set -e",
      'G="git -c user.name=fixture -c user.email=fixture@example.org"',
    ];
    for (const g of gits) {
      // one command per line inside the repository's folder; set -e stops at the first failure
      L.push(
        `cd "${g}"`,
        "git init -q -b main",
        "git add -A",
        `GIT_AUTHOR_DATE=2026-01-01T00:00:00Z GIT_COMMITTER_DATE=2026-01-01T00:00:00Z $G commit -q --allow-empty -m "Initial state"`,
      );
      (commits[g] ?? []).forEach((c, i) => {
        const date = `2026-01-01T00:${String(i + 1).padStart(2, "0")}:00Z`;
        L.push(`git checkout -q -B ${JSON.stringify(c.branch ?? "main")}`);
        for (const [path, text] of Object.entries(c.files ?? {}))
          L.push(
            `mkdir -p "$(dirname ${JSON.stringify(path)})"`,
            `printf '%s' ${shq(text)} > ${JSON.stringify(path)}`,
          );
        L.push(
          "git add -A",
          `GIT_AUTHOR_DATE=${date} GIT_COMMITTER_DATE=${date} $G commit -q --allow-empty -m ${shq(c.message)}`,
        );
      });
      L.push(`cd "$OLDPWD_ROOT"`);
    }
    L.splice(5, 0, 'OLDPWD_ROOT="$(pwd)"');
    out["setup.sh"] = `${L.join("\n")}\n`;
  }
  return out;
}

const shq = (t: string) => `'${t.replace(/'/g, "'\\''")}'`;

const FAKE = `// A fake of an outside system's CLI: answers each call from <tool>.json (the first response whose
// "match", a regular expression, matches the arguments joined by spaces) and logs it to log.jsonl.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const tool = basename(fileURLToPath(import.meta.url), ".mjs");
const args = process.argv.slice(2);
const line = args.join(" ");
const { responses } = JSON.parse(readFileSync(join(here, tool + ".json"), "utf8"));
// flags the calls set (a label added, an issue closed) and later responses depend on ("when"/"unless")
const stateFile = join(here, tool + ".state.json");
let flags = []; try { flags = JSON.parse(readFileSync(stateFile, "utf8")); } catch {}
const hit = responses.find((r, i) => new RegExp(r.match).test(line) && (!r.when || flags.includes(r.when)) && (!r.unless || !flags.includes(r.unless)) && !(r.once && flags.includes("used:" + i)));
if (hit && hit.sets && !flags.includes(hit.sets)) { flags.push(hit.sets); writeFileSync(stateFile, JSON.stringify(flags)); }
// a response marked "once" answers one call: the next call with the same arguments takes the next response
if (hit && hit.once) { const used = "used:" + responses.indexOf(hit); flags.push(used); writeFileSync(stateFile, JSON.stringify(flags)); }
appendFileSync(join(here, "log.jsonl"), JSON.stringify({ tool, args, matched: hit ? hit.match : null }) + "\\n");
if (!hit) { process.stderr.write(tool + ": unknown command: " + line + "\\n"); process.exit(1); }
if (hit.stdout) process.stdout.write(hit.stdout.endsWith("\\n") ? hit.stdout : hit.stdout + "\\n");
process.exit(hit.exit ?? 0);
`;

export type { Hop, Row };
export { kebab };
