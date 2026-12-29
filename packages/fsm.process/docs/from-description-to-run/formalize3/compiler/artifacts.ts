// Model → prompts, stand-in rows (default rows from the output schemas, plus one row per agent visit of each
// generated path), the generated paths themselves, and the fixtures of outside systems.
import { stageOf } from "./acceptance.ts";
import {
  allReads,
  askIdOf,
  listEvidenceOf,
  readersAfter,
  toolsOf,
  withdrawIdOf,
  wordsOf,
} from "./chart.ts";
import { spawnsOf } from "./children.ts";
import {
  answerOf,
  branchOf,
  cellOf,
  countAt,
  cyclicOf,
  type Edge,
  edgesOf,
  entryStep,
  isProse,
  type Json,
  kebab,
  listAt,
  type Model,
  movesOf,
  type Process,
  paramOf,
  type Step,
  stepOf,
} from "./model.ts";
import {
  cellSample,
  childTargets,
  coveringRoutes,
  type Hop,
  mustWritten,
  type Route,
  sample,
  shortestTo,
  type Target,
} from "./routes.ts";

// ---------------------------------------------------------------------------------------------
// Prompts

export function promptOf(m: Model, p: Process, s: Step): string {
  if (s.code) return `${s.brief}\n`;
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
        `- Write the file \`${c.name}\` in your own working directory, by that name, never in a folder you were given (nobody looks for it there): ${c.description}${c.headings?.length ? ` It has the headings ${c.headings.map((h) => `\`## ${h}\``).join(", ")}.` : ""} Read it first when it exists (Write refuses to replace a file you have not read).`,
      );
    else {
      // a value one event needs and no other names: sent along with another, it would tell a later step a falsehood
      const all = s.outcomes ?? [];
      const using = all.filter((o) => JSON.stringify([o.requires, o.check, o.set]).includes(w));
      const only =
        using.length &&
        using.length < all.length &&
        all.every((o) => !(w in (o.example ?? {})) || using.includes(o)) &&
        // unless a step on the way from another event reads it
        !movesOf(p, s).some(
          (e) =>
            e.how === "outcome" &&
            !using.some((o) => o.event === e.event) &&
            readersAfter(p, s, e, w).length,
        )
          ? ` Only with ${using.map((o) => `\`${o.event}\``).join(" or ")}: leave it out with any other event.`
          : "";
      lines.push(
        `- Return the variable \`${c.name}\` through \`submit_outputs\`: ${c.description} ${shapeOf(c.schema)}${only}`,
      );
    }
  }
  lines.push(`- Return the variable \`event\` through \`submit_outputs\`, one of:`);
  for (const o of s.outcomes ?? []) {
    const needs = (o.requires ?? []).map((r) => `\`${r}\``);
    lines.push(
      `  - \`${o.event}\`: ${o.description}${needs.length ? ` It needs ${needs.join(", ")}.` : ""}${o.check ? ` The run checks: \`${o.check}\`.` : ""}`,
    );
  }
  const { goal, acceptance } = stageOf(m, p, s);
  if (s.goal || s.acceptance?.length) {
    lines.push("", "## When it is done", "", ...(s.goal ? [`What it is for: ${goal}`, ""] : []));
    for (const c of acceptance) lines.push(`- ${c.says}${c.when ? ` (when ${c.when})` : ""}`);
  }
  lines.push(
    "",
    'When the check refused your last answer ("How the previous visit ended"), fix only what it names, keeping the rest. When you are here again because an input changed since, do the work again from the inputs as they are now.',
  );
  if (s.ask)
    lines.push(
      "",
      "You may ask a person a question with the `ask` tool when the work cannot go on without their answer.",
    );
  // not for a step told to change nothing there
  if (
    (s.uses ?? []).length &&
    !/\b(change|create|post|write|edit) (nothing|no )|\b(do not|never) (change|create|post|edit) (anything|any )/i.test(
      s.brief ?? "",
    )
  )
    lines.push(
      "",
      "Before you create or change anything outside the run, look up what is already there: an earlier call of yours may have acted before the run sent its answer back. Do only what is missing.",
    );
  const sys = m.roles.filter(
    (r) => r.kind === "system" && r.fake?.tool && (s.uses ?? []).includes(r.id),
  );
  for (const r of sys)
    lines.push(
      "",
      `Reach the ${r.id} with the \`${r.fake!.tool}\` command (Bash). ${r.description.trim()}`,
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
  if (sc.type === "object" && !Object.keys(sc.properties ?? {}).length) return "A JSON object.";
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

export type Row = {
  when?: Json;
  attempt?: number;
  outputs?: Json;
  files?: Json;
  fail?: string;
  summary?: string;
};

export function outcomeRow(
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
    const ex = structuredClone(example?.[w] ?? o.example?.[w]);
    if (c.kind === "file")
      files[w] =
        ex ??
        (typeof visit === "number"
          ? cellSample(p, w, i)
          : String(cellSample(p, w, 1)).replace(/sample 1\./g, "sample {{visit}}."));
    else outputs[w] = ex ?? cellSample(p, w, i);
  }
  // each round's text its own, so a path shows which one a later step took
  if (i > 1)
    for (const [k, v] of Object.entries(files))
      if (typeof v === "string" && !example?.[k]) files[k] = marked(v, `Round ${i}.`);
  const list = listEvidenceOf(p, s, o);
  if (list && !example?.[list] && (typeof visit === "string" || i > 1)) {
    const at = wordsOf(outputs[list], o.check);
    if (at) at.item[at.key] += ` (round ${visit})`;
  }
  const row: Row = { outputs };
  if (Object.keys(files).length) row.files = files;
  return row;
}
/** A document's text with a line of its own, under its title or last (a check may test how a section starts); data (JSON, a table) is left as it is. */
const marked = (text: string, line: string) =>
  /^# /.test(text)
    ? text.replace(/^(# [^\n]*\n)/, `$1\n${line}\n`)
    : !/^\n*## /.test(text) && !isProse(text)
      ? text
      : `${text.replace(/\n*$/, "")}\n\n${line}\n`;
export function malformedRow(p: Process, s: Step, event: string, visit = 1): Row {
  const o = (s.outcomes ?? []).find((x) => x.event === event) ?? s.outcomes![0];
  if (o.check && o.counterExample)
    return {
      ...outcomeRow(p, s, o.event, visit, o.counterExample),
      summary: "The answer the check must refuse: the run sends it back.",
    };
  return {
    outputs: { event: (o.requires ?? []).length ? o.event : `${o.event}Unchecked` },
    summary: "A malformed answer: the run sends it back.",
  };
}
/** Whether a parameter holds the folder of a fake, handed down by the processes that spawn this one: another on each machine. */
function isFolder(m: Model, p: Process, name: string, seen = new Set<string>()): boolean {
  if (seen.has(`${p.name}/${name}`)) return false;
  seen.add(`${p.name}/${name}`);
  if (p === m.processes[0]) return m.roles.some((r) => r.fake?.param === name);
  return m.processes.some((by) =>
    by.steps.some((s) => {
      if (s.spawn?.process !== p.name) return false;
      const from = [...(s.spawn.parameters?.[name] ?? "").matchAll(/\bparams\.(\w+)/g)];
      return from.some((x) => isFolder(m, by, x[1], seen));
    }),
  );
}
const folders = new WeakMap<Process, Map<string, boolean>>();
/** `isFolder`, asked once for each parameter: a replay asks it at every step it tries. */
function folderOf(m: Model, p: Process, name: string): boolean {
  if (!folders.has(p)) folders.set(p, new Map());
  const had = folders.get(p)!;
  if (!had.has(name)) had.set(name, isFolder(m, p, name));
  return had.get(name)!;
}
/** What a stand-in plays where no path says otherwise. */
export const defaultRow = (m: Model, p: Process, s: Step): Row => {
  const row = outcomeRow(p, s, s.outcomes![0].event, "{{visit}}");
  // one row plays every instance of a child: its documents name what it was given, the item it is about first, so a
  // path whose child is given something else sees another text
  const given = (p.parameters ?? [])
    .filter(
      (x) =>
        x.default === undefined &&
        !isFolder(m, p, x.name) &&
        ((x.schema?.type === "string" && !x.schema.enum) ||
          (x.schema?.type === "array" && x.schema.items?.type === "string")) &&
        // a path is the same for all, and another on each machine; a long text is no name
        !/^[/$~.]|\n/.test([x.example ?? ""].flat().join(" ")) &&
        [x.example ?? ""].flat().join(" ").length <= 80 &&
        (s.reads ?? []).includes(x.name),
    )
    .slice(0, 3)
    .map((x) => `{{inputs.${x.name}}}`);
  for (const [k, v] of Object.entries(row.files ?? {}))
    if (typeof v === "string")
      row.files![k] = marked(
        v,
        given.length ? `Round {{visit}} of ${given.join(", ")}.` : "Round {{visit}}.",
      );
  return { ...row, summary: `${s.id}: the first outcome, from the output schemas.` };
};
export function defaultRows(m: Model, p: Process): Record<string, Row[]> {
  const out: Record<string, Row[]> = {};
  for (const s of p.steps) if (s.kind === "agent") out[s.id] = [defaultRow(m, p, s)];
  return out;
}

// ---------------------------------------------------------------------------------------------
// Generated paths

/** Where a cell's value came from: a form answer's or a stand-in row's key; `join`: the text a list was split from. */
type Slot = {
  obj: Json;
  key: string;
  join?: string;
  enum?: Json[];
  fn?: string;
  /** The field may be left out: the cell is then "". */
  blank?: boolean;
  files?: Json;
  also?: Json[];
};
const slotValue = (sl: Slot) => {
  const v = sl.obj[sl.key];
  if (sl.join !== undefined) return undefined;
  if (v === undefined && sl.blank) return "";
  return sl.fn === "trim" && typeof v === "string" ? v.trim() : sl.fn === "string" ? String(v) : v;
};
/** Stands in the replay for words of the engine it cannot know (which child failed): no check holds a value with it. */
export const UNTOLD = "\u0000untold";
export type Given = Record<string, Record<string, Json>>;
/** Whether a value holds words the replay cannot know. */
export const untold = (v: Json): boolean =>
  typeof v === "string"
    ? v.includes(UNTOLD)
    : !!v && typeof v === "object" && Object.values(v).some(untold);
/** What an agent step is given: the variables and files it reads, and why it was entered. */
export function givenTo(
  m: Model,
  p: Process,
  s: Step,
  now: { vars: Json; files: Json; reason: string },
): Record<string, Json> {
  const out: Record<string, Json> = {};
  // a folder of this machine is another on the next
  const same = (v: Json) =>
    v !== undefined && !/\/fixtures\b|\$NOW|\$FIXTURES/.test(JSON.stringify(v)) && !untold(v);
  for (const name of (s.reads ?? []).map((r) => r.replace(/\?$/, ""))) {
    const file = cellOf(p, name)?.kind === "file";
    const v = file ? now.files[name] : now.vars[name];
    if (same(v) && !folderOf(m, p, name)) out[file ? `file:${name}` : name] = brief(plain(v));
  }
  if (now.reason && same(now.reason)) out.reason = brief(now.reason);
  return out;
}
/** As the stand-in player compares them (its `brief` and `plain`). */
export function brief(v: Json): Json {
  const text = JSON.stringify(v) ?? "";
  if (text.length <= 160) return v;
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
  return `${text.slice(0, 80)}… (${text.length} characters, ${h.toString(36)})`;
}
function plain(v: Json): Json {
  if (typeof v === "bigint") return Number(v);
  if (Array.isArray(v)) return v.map(plain);
  if (v && typeof v === "object")
    return Object.fromEntries(
      Object.entries(v)
        .filter(([, x]) => x !== undefined)
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .map(([k, x]) => [k, plain(x)]),
    );
  return v;
}
export type PlanStep = {
  step: string;
  event: string;
  how: string;
  visit: number;
  answer?: Json;
  row?: Row;
  /** What a spawn's children must do for its event; children.ts plays them. */
  child?: { goal: string; ends: string[]; target?: Target; none?: boolean };
  /** Which child took the route asked of one. */
  childAt?: number;
  simVars?: Json;
  simFiles?: Json;
};
export type GenPath = {
  name: string;
  why: string;
  json: Json;
  rows: Record<string, Record<string, Row[]>>;
  plan: PlanStep[];
  speculative?: boolean;
  /** `Process/Step` whose timers pass on it, of a library with storylines: it runs in a test copy of its own. */
  timers?: string[];
  /** Kept only when the paths of these names are dropped. */
  insteadOf?: string[];
  /** `Process/Step:event`, every step of the run's instances: the replay fills it. */
  went?: string[];
  /** The answers of a person that go against what their form proposed (its `defaults`): the replay counts them. */
  against?: number;
  /** `Process/Step` of each form of a child whose deadline passes on the path: the replay fills it. */
  late?: string[];
  /** What each agent is given on the path, by `instance/Step#visit`: the replay fills it, the stand-ins compare. */
  given?: Given;
  /** What one child must do on this path: no path is needed for it once another kept one shows it. */
  shows?: { process: string; target: Target };
};

/** A field's example on this visit: a text a later round writes is another, a date a later one. */
function again(
  x: { example?: Json; type?: string; enum?: Json[]; format?: string },
  visit: number,
) {
  const v = x.example;
  if (visit < 2 || typeof v !== "string" || x.enum) return v;
  if (x.format === "date" && /^\d{4}-\d\d-\d\d$/.test(v))
    return new Date(Date.parse(v) + (visit - 1) * 7 * 86_400_000).toISOString().slice(0, 10);
  // in words only: an amount, a name or an id may be compared with another value
  return !x.format && !/[\d\n]/.test(v) && v.split(" ").length > 3 ? `${v} (${visit})` : v;
}

function baseAnswer(s: Step, visit: number, a?: Json): Json {
  const f = s.form!;
  if (f.kind === "approval") return { decision: "approve" };
  if (f.kind === "choice") return { choice: f.options![0].value };
  const v: Json = {};
  // a person fills an optional field where the answer they give uses it
  const used = JSON.stringify([a?.when, a?.require, a?.set, a?.reason]);
  const leaves = (x: { name: string; required?: boolean }) =>
    x.required === false &&
    !(x.name in (f.defaults ?? {})) &&
    !new RegExp(`\\b${x.name}\\b`).test(used);
  for (const x of (f.fields ?? []).filter((x) => !a || !leaves(x)))
    v[x.name] =
      again(x, visit) ??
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
}

/** The answer a generated path gives for one of a form's answers (fields from the schema, the answer's when applied). */
export function answerValue(s: Step, ev: string, visit: number): Json | undefined {
  const a = (s.answers ?? []).find((x) => x.event === ev && !x.declined);
  if (!a) return undefined;
  const value = baseAnswer(s, visit, a);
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
export function patchOf(p: Process, w: Json | undefined, prefix: string, s?: Step): Json {
  const out: Json = {};
  for (const [k, v0] of Object.entries(w ?? {})) {
    const [pre, name] = [k.slice(0, k.indexOf(".")), k.slice(k.indexOf(".") + 1)];
    if (pre !== prefix) continue;
    let v: Json = v0;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      if ((v as Json).$absent) {
        // a field left out of an answer; a cell has no writer to leave it out
        if (prefix === "answer") out[name] = undefined;
        continue;
      }
      // a form's field is of its own type, whatever the cell of its name holds
      const field = prefix === "answer" ? s?.form?.fields?.find((x) => x.name === name) : undefined;
      const schema: Json = field ?? cellOf(p, name)?.schema ?? paramOf(p, name)?.schema;
      if ((v as Json).$present)
        v = field
          ? (field.example ??
            sample({ type: field.type, enum: field.enum, format: field.format }, name, 1))
          : cellSample(p, name);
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

/** An expression that is a literal. */
const LITERAL = /^\s*("(?:[^"\\]|\\.)*"|true|false|-?\d+)\s*$/;

export function formAnswers(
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
    for (const [k, x] of Object.entries(s.deadline?.set ?? {})) {
      const v = LITERAL.exec(x);
      env[k] = v ? JSON.parse(v[1]) : undefined;
      delete slot[k];
    }
    return {};
  }
  const a = answerOf(s, e)!;
  const value = baseAnswer(s, visit, a);
  // a pre-filled field keeps the value the person was shown
  let edited = opened > 1;
  for (const [f, expr] of Object.entries(s.form?.defaults ?? {})) {
    const mm = /^\s*vars\.(\w+)\s*$/.exec(expr);
    if (!(mm && env[mm[1]] !== undefined && f in value)) continue;
    value[f] = env[mm[1]];
    // the first time a pre-filled form is answered, the person changes one text; later rounds resubmit it unchanged
    const field = s.form?.fields?.find((x) => x.name === f);
    if (!edited && typeof value[f] === "string" && !field?.enum && !field?.format) {
      value[f] = `${value[f]} (edited)`;
      edited = true;
    }
  }
  applyWhen(s, value, a.when);
  if (
    s.form?.kind === "approval" &&
    value.decision === "reject" &&
    /\b(comment|reason)\b/.test(JSON.stringify([a.set, a.reason, a.require]))
  )
    value.comment ??= "Please change the part named here.";
  for (const r of a.require ?? [])
    if (value[r] === undefined || value[r] === "") value[r] = `${r} ${visit}`;
  runtimeIds(p, s, value, env);
  if (patch)
    for (const [k, v] of Object.entries(patch))
      if (v === undefined) delete value[k];
      else value[k] = otherOf(s.form?.fields?.find((x) => x.name === k)?.enum, v);
  const spent = e.how === "exhausted" ? e.loop!.exhausted.set : undefined;
  for (const [k, expr] of Object.entries({ ...(a.set ?? {}), ...(spent ?? {}) })) {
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
      slot[k] = {
        obj: value,
        key: mm[2],
        fn: mm[1],
        enum: s.form?.fields?.find((x) => x.name === mm[2])?.enum,
        blank: s.form?.fields?.find((x) => x.name === mm[2])?.required === false,
      };
    } else {
      const lit = LITERAL.exec(expr);
      env[k] = lit ? JSON.parse(lit[1]) : undefined;
      delete slot[k];
      // a list split from one text field: a witness for the list is that text, one item a line
      const fields = new Set([...expr.matchAll(/\banswer\.(\w+)/g)].map((x) => x[1]));
      if (fields.size === 1 && /\blines\(|\.split\("\\n"\)/.test(expr))
        slot[k] = { obj: value, key: [...fields][0], join: "\n" };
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
  /** Cells the route is about: they keep the value it gave them, whatever a decision's example names. */
  held: Set<string>,
) {
  for (const [k, v] of Object.entries(ex ?? {})) {
    if (held.has(k)) continue;
    if (paramOf(p, k) && !cellOf(p, k)) {
      params[k] = v;
      continue;
    }
    const sl = slot[k];
    if (sl?.join !== undefined) {
      if (!Array.isArray(v) || v.some((x) => typeof x === "object")) {
        notes.push(`no text gives ${k} its value`);
        continue;
      }
      sl.obj[sl.key] = v.join(sl.join);
      env[k] = v;
    } else if (sl?.blank && v === "") {
      for (const o of [sl.obj, ...(sl.also ?? [])]) delete o[sl.key];
      env[k] = v;
    } else if (sl?.enum && !sl.enum.includes(v)) {
      notes.push(`the form that gives ${k} takes no ${JSON.stringify(v)}`);
    } else if (sl) {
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

/** What an agent's row leaves: each cell it returns or its outcome sets, and where that value stands in the row. */
function returned(
  p: Process,
  s: Step,
  ev: string,
  h: Hop,
  row: Row,
  env: Json,
  slot: Record<string, Slot>,
) {
  for (const w of s.writes ?? [])
    if (cellOf(p, w)?.kind === "var") {
      env[w] = row.outputs[w];
      slot[w] = { obj: row.outputs, key: w, files: row.files };
    }
  const o = (s.outcomes ?? []).find((x) => x.event === ev);
  for (const [k, expr] of Object.entries({
    ...(o?.set ?? {}),
    ...(h.e.how === "exhausted" ? h.e.loop!.exhausted.set : {}),
  })) {
    const mm = /^\s*outputs\.(\w+)\s*$/.exec(expr);
    if (mm && row.outputs[mm[1]] !== undefined) {
      env[k] = row.outputs[mm[1]];
      slot[k] = { obj: row.outputs, key: mm[1] };
    } else {
      env[k] = undefined;
      delete slot[k];
    }
  }
}

/**
 * The parent's cells that lead a child to a step: the values the examples of the decisions on its way name for the
 * parameters the parent fills from a cell of its own.
 */
function parentValues(s: Step, child: Process, target: Target): Record<string, Json> {
  const way = shortestTo(child, target);
  const out: Record<string, Json> = {};
  for (const h of way)
    for (const [k, v] of Object.entries(h.use ?? {})) {
      const cell = /^\s*vars\.(\w+)\s*$/.exec(s.spawn!.parameters?.[k] ?? "")?.[1];
      if (cell) out[cell] ??= v;
    }
  return out;
}

/**
 * Where a child's branch turns on the item it is for and no item goes that way, the first item of the list (one a
 * step of the route made) takes the values of the branch's example.
 */
function steerItem(m: Model, s: Step, target: Target, env: Json, decide?: Decide) {
  const sp = s.spawn!;
  const child = m.processes.find((x) => x.name === sp.process)!;
  const items = env[/^\s*vars\.(\w+)\s*$/.exec(sp.forEach)?.[1] ?? ""];
  const b = stepOf(child, target.step)?.branches?.find((x) => x.event === target.event);
  if (!Array.isArray(items) || !items.length || !b || target.process) return;
  const bound = Object.entries(b.example ?? {})
    .map(([k, v]) => ({ field: /^\s*item(?:\.(\w+))?\s*$/.exec(sp.parameters?.[k] ?? ""), k, v }))
    .filter((x) => x.field);
  if (!bound.length) return;
  const given = (item: Json) =>
    Object.fromEntries(bound.map((x) => [x.k, x.field![1] ? item?.[x.field![1]] : item]));
  // no value is known to go elsewhere where the branch turns on more than the item
  const goes = items.map((it) => decide?.(child.name, target.step, given(it)));
  if (goes.some((x) => x === undefined || x === target.event)) return;
  for (const x of bound)
    if (!x.field![1]) items[0] = x.v;
    else if (items[0] && typeof items[0] === "object") items[0][x.field![1]] = x.v;
}

export function generatePaths(
  m: Model,
  root: Process,
  decide?: Decide,
  /** These routes and no others (default: those that cover the process). */
  given?: Route[],
): { paths: GenPath[]; routes: Route[]; notes: string[] } {
  const routes = given ?? coveringRoutes(root);
  const cyclic = cyclicOf(root);
  const notes: string[] = [];
  const paths: GenPath[] = [];
  // what the children must do, each on the shortest route through the event their ends lead to: the join, else the
  // one sent when a child ends elsewhere
  const through = (id: string, how: string) => {
    const on = routes.filter((r) => r.hops.some((h) => h.e.step === id && h.e.how === how));
    return on.find((r) => root.ends.some((e) => e.event === r.end && e.success !== false)) ?? on[0];
  };
  for (const s of given ? [] : root.steps) {
    if (s.kind !== "spawn") continue;
    const child = m.processes.find((x) => x.name === s.spawn!.process)!;
    const ways = (["join", "missing"] as const).flatMap((how) => {
      const r = through(s.id, how);
      return r ? [{ r, how }] : [];
    });
    if (!ways.length) {
      notes.push(`no route through ${s.id}: ${child.name}'s own steps go untested`);
      continue;
    }
    // its own ways, then those of the children it has itself
    const below = [...spawnsOf(m, child.name)].slice(1).flatMap((name) =>
      name === root.name || root.steps.some((y) => y.spawn?.process === name)
        ? []
        : childTargets(m.processes.find((y) => y.name === name)!).map((x) => ({
            ...x,
            target: { ...x.target, process: name },
          })),
    );
    for (const x of [...childTargets(child), ...below]) {
      // as the parent's own route goes, else with the values the child's way there needs from the parent
      const given = (x.target as Target).process ? {} : parentValues(s, child, x.target);
      const tries = ways.flatMap(({ r, how }, i) => {
        const name = `${x.name}${i ? "-elsewhere" : ""}`;
        return [
          { r, how, name, with: undefined },
          ...(Object.keys(given).length ? [{ r, how, name: `${name}-given`, with: given }] : []),
        ];
      });
      tries.forEach((t, i) => {
        routes.push({
          name: t.name,
          why: `${x.why}, on the route of \`${t.r.name}\`${t.with ? ` with ${JSON.stringify(t.with)}` : ""}`,
          hops: t.r.hops,
          end: t.r.end,
          child: {
            step: s.id,
            how: t.how,
            target: x.target,
            ...(t.with ? { given: t.with } : {}),
          },
          ...(i ? { insteadOf: tries.slice(0, i).map((y) => y.name) } : {}),
        });
      });
    }
  }
  // where one child short of the join does not lead on as the route goes, every child is
  for (const r of given ? [] : [...routes])
    if (!r.child && r.hops.some((h) => h.e.how === "missing"))
      routes.push({
        ...r,
        name: `${r.name}-none`,
        why: `${r.why}, with no child reaching the join`,
        none: true,
        insteadOf: [...(r.insteadOf ?? []), r.name],
      });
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
    const held = new Set<string>();
    /** The forms whose deadline passed on the way. */
    const expired = new Set<string>();
    const forms: Json = {};
    const files: Json = {};
    const visits: Record<string, number> = {};
    for (const prm of root.parameters ?? [])
      if (prm.example !== undefined) params[prm.name] = prm.example;
    for (const fake of m.roles.filter((x) => x.fake?.param && paramOf(root, x.fake.param)))
      params[fake.fake!.param!] = `$FIXTURES/${fake.fake!.at ?? ""}`.replace(/\/$/, "");
    const plan: PlanStep[] = [];
    const broken = false;
    let patched = false;
    let steered = false;
    for (const h of r.hops) {
      const s = stepOf(root, h.e.step)!;
      visits[s.id] = (visits[s.id] ?? 0) + 1;
      const ps: PlanStep = { step: s.id, event: h.e.event, how: h.e.how, visit: h.visit };
      plan.push(ps);
      const sent = h.e.how === "exhausted" ? h.e.loop!.event : h.e.event;
      const patch = !patched && sent === r.patchEvent ? r.patch?.[s.id] : undefined;
      if (patch) patched = true;
      if (h.e.how === "withdraw") {
        if (s.kind === "form") countAt(opened, askIdOf(s));
        // the cancel is open on each visit: the player would give this one on the first
        const id = withdrawIdOf(s);
        ps.answer = { request: h.visit > 1 ? `root/${s.id}/${h.visit}/${id}` : id, value: {} };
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
        const pf = patch;
        if (pf)
          witness(
            root,
            { ...patchOf(root, pf, "vars"), ...patchOf(root, pf, "params") },
            env,
            slot,
            params,
            notes,
            held,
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
          pf ? patchOf(root, pf, "answer", s) : undefined,
        );
        if (h.e.how === "deadline") expired.add(s.id);
        if (answer) {
          // by the form's name alone it would be given at the first opening, before the deadline passes
          if (expired.has(s.id)) answer.request = `root/${s.id}/${h.visit}/${id}`;
          ps.answer = answer;
          answers.push(answer);
          lastAnswer[id] ??= { event: h.e.event, visit: h.visit };
          // a later answer of the same person replaces what was held
          for (const k of Object.keys(slot))
            if (slot[k].obj === answer.value) {
              if (pf && `answer.${slot[k].key}` in pf) held.add(k);
              else held.delete(k);
            }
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
          row = malformedRow(root, s, s.outcomes![0].event, h.visit);
        else if (h.e.how === "failed")
          row = { fail: "The stand-in could not work on this generated path." };
        else {
          const ev = h.e.how === "exhausted" ? h.e.loop!.event : h.e.event;
          row = outcomeRow(root, s, ev, h.visit);
          if (patch) {
            const po = {
              ...patchOf(root, patch, "vars"),
              ...patchOf(root, patch, "outputs"),
            };
            row = { ...row, outputs: { ...(row.outputs ?? {}), ...po } };
          }
          returned(root, s, ev, h, row, env, slot);
          const o = (s.outcomes ?? []).find((x) => x.event === ev)!;
          for (const w of s.writes ?? []) {
            const c = cellOf(root, w);
            if (c?.kind === "file" && c.headings?.length && (o.requires ?? []).includes(w))
              files[w] = c.headings.map((x) => `\n## ${x}`);
            else if (c?.kind === "file" && (o.requires ?? []).includes(w)) {
              // no headings to look for: the first line of what the stand-in wrote
              const said = String(row.files?.[w] ?? "")
                .split("\n")
                .find((x) => x.trim() && !x.includes("{{"));
              if (said) files[w] = [said.trim()];
            }
          }
        }
        ps.row = row;
        list.push({ when: { path: r.name }, attempt: h.visit, ...row });
      } else if (s.kind === "decision") {
        const b = branchOf(s, h.e);
        const pw = patch
          ? { ...patchOf(root, patch, "vars"), ...patchOf(root, patch, "params") }
          : undefined;
        if (!r.asGiven)
          witness(
            root,
            { ...(h.use ?? b?.example ?? {}), ...(pw ?? {}) },
            env,
            slot,
            params,
            notes,
            held,
          );
      } else if (s.kind === "spawn") {
        // asked of the first children whose ends lead the way the route goes
        const asked: boolean = r.child?.step === s.id && r.child.how === h.e.how && !steered;
        const target = asked ? r.child?.target : undefined;
        steered ||= asked;
        ps.child = {
          goal: h.e.how === "exhausted" ? "join" : h.e.how,
          ends: s.spawn!.join.ends,
          ...(r.none ? { none: true } : {}),
          ...(target ? { target } : {}),
        };
        if (target) steerItem(m, s, target, env, decide);
        if (asked && r.child?.given) witness(root, r.child.given, env, slot, params, notes, held);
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
    json.answers = answers;
    if (broken) continue;
    // where the replay cannot say what a run does (children failing, or withdrawn at work), check.sh drops a path
    // that does not pass (logs/speculative.txt), never another
    const speculative = r.hops.some(
      (h) =>
        h.e.how === "childFailed" ||
        (h.e.how === "withdraw" && stepOf(root, h.e.step)?.kind === "spawn"),
    );
    paths.push({
      name: r.name,
      why: r.why,
      ...(r.insteadOf ? { insteadOf: r.insteadOf } : {}),
      ...(r.child
        ? {
            shows: {
              process: r.child.target.process ?? stepOf(root, r.child.step)!.spawn!.process,
              target: r.child.target,
            },
          }
        : {}),
      json,
      rows,
      plan,
      ...(speculative ? { speculative } : {}),
    });
  }
  return { paths, routes, notes: [...new Set(notes)] };
}

/** The most paths on which a form is asked again. */
const ASKED_AGAIN = 3;

/**
 * Kept paths taken once more, each person first leaving blank a text their answer needs (`require`): the form is
 * asked again and the same answer then goes on. As few paths as hold every such form of the root.
 */
export function askedAgain(root: Process, kept: GenPath[]): GenPath[] {
  const blankOf = (ps: PlanStep) => {
    const s = stepOf(root, ps.step);
    if (s?.kind !== "form" || ps.how !== "answer" || ps.visit !== 1 || !ps.answer?.value) return;
    const a = (s.answers ?? []).find((x) => x.event === ps.event && !x.declined);
    const free = (f: string) =>
      typeof ps.answer!.value[f] === "string" &&
      !(s.form!.fields ?? []).some((x) => x.name === f && x.enum);
    const k = (a?.require ?? []).find(free);
    return k ? { ...ps.answer, value: { ...ps.answer.value, [k]: " " } } : undefined;
  };
  const keyOf = (ps: PlanStep) => `${ps.step}:${ps.how}`;
  const out: GenPath[] = [];
  const done = new Set<string>();
  const able = kept.filter(
    (g) => !g.speculative && !g.plan.some((x) => x.how === "deadline" || x.how === "wait"),
  );
  while (out.length < ASKED_AGAIN) {
    const todo = (g: GenPath) =>
      new Set(g.plan.filter((x) => !done.has(keyOf(x)) && blankOf(x)).map(keyOf)).size;
    const best = able.reduce<GenPath | undefined>(
      (b, g) => (todo(g) > (b ? todo(b) : 0) ? g : b),
      undefined,
    );
    if (!best) break;
    const name = `${best.name}-asked-again`;
    const json: Json = structuredClone(best.json);
    const answers: Json[] = [...(best.json.answers ?? [])];
    const route: string[] = [...(json.route ?? [])];
    const steps: string[] = [];
    const visits: Json = {};
    for (const ps of best.plan) {
      const blank = done.has(keyOf(ps)) ? undefined : blankOf(ps);
      const at = answers.indexOf(ps.answer);
      const hop = route.indexOf(`${ps.step}:${ps.event}`);
      if (!blank || at < 0 || hop < 0) continue;
      done.add(keyOf(ps));
      steps.push(ps.step);
      answers.splice(at, 0, blank);
      route.splice(hop, 0, `${ps.step}:reask`);
      visits[ps.step] = best.plan.filter((x) => x.step === ps.step).length + 1;
      // what the form showed at its nth opening it shows one later, and at the first both times
      const s = stepOf(root, ps.step)!;
      const id = s.kind === "form" ? askIdOf(s) : "";
      const shown = Object.entries<Json>(json.forms ?? {})
        .map(([k, v]) => ({ k, v, n: Number(k.split("#")[1]) }))
        .filter((x) => x.k.startsWith(`${id}#`));
      for (const x of shown.sort((a, b) => b.n - a.n)) json.forms[`${id}#${x.n + 1}`] = x.v;
    }
    if (!steps.length) break;
    // the same way without the blanks holds these checks but for the visits
    best.json.visits = {
      ...(best.json.visits ?? {}),
      ...Object.fromEntries(steps.map((x) => [x, best.plan.filter((y) => y.step === x).length])),
    };
    json.answers = answers;
    json.route = route;
    json.visits = { ...(json.visits ?? {}), ...visits };
    const rows = JSON.parse(
      JSON.stringify(best.rows).replaceAll(
        `"path":${JSON.stringify(best.name)}`,
        `"path":${JSON.stringify(name)}`,
      ),
    );
    const { insteadOf: _, shows: __, ...rest } = best;
    out.push({
      ...rest,
      name,
      why: `${best.why}; asked again first (a needed answer left blank): ${steps.map((x) => `\`${x}\``).join(", ")}`,
      json,
      rows,
      speculative: true,
    });
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Fixtures

export function fixtures(m: Model): Record<string, string> {
  const out: Record<string, string> = {};
  const gits: string[] = [];
  const commits: Record<
    string,
    { repo?: string; branch?: string; message: string; files?: Record<string, string> }[]
  > = {};
  for (const r of m.roles) {
    const f = r.fake;
    if (!f) continue;
    for (const [path, text] of Object.entries(f.files ?? {})) out[path] = text;
    const own = [f.git ?? []].flat();
    gits.push(...own.filter((g) => !gits.includes(g)));
    for (const c of f.commits ?? []) if (own.length) listAt(commits, c.repo ?? own[0]).push(c);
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
        // without a branch of its own a commit follows the one before it
        if (c.branch) L.push(`git checkout -q -B ${JSON.stringify(c.branch)}`);
        for (const [named, text] of Object.entries(c.files ?? {})) {
          // paths are the repository's own; one that names its folder first, as the fake's `files` do, is the same file
          const path = named.startsWith(`${g}/`) ? named.slice(g.length + 1) : named;
          L.push(
            `mkdir -p "$(dirname ${JSON.stringify(path)})"`,
            `printf '%s' ${shq(text)} > ${JSON.stringify(path)}`,
          );
        }
        L.push(
          "git add -A",
          `GIT_AUTHOR_DATE=${date} GIT_COMMITTER_DATE=${date} $G commit -q --allow-empty -m ${shq(c.message)}`,
        );
      });
      // nobody works on a release bot's branch
      const last = (commits[g] ?? [])
        .map((c) => c.branch)
        .filter(Boolean)
        .at(-1);
      if (last && BOT.test(last)) L.push("git checkout -q main");
      // where a push goes: a bare repository beside the fixtures' own files
      L.push(
        `git clone -q --bare . "$OLDPWD_ROOT/.origin/${g}.git"`,
        `git remote add origin "$OLDPWD_ROOT/.origin/${g}.git"`,
        "git fetch -q origin",
        `cd "$OLDPWD_ROOT"`,
      );
    }
    L.splice(5, 0, 'OLDPWD_ROOT="$(pwd)"');
    out["setup.sh"] = `${L.join("\n")}\n`;
  }
  return out;
}

const BOT = /^(changeset-release|release-please)\b/;
const shq = (t: string) => `'${t.replace(/'/g, "'\\''")}'`;

const FAKE = `// A fake of an outside system's CLI: answers each call from <tool>.json (the first response whose
// "match", a regular expression, matches the arguments joined by spaces) and logs it to log.jsonl.
import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const tool = basename(fileURLToPath(import.meta.url), ".mjs");
const args = process.argv.slice(2);
const line = args.join(" ");
const { responses } = JSON.parse(readFileSync(join(here, tool + ".json"), "utf8"));
// flags the calls set (a label added, an issue closed) and later responses depend on ("when"/"unless"): one list for
// every fake, so what one system was told another answers by (a release merged, then its package in the registry)
const stateFile = join(here, "state.json");
let flags = []; try { flags = JSON.parse(readFileSync(stateFile, "utf8")); } catch {}
const used = (r) => "used:" + tool + ":" + responses.indexOf(r);
const hit = responses.find((r) => new RegExp(r.match).test(line) && (!r.when || flags.includes(r.when)) && (!r.unless || !flags.includes(r.unless)) && !(r.once && flags.includes(used(r))));
appendFileSync(join(here, "log.jsonl"), JSON.stringify({ tool, args, matched: hit ? hit.match : null }) + "\\n");
// an agent that doubts the tool asks its version, and looks for another when it gets none
if (!hit && /^(--version|version)$/.test(line)) { process.stdout.write(tool + " version 2.0.0\\n"); process.exit(0); }
if (!hit) { process.stderr.write(tool + ": unknown command: " + line + "\\n"); process.exit(1); }
// what a call sent is kept for later answers ("keep"); {{1}} is the match's first group, {{kept.x}} a kept text
const groups = new RegExp(hit.match).exec(line) ?? [];
const group = (t) => t.replace(/\\{\\{(\\d)\\}\\}/g, (_, i) => groups[i] ?? "");
// "merges": "<folder>:<branch>" merges that branch of a fake repository's origin into its main
if (hit.merges) {
  const [folder, ...rest] = group(hit.merges).split(":");
  const branch = rest.join(":");
  const git = (...a) => execFileSync("git", ["-C", join(here, "../.origin", folder + ".git"), "-c", "user.name=fixture", "-c", "user.email=fixture@example.org", ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  try {
    const tree = git("merge-tree", "--write-tree", "main", branch).split("\\n")[0];
    git("update-ref", "refs/heads/main", git("commit-tree", tree, "-p", "main", "-p", branch, "-m", "Merge " + branch));
    // a release bot keeps its pull request's branch on the new main
    for (const bot of git("for-each-ref", "--format=%(refname:short)", "refs/heads").split("\\n").filter((b) => b !== branch && /^(changeset-release|release-please)\\b/.test(b))) {
      const both = git("merge-tree", "--write-tree", bot, "main").split("\\n")[0];
      git("update-ref", "refs/heads/" + bot, git("commit-tree", both, "-p", bot, "-p", "main", "-m", "Refresh " + bot));
    }
  } catch { process.stderr.write(tool + ": the branch " + branch + " cannot be merged into main: it is not there, or it conflicts\\n"); process.exit(1); }
}
// a response marked "once" answers one call: the next call with the same arguments takes the next response
for (const f of [hit.sets, hit.once && used(hit)]) if (f && !flags.includes(f)) { flags.push(f); writeFileSync(stateFile, JSON.stringify(flags)); }
const keptFile = join(here, "kept.json");
let kept = {}; try { kept = JSON.parse(readFileSync(keptFile, "utf8")); } catch {}
if (hit.keep) {
  const after = (...names) => { const i = args.findIndex((a) => names.includes(a)); return i < 0 ? undefined : args[i + 1]; };
  const file = after("--body-file", "-F", "--file");
  let text = after("--body", "-b", "--message", "-m");
  if (text === undefined && file && file !== "-") { try { text = readFileSync(file, "utf8"); } catch {} }
  if (text === undefined && file === "-") text = readFileSync(0, "utf8");
  // labels are a set: calls add to it and take from it, several at once
  const all = (...names) => args.flatMap((a, i) => names.includes(a) ? (args[i + 1] ?? "").split(",") : names.some((n) => a.startsWith(n + "=")) ? a.slice(a.indexOf("=") + 1).split(",") : []).map((x) => x.trim()).filter(Boolean);
  const added = all("--add-label", "--label", "-l"), gone = all("--remove-label");
  const name = group(hit.keep), title = after("--title", "-t");
  if (text === undefined && title === undefined && added.length + gone.length) {
    const had = Array.isArray(kept[name]) ? kept[name] : [];
    kept[name] = [...new Set([...had.filter((x) => !gone.includes(x)), ...added])];
  } else kept[name] = text ?? title ?? after("--state") ?? line;
  writeFileSync(keptFile, JSON.stringify(kept));
}
// "add" puts an entry in a named list, which {{list.x}} shows, the entries separated by commas
const listFile = join(here, "lists.json");
let lists = {}; try { lists = JSON.parse(readFileSync(listFile, "utf8")); } catch {}
if (hit.add) {
  const to = group(hit.add.to), item = group(hit.add.item);
  if (!(lists[to] ??= []).includes(item)) lists[to].push(item);
  writeFileSync(listFile, JSON.stringify(lists));
}
if (hit.stdout) {
  const inJson = /^\\s*[[{]/.test(hit.stdout);
  // {{head.<folder>:<branch>}}: the commit last pushed to that branch of a fake repository, "" before any
  const head = (_, folder, branch) => { try { return execFileSync("git", ["-C", join(here, "../.origin", folder + ".git"), "rev-parse", "--verify", "-q", "refs/heads/" + branch], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return ""; } };
  const shown = (k) => Array.isArray(kept[k]) ? kept[k].join(", ") : kept[k] ?? "";
  // in JSON a set of labels is one entry each, {"name":"{{kept.x}}"} or "{{kept.x}}" standing for all of them
  const each = (whole, before, k, end) => Array.isArray(kept[k]) ? kept[k].map((x) => before + JSON.stringify(x) + end).join(",") : whole;
  const sets = (t) => inJson ? t.replace(/(\\{\\s*"name"\\s*:\\s*)"\\{\\{kept\\.([^}]+)\\}\\}"([^{}]*\\})/g, each).replace(/((?:\\[|,)\\s*)"\\{\\{kept\\.([^}]+)\\}\\}"(?=\\s*[\\],])()/g, (whole, before, k) => Array.isArray(kept[k]) ? before + kept[k].map((x) => JSON.stringify(x)).join(",") : whole) : t;
  const text = sets(group(hit.stdout)).replace(/\\{\\{list\\.([^}]+)\\}\\}/g, (_, k) => (lists[k] ?? []).join(",")).replace(/\\{\\{head\\.([^:}]+):([^}]+)\\}\\}/g, head).replace(/\\{\\{kept\\.([^}]+)\\}\\}/g, (_, k) => inJson ? JSON.stringify(shown(k)).slice(1, -1) : shown(k));
  process.stdout.write(text.endsWith("\\n") ? text : text + "\\n");
}
process.exit(hit.exit ?? 0);
`;

export type { Hop, Target };
export { kebab };
