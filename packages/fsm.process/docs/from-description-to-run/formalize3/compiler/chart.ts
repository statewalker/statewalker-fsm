// Model → process.json and process.fsm.json: composites from the phases, transitions routed through
// them, every leaf's events table, and each cell declared at the nearest common parent of its users.

import { stageOf } from "./acceptance.ts";
import { callSpecOf } from "./calls.ts";
import {
  alikeItems,
  bare,
  type Cancel,
  type Cell,
  camel,
  cellOf,
  cyclicOf,
  type Edge,
  ENGINE_EVENTS,
  edgesOf,
  entryStep,
  insidePhase,
  isProse,
  type Json,
  kebab,
  listAt,
  type Model,
  movesOf,
  type Outcome,
  type Process,
  paramOf,
  phaseOf,
  readsOf,
  type Step,
  stepOf,
  writesOf,
} from "./model.ts";
import { mustWritten } from "./routes.ts";

export const q = (s: string) => JSON.stringify(s);
export const askIdOf = (s: Step) => camel(s.id);
/** The form a step offers its process's cancel with. */
export const withdrawIdOf = (s: Step) => `withdraw${s.id}`;

/** "text ${cel} more" → a CEL string expression. */
export function templateToCel(t: string): string {
  const parts: string[] = [];
  let lit = "";
  let i = 0;
  while (i < t.length) {
    if (t[i] === "$" && t[i + 1] === "{") {
      let depth = 1;
      let j = i + 2;
      let quote: string | null = null;
      while (j < t.length && depth) {
        const c = t[j];
        if (quote) {
          if (c === "\\") j++;
          else if (c === quote) quote = null;
        } else if (c === '"' || c === "'") quote = c;
        else if (c === "{") depth++;
        else if (c === "}") depth--;
        j++;
      }
      if (lit) parts.push(q(lit));
      lit = "";
      parts.push(`string(${t.slice(i + 2, j - 1).trim()})`);
      i = j;
    } else {
      lit += t[i];
      i++;
    }
  }
  if (lit) parts.push(q(lit));
  return parts.join(" + ") || '""';
}

/** files["p"] → ("p" in files ? files["p"] : ""): an absent file is no key of `files` (reading it fails the rule). */
export const guardFiles = (x: string) =>
  x.replace(
    /(?<!"\s*in\s*)\bfiles\[\s*"([^"]+)"\s*\]/g,
    (_m, f) => `((${JSON.stringify(f)} in files) ? files[${JSON.stringify(f)}] : "")`,
  );

/** answer.<field> → forms.<id>.value.<field> */
export const answerCel = (s: Step, x: string) =>
  guardFiles(x).replace(/\banswer\.(\w+)/g, (_, f) => `forms.${askIdOf(s)}.value.${f}`);

/** A `set` whose expressions read only files that are there. */
const guarded = (set: Record<string, string>) =>
  Object.fromEntries(Object.entries(set).map(([k, v]) => [k, guardFiles(v)]));

const lit = (v: Json) => (typeof v === "string" ? q(v) : JSON.stringify(v));

/** The cells a step's expressions name (vars.x, files["p"]) beside its declared reads. */
export function scannedReads(p: Process, s: Step): string[] {
  const texts: string[] = [];
  const add = (x?: string | Record<string, Json>) => {
    if (typeof x === "string") texts.push(x);
    // what the compiler keeps for itself reads nothing for the step
    else
      for (const [k, v] of Object.entries(x ?? {}))
        if (typeof v === "string" && !cellOf(p, k)?.own) texts.push(v);
  };
  if (s.form) {
    add(s.form.message);
    add(s.form.defaults);
    for (const f of s.form.fields ?? []) add(f.description);
  }
  for (const a of s.answers ?? []) {
    add(a.when as string);
    add(a.set);
    add(a.reason);
  }
  for (const o of s.outcomes ?? []) {
    add(o.check);
    add(o.set);
    add(o.reason);
  }
  for (const b of s.branches ?? []) {
    add(b.when);
    add(b.set);
  }
  if (s.spawn) {
    add(s.spawn.forEach);
    add(s.spawn.itemKey);
    add(s.spawn.parameters);
    add(s.spawn.skipIf);
    add(s.spawn.join.set);
    add(s.spawn.missing?.set);
  }
  for (const f of s.files ?? []) {
    add(f.path);
    add(f.content);
    add(f.when);
  }
  add(s.set);
  for (const h of s.heard ?? []) {
    add(h.when);
    add(h.set);
    add(h.binds);
    add(h.reason);
  }
  add(s.deadline?.set);
  for (const f of Object.values(s.failures ?? {})) {
    add(f.set);
    add(f.reason);
  }
  for (const l of p.loops ?? []) if (l.step === s.id) add(l.exhausted.set);
  const out = new Set<string>();
  for (const t of texts) {
    for (const m of t.matchAll(/\bvars\.(\w+)/g)) if (cellOf(p, m[1])) out.add(m[1]);
    for (const m of t.matchAll(/\bfiles\[\s*"([^"]+)"\s*\]/g)) if (cellOf(p, m[1])) out.add(m[1]);
  }
  if (s.form?.display && cellOf(p, s.form.display)) out.add(s.form.display);
  for (const time of [s.deadline?.at, s.wait?.at]) if (time && cellOf(p, time)) out.add(time);
  return [...out];
}

/** All reads of a step: declared (optional ones marked) and scanned. */
export function allReads(p: Process, s: Step): { name: string; optional: boolean }[] {
  const out = readsOf(p, s);
  for (const r of scannedReads(p, s))
    if (!out.some((x) => x.name === r)) out.push({ name: r, optional: !!cellOf(p, r)?.own });
  for (const r of askedBefore(p, s))
    if (!out.some((x) => x.name === r)) out.push({ name: r, optional: true });
  return out;
}

/**
 * The cells a person's answer in this form set that the next form shows someone else, who sends it back here (a
 * question put to the requester): where this form's own message does not repeat them, the compiler adds them.
 */
export function askedBefore(p: Process, s: Step): string[] {
  if (s.kind !== "form") return [];
  const shown = (x: Step) => `${x.form?.message} ${JSON.stringify(x.form?.defaults ?? {})}`;
  const names = (x: Step, cell: string) =>
    new RegExp(`\\bvars\\.${cell}\\b`).test(shown(x)) || x.form?.display === cell;
  return (s.answers ?? [])
    .filter((a) => !a.declined)
    .flatMap((a) => {
      const to = stepOf(p, s.next[a.event] ?? "");
      if (to?.kind !== "form" || to === s || !Object.values(to.next).includes(s.id)) return [];
      return Object.entries(a.set ?? {})
        .filter(([cell, x]) => {
          const field = /\banswer\.(\w+)/.exec(x)?.[1];
          return (
            !!field &&
            !!a.require?.includes(field) &&
            cellOf(p, cell)?.schema?.type === "string" &&
            names(to, cell) &&
            !names(s, cell)
          );
        })
        .map(([cell]) => cell);
    });
}

/**
 * The steps that read a cell after a move that did not write it, before anything on the way writes it anew: what they
 * read is what the step the move leaves returned, accepted or not. The step itself is none of them.
 */
export function readersAfter(p: Process, s: Step, move: Edge, cell: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const on = (e: Edge) => {
    const to = e.to && !e.writes.includes(cell) ? entryStep(p, e.to) : undefined;
    if (!to || seen.has(to)) return;
    seen.add(to);
    const t = stepOf(p, to)!;
    if (t !== s && allReads(p, t).some((r) => r.name === cell)) out.push(to);
    for (const x of movesOf(p, t)) on(x);
  };
  on(move);
  return out;
}

const counter = (id: string) => `(has(vars.${id}) ? int(vars.${id}) : 0)`;

function nonBlank(p: Process, name: string, via: "outputs" | "vars"): string[] {
  const c = cellOf(p, name);
  if (!c) return [];
  if (c.kind === "file")
    return [
      `${q(name)} in files`,
      `files[${q(name)}] != ""`,
      ...(c.headings ?? []).map((h) => `hasHeading(files[${q(name)}], ${q(h)})`),
    ];
  const t = c.schema?.type;
  const acc = `${via}.${name}`;
  if (t === "string") return [`has(${acc})`, `trim(${acc}) != ""`];
  if (t === "array") return [`has(${acc})`, `size(${acc}) > 0`];
  return [`has(${acc})`];
}

function describeNeed(p: Process, name: string): string {
  const c = cellOf(p, name)!;
  if (c.kind === "file")
    return `${name}${c.headings?.length ? ` with ${c.headings.map((h) => `## ${h}`).join(", ")}` : ""}`;
  return `${name} (${c.schema?.enum ? `one of ${c.schema.enum.join(", ")}` : (c.schema?.type ?? "a value")})`;
}

/** An item's key in a child's name: a job key holds ASCII letters only, so a heading in another alphabet is numbered. */
const jobKeyOf = (key: string) =>
  key.includes("slug(")
    ? `(string(${key}).matches("^[A-Za-z0-9_.-]{1,80}$") ? string(${key}) : string(index + 1))`
    : `string(${key})`;

/** A calendar date as text: a day its month has, 29 February in leap years alone. */
const FOURTH = "0[48]|[2468][048]|[13579][26]";
const DATE = `^([0-9]{4}-((0[13578]|1[02])-(0[1-9]|[12][0-9]|3[01])|(0[469]|11)-(0[1-9]|[12][0-9]|30)|02-(0[1-9]|1[0-9]|2[0-8]))|([0-9]{2}(${FOURTH})|(00|${FOURTH})00)-02-29)$`;
const datesOf = (s: Step) => (s.form?.fields ?? []).filter((f) => f.format === "date");

/** The cell-less variable that keeps what an agent step last handed on, to tell whether a later round changed it. */
const sentOf = (s: Step, i = 0) => `sent${s.id}${i ? i + 1 : ""}`;
/** Whether some answer, verdict or outcome leads straight to the step with a reason: it is the one asked to change. */
function sentBackTo(p: Process, s: Step): boolean {
  return p.steps.some((t) =>
    [...(t.answers ?? []), ...(t.branches ?? []), ...(t.outcomes ?? [])].some(
      (a) => a.reason && t.next[a.event] && entryStep(p, t.next[a.event]) === s.id,
    ),
  );
}

/**
 * The files an outcome must have changed when the step is sent back with a reason: those it requires and the step
 * writes, where the step can be visited again. Data (JSON, a table) may rightly come out the same, and so may the
 * text of a step the run only passes again on its way from the one that was sent back: the engine shows it that
 * step's reason too.
 */
export function evidenceOf(p: Process, s: Step, o: Outcome): string[] {
  if (s.kind !== "agent" || !cyclicOf(p).has(s.id) || !sentBackTo(p, s)) return [];
  return (o.requires ?? []).filter((r) => {
    const c = cellOf(p, r);
    if (c?.kind !== "file" || !(s.writes ?? []).includes(r)) return false;
    const text = String(o.example?.[r] ?? c.example ?? "");
    return text ? isProse(text) : /\.md$/.test(r);
  });
}

/** What an outcome must have changed, each with the cell that keeps what the step last handed on. */
function keptOf(p: Process, s: Step, o: Outcome): { name: string; now: string; cell: string }[] {
  const list = listEvidenceOf(p, s, o);
  if (list) return [{ name: list, now: `outputs.${list}`, cell: sentOf(s) }];
  const all = [...new Set((s.outcomes ?? []).flatMap((x) => evidenceOf(p, s, x)))];
  const must = evidenceOf(p, s, o);
  if (!must.length) return [];
  // a document it writes only at times (an agreement, where there are several founders) may be the one to change
  const others = [...new Set((s.outcomes ?? []).flatMap((x) => x.requires ?? []))];
  const may = evidenceOf(p, s, { ...o, requires: s.writes ?? [] }).filter(
    (f) => !others.includes(f),
  );
  const names = [...all, ...may];
  return [...must, ...may].map((f) => ({
    name: f,
    now: must.includes(f) ? `files[${q(f)}]` : guardFiles(`files[${q(f)}]`),
    cell: sentOf(s, names.indexOf(f)),
  }));
}

/** The text of a list's last item a further round changes: its longest one in words that the check compares with none. */
export function wordsOf(list: Json, check = ""): { item: Json; key: string } | undefined {
  const item = Array.isArray(list) ? list.at(-1) : undefined;
  if (!item || typeof item !== "object") return;
  // `trim(s.question) == q` ties a text to another value; `t.heading == s.heading` only tells the items apart
  const tied = (k: string) => {
    const it = `\\w*\\(*\\w+\\.${k}\\b\\)*`;
    const rest = check.replace(new RegExp(`${it}\\s*[!=]=\\s*${it}`, "g"), "");
    return new RegExp(`${it}\\s*([!=]=|in\\b)|([!=]=|\\bin)\\s*${it}`).test(rest);
  };
  const key = Object.keys(item)
    .filter((k) => typeof item[k] === "string" && /\S \S/.test(item[k]) && !tied(k))
    .sort((a, b) => item[b].length - item[a].length)[0];
  return key ? { item, key } : undefined;
}

/**
 * The list an outcome must have changed when a person sent the step back with a reason, where no file shows it: a
 * drafted breakdown handed on as it was is no answer to "split the second one".
 */
export function listEvidenceOf(p: Process, s: Step, o: Outcome): string | undefined {
  if (s.kind !== "agent" || evidenceOf(p, s, o).length) return;
  const asked = p.steps.some(
    (t) =>
      t.kind === "form" &&
      (t.answers ?? []).some(
        (a) => a.reason && t.next[a.event] && entryStep(p, t.next[a.event]) === s.id,
      ),
  );
  if (!asked) return;
  return (o.requires ?? []).find((r) => {
    const c = cellOf(p, r);
    return c?.schema?.type === "array" && !!wordsOf(o.example?.[r] ?? c.example, o.check);
  });
}

/**
 * Where another step writes a file an agent must change when it is sent back (a person's own text, composed), what the
 * agent must change is the text now there: the process keeps it in a cell of the compiler's own, `sent<Agent>`.
 */
export function keepSent(p0: Process): Process {
  const p: Process = structuredClone(p0);
  for (const t of p.steps) {
    const docs = new Map(
      (t.outcomes ?? []).flatMap((o) =>
        listEvidenceOf(p, t, o) ? [] : keptOf(p, t, o).map((k) => [k.name, k] as const),
      ),
    );
    for (const { name, now, cell } of docs.values()) {
      const others = p.steps.filter(
        (s) =>
          s !== t && ((s.writes ?? []).includes(name) || s.files?.some((f) => f.path === name)),
      );
      if (!others.length) continue;
      listAt(p as Json, "cells").push({
        name: cell,
        kind: "var",
        own: true,
        schema: { type: "string" },
        description: `What ${name} last held: sent back, ${t.id} must change it.`,
      });
      for (const s of others)
        if (s.kind === "write") s.set = { ...(s.set ?? {}), [cell]: now };
        else for (const o of s.outcomes ?? []) o.set = { ...(o.set ?? {}), [cell]: now };
      for (const o of t.outcomes ?? [])
        if (keptOf(p, t, o).some((k) => k.name === name)) o.set = { ...(o.set ?? {}), [cell]: now };
    }
  }
  return p;
}

/** The value that says nothing, in CEL: undefined where a type has none a reader is safe with (an object's fields). */
const emptyOf = (c: Cell | undefined): string | undefined =>
  ({ string: '""', array: "[]", integer: "0", number: "0.0", boolean: "false" })[
    String(c?.schema?.type)
  ];
const STOPS = ["checkFailed", "failed", "timedOut"];

/**
 * The engine keeps the values of an answer it refused, so a step after an agent's last refused one would read them as
 * if they had been accepted. A step between puts back what was last accepted (kept in a cell of the compiler's own,
 * `accepted<Cell>`, where one may have been), else a value that says nothing. One step serves all that stop alike.
 */
export function keepAccepted(p0: Process): Process {
  const p: Process = structuredClone(p0);
  type Stop = { s: Step; ev: string };
  const groups = new Map<string, { to: string; phase?: string; stops: Stop[] }>();
  for (const s of p.steps)
    for (const e of s.kind === "agent" ? movesOf(p, s) : []) {
      if (!STOPS.includes(e.how) || !e.to) continue;
      const phase = (p.phases ?? []).find((x) => x.steps.includes(s.id))?.id;
      const key = s.failures?.[e.event] ? `${s.id}:${e.event}` : `${phase ?? ""}:${e.to}`;
      if (!groups.has(key)) groups.set(key, { to: e.to, phase, stops: [] });
      groups.get(key)!.stops.push({ s, ev: e.event });
    }
  const returned = (s: Step) =>
    s.kind === "agent" ? (s.writes ?? []).filter((w) => cellOf(p, w)?.kind === "var") : [];
  const reaches = (e: Edge, ids: Set<string>) => {
    const seen = new Set<string>();
    const todo = e.to ? [entryStep(p, e.to)!] : [];
    while (todo.length) {
      const x = todo.pop()!;
      if (ids.has(x)) return true;
      if (seen.has(x)) continue;
      seen.add(x);
      for (const y of movesOf(p, stepOf(p, x)!)) if (y.to) todo.push(entryStep(p, y.to)!);
    }
    return false;
  };
  // an outcome gives a cell where it needs or names it, or where none does
  const gives = (s: Step, o: Outcome, w: string) => {
    const uses = (x: Outcome) =>
      JSON.stringify([x.requires, x.check, x.set, x.example]).includes(w);
    return returned(s).includes(w) && (uses(o) || !(s.outcomes ?? []).some(uses));
  };
  // what the run gives its caller is read there
  const given = (w: string) =>
    !!cellOf(p, w)?.result || p.ends.some((e) => (e.outputs ?? []).includes(w));
  const kept = new Set<string>();
  const back: { stops: Stop[]; to: string; phase?: string; set: Record<string, string> }[] = [];
  for (const { stops, ...at } of groups.values()) {
    const cells = new Set(
      stops.flatMap(({ s, ev }) => {
        const e = movesOf(p, s).find((x) => x.event === ev && STOPS.includes(x.how))!;
        return returned(s).filter((w) => given(w) || readersAfter(p, s, e, w).length);
      }),
    );
    const ids = new Set(stops.map((x) => x.s.id));
    const set: Record<string, string> = {};
    for (const w of cells) {
      const before = p.steps.some((t) =>
        movesOf(p, t).some((e) => {
          const o = (t.outcomes ?? []).find((x) => e.how === "outcome" && x.event === e.event);
          return (e.writes.includes(w) || (!!o && gives(t, o, w))) && reaches(e, ids);
        }),
      );
      const none = emptyOf(cellOf(p, w));
      const cell = `accepted${w[0].toUpperCase()}${w.slice(1)}`;
      if (before) {
        kept.add(w);
        set[w] = `has(vars.${cell}) ? vars.${cell} : ${none ?? `vars.${w}`}`;
      } else if (none) set[w] = none;
    }
    if (Object.keys(set).length) back.push({ stops, ...at, set });
  }
  // what is accepted is kept as it is written: beside every `set` of the cell, and where an agent returns it
  for (const w of kept) {
    const cell = `accepted${w[0].toUpperCase()}${w.slice(1)}`;
    const c = cellOf(p, w)!;
    listAt(p as Json, "cells").push({
      name: cell,
      kind: "var",
      own: true,
      schema: c.schema,
      description: `The last accepted value of ${w}: the run keeps a refused answer's in ${w} itself.`,
    });
    const beside = (x: Json) => {
      if (!x || typeof x !== "object") return;
      if (x.set && typeof x.set === "object" && typeof x.set[w] === "string")
        x.set[cell] = x.set[w];
      for (const v of Object.values(x)) beside(v);
    };
    beside(p.steps);
    beside(p.loops ?? []);
    for (const s of p.steps)
      for (const o of s.outcomes ?? [])
        if (!(cell in (o.set ?? {})) && gives(s, o, w))
          o.set = {
            ...(o.set ?? {}),
            [cell]: (o.requires ?? []).includes(w)
              ? `outputs.${w}`
              : `has(outputs.${w}) ? outputs.${w} : (has(vars.${cell}) ? vars.${cell} : ${emptyOf(c) ?? `vars.${w}`})`,
          };
  }
  for (const { stops, to, phase, set } of back) {
    const told = stops[0].s.failures?.[stops[0].ev];
    if (told) {
      told.set = { ...set, ...(told.set ?? {}) };
      continue;
    }
    const base = `Stopped${to[0].toUpperCase()}${to.slice(1)}`;
    let id = base;
    for (let i = 2; stepOf(p, id) || phaseOf(p, id); i++) id = `${base}${i}`;
    const event = camel(id);
    p.steps.push({
      id,
      kind: "decision",
      src: `(engine) ${stops[0].s.src ?? stops[0].s.description}`,
      description: "Put back what was accepted before the agent stopped.",
      outcome: `${Object.keys(set).join(", ")}: known as last accepted, not as refused.`,
      reads: [],
      branches: [
        { event, description: "An agent stopped.", when: "true", set, reason: "state.reason" },
      ],
      next: { [event]: to },
    } as Step);
    (p.phases ?? []).find((x) => x.id === phase)?.steps.push(id);
    for (const { s, ev } of stops) s.next[ev] = id;
  }
  return p;
}

/** A rule list for a step, before loops. */
function rulesOf(m: Model, p: Process, s: Step): Json[] {
  const id = askIdOf(s);
  const rules: Json[] = [];
  if (s.kind === "form") {
    const f = s.form!;
    for (const a of (s.answers ?? []).filter((x) => !x.declined)) {
      const conds = [`forms.${id}.status == "answered"`];
      if (typeof a.when === "string") conds.push(`(${answerCel(s, a.when)})`);
      else if (a.when)
        for (const [k, v] of Object.entries(a.when))
          conds.push(
            Array.isArray(v)
              ? `forms.${id}.value.${k} in ${JSON.stringify(v)}`
              : `forms.${id}.value.${k} == ${lit(v)}`,
          );
      for (const r of a.require ?? []) {
        const field = (f.fields ?? []).find((x) => x.name === r);
        const required = f.kind === "questions" ? field?.required !== false : false;
        conds.push(
          required
            ? `trim(forms.${id}.value.${r}) != ""`
            : `has(forms.${id}.value.${r}) && trim(forms.${id}.value.${r}) != ""`,
        );
      }
      // the engine takes any text for a date: the rule asks again for one
      const dates = datesOf(s);
      for (const d of dates) {
        const v = `forms.${id}.value.${d.name}`;
        const is = `${v}.matches(${q(DATE)})`;
        conds.push(d.required === false ? `(!has(${v}) || ${v} == "" || ${is})` : is);
      }
      // a field the set or reason reads is present in the rule's own test, so the rules layer generates it
      const used = new Set<string>();
      for (const x of [a.reason, ...Object.values(a.set ?? {})])
        if (x)
          for (const mm of answerCel(s, x).matchAll(
            new RegExp(`forms\\.${id}\\.value\\.(\\w+)`, "g"),
          ))
            used.add(mm[1]);
      for (const fld of used) {
        const field = (f.fields ?? []).find((x) => x.name === fld);
        const required =
          f.kind === "questions"
            ? field?.required !== false
            : fld === "decision" || fld === "choice";
        if (required && !conds.some((c) => c.includes(`forms.${id}.value.${fld}`)))
          conds.push(`has(forms.${id}.value.${fld})`);
      }
      const rule: Json = { event: a.event, description: a.description, when: conds.join(" && ") };
      const asks = [
        ...(a.message
          ? [a.message]
          : a.require?.length
            ? [`Fill in ${a.require.join(", ")}: it may not be left blank.`]
            : typeof a.when === "string"
              ? [`This answer does not fit what is known so far: ${a.description}`]
              : []),
        ...(dates.length
          ? [`Write ${dates.map((d) => d.name).join(", ")} as a date: 2030-01-31.`]
          : []),
      ];
      if (asks.length) rule.message = asks.join(" ");
      if (a.reason) rule.reason = answerCel(s, a.reason);
      if (a.set)
        rule.set = Object.fromEntries(
          Object.entries(a.set).map(([k, v]) => [k, optionalField(s, answerCel(s, v))]),
        );
      rules.push(rule);
    }
    // the timer sends it, through no rule: what it sets is set by a step of its own (`settleDeadlines`)
    if (s.deadline)
      rules.push({
        event: s.deadline.event,
        description: s.deadline.description,
        when: `forms.${id}.status == "expired"`,
      });
    const declineCel = (x: string) =>
      answerCel(s, x.replace(/\banswer\.reason\b/g, `forms.${id}.reason`));
    for (const a of (s.answers ?? []).filter((x) => x.declined)) {
      const rule: Json = {
        event: a.event,
        description: a.description,
        when: `forms.${id}.status == "declined"`,
      };
      if (a.set)
        rule.set = Object.fromEntries(Object.entries(a.set).map(([k, v]) => [k, declineCel(v)]));
      if (a.reason) rule.reason = declineCel(a.reason);
      rules.push(rule);
    }
  } else if (s.kind === "agent") {
    for (const o of s.outcomes ?? []) {
      const conds = [`outputs.event == ${q(o.event)}`];
      // an empty list or text is a fair answer of a system
      for (const r of o.requires ?? [])
        conds.push(...(s.code ? [`has(outputs.${r})`] : nonBlank(p, r, "outputs")));
      if (o.check) conds.push(`(${guardFiles(o.check)})`);
      // an answer that changes nothing it was sent back for is no answer
      const kept = keptOf(p, s, o);
      if (kept.length)
        conds.push(
          `(state.reason == "" || ${kept.map((k) => `!has(vars.${k.cell}) || ${k.now} != vars.${k.cell}`).join(" || ")})`,
        );
      const rule: Json = { event: o.event, description: o.description, when: conds.join(" && ") };
      const needs = (o.requires ?? []).map((r) => describeNeed(p, r));
      rule.message =
        o.message ??
        `Return event ${o.event}${needs.length ? ` with ${needs.join(", ")}` : ""}${o.check ? `, so that ${o.check}` : ""}.`;
      // said first: when the file is not there, nothing the step's own message says is the reason
      const files = (o.requires ?? []).filter((r) => cellOf(p, r)?.kind === "file");
      if (files.length)
        rule.message = `First see that ${files.map((r) => describeNeed(p, r)).join(" and ")} ${files.length > 1 ? "are" : "is"} in your own working folder and not empty: a file written elsewhere, such as beside the material, is not seen. ${rule.message}`;
      if (kept.length)
        rule.message += ` Sent back, the step must change ${kept.map((k) => k.name).join(" or ")} where the reason asks.`;
      if (o.set || kept.length)
        rule.set = {
          ...guarded(o.set ?? {}),
          ...Object.fromEntries(kept.map((k) => [k.cell, k.now])),
        };
      if (o.reason) rule.reason = guardFiles(o.reason);
      rules.push(rule);
    }
  } else if (s.kind === "decision") {
    for (const b of s.branches ?? []) {
      const rule: Json = { event: b.event, description: b.description, when: guardFiles(b.when) };
      if (b.reason) rule.reason = guardFiles(b.reason);
      if (b.set)
        rule.set = Object.fromEntries(Object.entries(b.set).map(([k, v]) => [k, guardFiles(v)]));
      rules.push(rule);
    }
  } else if (s.kind === "spawn") {
    const sp = s.spawn!;
    const ends = JSON.stringify(sp.join.ends);
    // a join on every end the child can stop on tests only that each child is done
    const child = m.processes.find((x) => x.name === sp.process);
    const childEnds = child
      ? [
          ...new Set(
            child.steps.flatMap((cs) =>
              edgesOf(child, cs)
                .filter((e) => !e.to && !["failed", "childFailed"].includes(e.end ?? e.event))
                .map((e) => e.end ?? e.event),
            ),
          ),
        ]
      : [];
    const all = childEnds.length > 0 && childEnds.every((e) => sp.join.ends.includes(e));
    const join: Json = {
      event: sp.join.event,
      description: sp.join.description,
      when: all
        ? `children.all(c, c.status == "done")`
        : `children.all(c, c.status == "done" && c.end in ${ends})`,
    };
    if (sp.join.set)
      join.set = Object.fromEntries(
        Object.entries(sp.join.set).map(([k, v]) => [k, guardFiles(v)]),
      );
    rules.push(join);
    if (sp.missing) {
      // every child ends first, so one child stopping cancels no other child's work
      const miss: Json = {
        event: sp.missing.event,
        description: sp.missing.description,
        when: `children.all(c, c.status == "done") && children.exists(c, !(c.end in ${ends}))`,
      };
      if (sp.missing.set) miss.set = { ...sp.missing.set };
      rules.push(miss);
    }
  } else if (s.kind === "write") {
    const rule: Json = {
      event: s.event ?? "written",
      description:
        s.eventDescription ?? `The handler wrote ${(s.files ?? []).map((f) => f.path).join(", ")}.`,
      when: "true",
    };
    if (s.set)
      rule.set = Object.fromEntries(Object.entries(s.set).map(([k, v]) => [k, guardFiles(v)]));
    rules.push(rule);
  } else if (s.kind === "wait" && s.wait) {
    // the timer sends it: the rule only declares the event, and tells a pure wait from a deadline (short.ts)
    rules.push({ event: s.wait!.event, description: s.wait!.description, when: "false" });
  }
  // what the other storylines made true comes before what is asked here
  rules.unshift(
    ...(s.heard ?? []).map((h) => ({
      event: h.event,
      description: h.description,
      when: h.when,
      ...(h.reason ? { reason: h.reason } : {}),
      ...(h.set || h.binds ? { set: { ...h.set, ...h.binds } } : {}),
    })),
  );
  // bounded loops: the exhausted event, before the event it bounds, once the count reaches the bound
  for (const l of p.loops ?? []) {
    if (l.step !== s.id) continue;
    // every rule that sends it: a decline that goes round is a round too
    for (let at = rules.length - 1; at >= 0; at--) {
      const r = rules[at];
      if (r.event !== l.event) continue;
      const ex: Json = {
        event: l.exhausted.event,
        description: l.exhausted.description,
        when: `${r.when} && ${counter(l.id)} >= ${l.bound}`,
      };
      // the last answer is kept as any other: only the count stops
      if (l.exhausted.set || r.set)
        ex.set = {
          ...(r.set ?? {}),
          ...Object.fromEntries(
            Object.entries(l.exhausted.set ?? {}).map(([k, v]) => [k, guardFiles(v)]),
          ),
        };
      r.when = `${r.when} && ${counter(l.id)} < ${l.bound}`;
      r.set = { ...(r.set ?? {}), [l.id]: `${counter(l.id)} + 1` };
      rules.splice(at, 0, ex);
    }
  }
  if (s.withdraw) {
    rules.push({
      event: s.withdraw.event,
      description: s.withdraw.description,
      when: `forms.${withdrawIdOf(s)}.status == "answered"`,
      reason: `has(forms.${withdrawIdOf(s)}.value.reason) ? forms.${withdrawIdOf(s)}.value.reason : ""`,
    });
    // the engine asks a form again only when no form of the leaf is open, and the withdraw form stays open
    if (s.kind === "form" && !exhaustive(s))
      rules.push({
        event: "reask",
        description: "The answer was incomplete: the form is asked again.",
        when: `forms.${id}.status == "answered"`,
        reason: q(rules.find((r) => r.message)?.message ?? "The answer was not accepted."),
      });
  }
  return rules;
}

/** Whether every answer a form accepts satisfies one of its answers' rules. */
export function exhaustive(s: Step): boolean {
  const f = s.form!;
  if (datesOf(s).length) return false;
  const taken: Record<string, Set<string>> = {};
  for (const a of s.answers ?? []) {
    if (a.declined || a.require?.length || typeof a.when === "string") continue;
    const tests = Object.entries(a.when ?? {});
    if (!tests.length) return true;
    if (tests.length > 1) continue;
    const [name, v] = tests[0];
    taken[name] ??= new Set();
    for (const x of Array.isArray(v) ? v : [v]) taken[name].add(x);
    const all =
      f.kind === "approval"
        ? ["approve", "reject"]
        : f.kind === "choice"
          ? (f.options ?? []).map((o) => o.value)
          : (f.fields ?? []).find((x) => x.name === name && x.required !== false)?.enum;
    if (all?.every((x) => taken[name].has(x))) return true;
  }
  return false;
}

/** A form's optional field read in a `set`: blank when absent. */
function optionalField(s: Step, expr: string): string {
  const m = /^forms\.(\w+)\.value\.(\w+)$/.exec(expr.trim());
  if (!m || !s.form) return expr;
  const field = (s.form.fields ?? []).find((f) => f.name === m[2]);
  const required =
    s.form.kind === "questions"
      ? field?.required !== false
      : m[2] === "decision" || m[2] === "choice";
  return required ? expr : `has(${expr}) ? ${expr} : ""`;
}

/** Whether a step leads to this form with a reason its message does not show already (a cell set from the same). */
function toldWhy(p: Process, form: Step): boolean {
  const text = form.form?.message ?? "";
  if (/\bstate\.reason\b/.test(text)) return false;
  return p.steps.some((s) => {
    if (s.id === form.id) return false;
    const sent = [...(s.answers ?? []), ...(s.branches ?? []), ...(s.outcomes ?? [])];
    return sent.some((x) => {
      const to = s.next[x.event];
      if (!x.reason || !to || entryStep(p, to) !== form.id) return false;
      const named = [...x.reason.matchAll(/\b(answer|outputs|vars)\.(\w+)/g)].map((y) => y[0]);
      const cells = (y: string) => [
        ...(y.startsWith("answer.") ? [] : [y.slice(y.indexOf(".") + 1)]),
        ...Object.entries(x.set ?? {}).flatMap(([c, e]) => (e.includes(y) ? [c] : [])),
      ];
      const shown = (y: string) => cells(y).some((c) => new RegExp(`\\bvars\\.${c}\\b`).test(text));
      return !named.length || !named.every(shown);
    });
  });
}

function formAsk(m: Model, s: Step, why = false, before: string[] = []): Json {
  const f = s.form!;
  const ask: Json = { kind: f.kind };
  if (s.open) ask.declinable = false;
  if (s.role) ask.addressee = { roles: [s.role, ...(s.also ?? [])] };
  // the reason a step gives for opening the form (again): what was wrong with the last answer, a question
  ask.message = `${guardFiles(f.message)}${why ? '${state.reason != "" ? "\\n\\n" + state.reason : ""}' : ""}${before
    .map(
      (c) => `\${state.visit > 1 && has(vars.${c}) ? "\\n\\nAsked here before: " + vars.${c} : ""}`,
    )
    .join("")}`;
  if (f.kind === "questions") {
    const props: Json = {};
    const req: string[] = [];
    for (const x of f.fields ?? []) {
      const sc: Json = { type: x.type, description: x.description };
      for (const k of ["enum", "minLength", "maxLength", "minimum", "maximum", "format"] as const)
        if (x[k] !== undefined) sc[k] = x[k];
      if (x.type === "string" && x.required !== false && x.minLength === undefined && !x.enum)
        sc.minLength = 1;
      props[x.name] = sc;
      if (x.required !== false) req.push(x.name);
    }
    ask.schema = { type: "object", properties: props, required: req };
  }
  if (f.kind === "choice") {
    ask.options = f.options;
    // people say more than they choose ("mitigate: I have done the EU hosts"): the form takes those words too
    ask.schema = {
      type: "object",
      properties: {
        choice: { type: "string", title: "Choice", enum: f.options!.map((o) => o.value) },
        comment: { type: "string", title: "Comment", description: "Anything to add." },
      },
      required: ["choice"],
    };
  }
  if (f.defaults)
    ask.defaults = Object.fromEntries(
      Object.entries(f.defaults).map(([k, v]) => [k, guardFiles(v)]),
    );
  if (f.display) ask.display = { kind: "file", path: f.display };
  return ask;
}

/** The form that offers a cancel while a step waits: one optional reason, and no decline, so the offer stands. */
const withdrawAsk = (c: Cancel): Json => ({
  kind: "questions",
  declinable: false,
  addressee: { roles: [c.role] },
  message: c.message ?? `Answer this only to cancel: ${c.description}`,
  schema: {
    type: "object",
    properties: { reason: { type: "string", description: "Why, when there is a reason to give." } },
    required: [],
  },
});

export type Tree = { containerOf: Map<string, string>; items: Map<string, string[]> };

/** Which container (a phase id, or "" for the root) holds each step and phase, and each container's items in order. */
export function treeOf(p: Process): Tree {
  const containerOf = new Map<string, string>();
  for (const ph of p.phases ?? []) for (const x of ph.steps) containerOf.set(x, ph.id);
  const items = new Map<string, string[]>();
  const top = (x: string): string => (containerOf.get(x) ? top(containerOf.get(x)!) : x);
  const rootItems: string[] = [];
  const startTop = p.start ? top(p.start) : undefined;
  if (startTop) rootItems.push(startTop);
  for (const s of p.steps) {
    const t = top(s.id);
    if (!rootItems.includes(t)) rootItems.push(t);
  }
  items.set("", rootItems);
  for (const ph of p.phases ?? []) items.set(ph.id, [...ph.steps]);
  for (const x of [...p.steps.map((s) => s.id), ...(p.phases ?? []).map((ph) => ph.id)])
    if (!containerOf.has(x)) containerOf.set(x, "");
  return { containerOf, items };
}

const chainOf = (t: Tree, id: string): string[] => {
  const out: string[] = [];
  let c = t.containerOf.get(id);
  while (c !== undefined) {
    out.push(c);
    if (c === "") break;
    c = t.containerOf.get(c);
  }
  return out;
};
const inside = (t: Tree, id: string, container: string): boolean => {
  if (container === "") return true;
  let c = t.containerOf.get(id);
  while (c !== undefined && c !== "") {
    if (c === container) return true;
    c = t.containerOf.get(c);
  }
  return false;
};
const childToward = (t: Tree, container: string, id: string): string => {
  let x = id;
  while (t.containerOf.get(x) !== container) x = t.containerOf.get(x)!;
  return x;
};

/** Transitions per container; conflicts (one event leaving a phase for two places) are problems. */
export function transitionsOf(
  p: Process,
  t: Tree,
  problems: string[],
): Map<string, [string, string, string][]> {
  const out = new Map<string, [string, string, string][]>();
  const keyed = new Map<string, string>();
  const emit = (c: string, tr: [string, string, string]) => {
    const k = `${c}|${tr[0]}|${tr[1]}`;
    const prev = keyed.get(k);
    if (prev !== undefined) {
      if (prev !== tr[2])
        problems.push(
          `${p.name}/${c || p.name}: ${tr[0]} sends ${tr[1]} to both ${prev || "the end"} and ${tr[2] || "the end"}: events leaving a phase must have one target (rename one)`,
        );
      return;
    }
    keyed.set(k, tr[2]);
    if (!out.has(c)) out.set(c, []);
    out.get(c)!.push(tr);
  };
  for (const [c, items] of t.items) {
    const first = c === "" ? (p.start ?? items[0]) : items[0];
    emit(c, ["", "*", c === "" ? childToward(t, "", p.start ?? items[0]) : first]);
  }
  for (const s of p.steps) {
    for (const e of edgesOf(p, s)) {
      const chain = chainOf(t, s.id);
      if (!e.to) {
        for (const c of chain) emit(c, [childToward(t, c, s.id), e.end ?? e.event, ""]);
        continue;
      }
      for (const c of chain) {
        const from = childToward(t, c, s.id);
        if (inside(t, e.to, c) && e.to !== c) {
          emit(c, [from, e.event, childToward(t, c, e.to)]);
          break;
        }
        emit(c, [from, e.event, ""]);
      }
    }
  }
  return out;
}

const tierOf = (m: Model, p: Process, s: Step, t: Tree) => {
  const role = m.roles.find((r) => r.id === s.role);
  let phaseTier: string | undefined, phaseEffort: string | undefined;
  for (let c = t.containerOf.get(s.id); c; c = t.containerOf.get(c)) {
    const ph = phaseOf(p, c);
    phaseTier ??= ph?.tier;
    phaseEffort ??= ph?.effort;
  }
  return {
    tier: s.tier ?? phaseTier ?? p.tier ?? role?.tier ?? "normal",
    effort: s.effort ?? phaseEffort ?? p.effort ?? role?.effort ?? "medium",
  };
};

export function toolsOf(p: Process, s: Step): string[] {
  const reads = allReads(p, s);
  const fileReads = reads.some((r) => cellOf(p, r.name)?.kind === "file");
  const fileWrites = (s.writes ?? []).some((w) => cellOf(p, w)?.kind === "file");
  const want = new Set<string>([
    "read_data",
    ...(fileReads || fileWrites ? ["Read"] : []),
    ...(fileWrites ? ["Write"] : []),
    ...(s.tools ?? []),
    ...(s.ask ? ["ask"] : []),
  ]);
  const order = [
    "read_data",
    "Read",
    "Write",
    "Edit",
    "Bash",
    "Grep",
    "Glob",
    "Skill",
    "WebFetch",
    "ask",
  ];
  return order.filter((x) => want.has(x));
}

const varSpec = (c: Cell, extra: Json = {}): Json => ({
  name: c.name,
  description: c.description,
  ...(c.schema ? { schema: c.schema } : {}),
  ...extra,
});
const fileSpec = (c: Cell, extra: Json = {}): Json => ({
  path: c.name,
  description: c.description,
  ...extra,
});
const specs = (p: Process, names: string[], extra: (n: string) => Json): Json => {
  const files: Json[] = [];
  const variables: Json[] = [];
  for (const n of names) {
    const c = cellOf(p, n);
    if (!c) continue;
    if (c.kind === "file") files.push(fileSpec(c, extra(n)));
    else variables.push(varSpec(c, extra(n)));
  }
  const o: Json = {};
  if (files.length) o.files = files;
  if (variables.length) o.variables = variables;
  return Object.keys(o).length ? o : undefined;
};

/** The chart and manifest of one process. */
export function compileProcess(
  m: Model,
  p: Process,
  problems: string[],
): { manifest: Json; chart: Json } {
  const t = treeOf(p);
  const trans = transitionsOf(p, t, problems);
  const must = mustWritten(p);
  // users of each cell, in route order (for `creates`)
  const order = routeOrder(p);
  const users = new Map<string, Set<string>>();
  const writers = new Map<string, string[]>();
  const leafReads = new Map<string, { name: string; optional: boolean }[]>();
  const leafWrites = new Map<string, string[]>();
  for (const s of p.steps) {
    const r = allReads(p, s);
    const w = writesOf(p, s);
    leafReads.set(s.id, r);
    leafWrites.set(s.id, w);
    for (const x of [...r.map((y) => y.name), ...w]) {
      if (!users.has(x)) users.set(x, new Set());
      users.get(x)!.add(s.id);
    }
    for (const x of w) {
      if (!writers.has(x)) writers.set(x, []);
      writers.get(x)!.push(s.id);
    }
  }
  const creator = new Map<string, string>();
  for (const [c, ws] of writers)
    creator.set(c, [...ws].sort((a, b) => order.indexOf(a) - order.indexOf(b))[0]);
  // the nearest common container of a cell's users
  const nca = (ids: string[]): string => {
    const chains = ids.map((id) => chainOf(t, id));
    for (const c of chains[0]) if (chains.every((ch) => ch.includes(c))) return c;
    return "";
  };
  const scope = new Map<string, string | undefined>(); // undefined: local to one leaf
  for (const [c, us] of users) scope.set(c, us.size > 1 ? nca([...us]) : undefined);
  const results = [...resultsOf(p)];

  const leafJson = (s: Step): Json => {
    const j: Json = {
      key: s.id,
      description: s.description,
      outcome: s.outcome,
      ...stageOf(m, p, s),
    };
    const who = [...new Set([s.role, ...(s.also ?? []), s.withdraw?.role].filter(Boolean))];
    if (who.length) j.roles = who;
    const reads = leafReads.get(s.id)!.filter((r) => cellOf(p, r.name));
    const inputs =
      specs(
        p,
        reads.map((r) => r.name),
        (n) => ({ ...(must.get(s.id)?.has(n) ? {} : { required: false }) }),
      ) ?? {};
    // start parameters a step reads are its inputs too (a parameter is a variable of the run): an agent is shown them
    for (const r of s.reads ?? []) {
      const prm = paramOf(p, bare(r));
      if (!prm || cellOf(p, prm.name)) continue;
      listAt<Json>(inputs, "variables").push({
        name: prm.name,
        description: prm.description,
        ...(prm.default === undefined ? {} : { required: false }),
      });
    }
    const isAgent = s.kind === "agent";
    let outNames = leafWrites.get(s.id)!;
    if (isAgent) outNames = outNames.filter((n) => (s.writes ?? []).includes(n)); // an agent's set targets stay undeclared (A2)
    const outputs =
      specs(p, outNames, (n) => ({
        required: false,
        ...(creator.get(n) === s.id ? { creates: true } : {}),
      })) ?? {};
    if (Object.keys(inputs).length) j.inputs = inputs;
    if (isAgent) {
      const evs = (s.outcomes ?? []).map((o) => o.event);
      outputs.variables = [
        {
          name: "event",
          description: (s.outcomes ?? []).map((o) => `${o.event}: ${o.description}`).join(" "),
          schema: { type: "string", enum: evs },
          required: false,
        },
        ...(outputs.variables ?? []),
      ];
      const { tier, effort } = tierOf(m, p, s, t);
      j.agent = s.code ? { call: callSpecOf(s) } : { tools: toolsOf(p, s), tier, effort };
      if (s.timeout) j.timeout = s.timeout;
    }
    // a sleeping child learns its own parameters
    for (const x of new Set((s.heard ?? []).flatMap((h) => Object.keys(h.binds ?? {})))) {
      const prm = paramOf(p, x)!;
      listAt<Json>(outputs, "variables").push({
        name: x,
        description: prm.description,
        schema: prm.schema,
        required: false,
      });
    }
    if (Object.keys(outputs).length) j.outputs = outputs;
    if (s.kind === "form") {
      j.asks = { [askIdOf(s)]: formAsk(m, s, toldWhy(p, s), askedBefore(p, s)) };
      if (s.deadline?.after) j.after = { [s.deadline.after]: s.deadline.event };
      if (s.deadline?.at) j.at = { [s.deadline.at]: s.deadline.event };
    }
    if (s.wait?.after) j.after = { [s.wait.after]: s.wait.event };
    if (s.wait?.at) j.at = { [s.wait.at]: s.wait.event };
    if (s.withdraw) j.asks = { ...(j.asks ?? {}), [withdrawIdOf(s)]: withdrawAsk(s.withdraw) };
    if (s.kind === "spawn") {
      const sp = s.spawn!;
      const alike = alikeItems(m, p, s);
      j.spawns = [sp.process];
      j.spawn = {
        forEach: guardFiles(sp.forEach),
        // items that read alike get keys of their own, unless one would then write over the other's result: that is
        // a finding, and the run stops rather than lose it
        key: [
          `${q(kebab(sp.process) + "-")} + ${jobKeyOf(guardFiles(sp.itemKey))}`,
          ...(alike && !alike.path ? ['"-" + string(index + 1)'] : []),
          '"-v" + string(state.visit)',
        ].join(" + "),
        process: sp.process,
        parameters: Object.fromEntries(
          Object.entries(sp.parameters ?? {}).map(([k, v]) => [k, guardFiles(v)]),
        ),
      };
      if (sp.skipIf) j.spawn.skipIf = guardFiles(sp.skipIf);
      if (sp.into) j.spawn.into = sp.into;
    }
    if (s.kind === "write")
      j.write = (s.files ?? []).map((f) => ({
        path: f.path.includes("${") ? templateToCel(f.path) : q(f.path),
        content: guardFiles(templateToCel(f.content)),
        ...(f.when ? { when: guardFiles(f.when) } : {}),
        ...(f.shared ? { shared: true } : {}),
      }));
    j.events = rulesOf(m, p, s);
    if (isAgent && !s.code) j.rounds = { max: s.rounds ?? 3, onExhausted: "checkFailed" };
    return j;
  };

  const composite = (c: string): Json => {
    const ph = c ? phaseOf(p, c)! : undefined;
    const j: Json = ph
      ? { key: ph.id, description: ph.description, outcome: ph.outcome, ...stageOf(m, p, ph) }
      : { key: p.name, description: p.description, outcome: p.outcome, ...stageOf(m, p, p) };
    if (!ph)
      j.roles = [
        ...new Set(
          m.roles
            .filter(
              (r) =>
                p.steps.some((s) => [s.role, ...(s.also ?? []), s.withdraw?.role].includes(r.id)) ||
                r.starts,
            )
            .map((r) => r.id),
        ),
      ];
    // what the phase's outcome says it leaves: a cell written inside, named there, is its output
    const told = ph
      ? [...users]
          .filter(
            ([cell, us]) =>
              ph.outcome.split(/[^\w.-]+/).some((w) => w.replace(/\.$/, "") === cell) &&
              [...us].some((u) => inside(t, u, ph.id) && leafWrites.get(u)!.includes(cell)),
          )
          .map(([cell]) => cell)
      : [];
    const declared = (p.cells ?? []).filter(
      (x) =>
        scope.get(x.name) === c &&
        users.has(x.name) &&
        !(c === "" && results.includes(x.name)) &&
        !told.includes(x.name),
    );
    const cells = specs(
      p,
      declared.map((x) => x.name),
      () => ({}),
    );
    if (cells) j.cells = cells;
    if (ph) {
      // what crosses the phase: read inside and written outside (inputs), written inside and read outside (outputs)
      const inPh = (id: string) => inside(t, id, ph.id);
      const ins: string[] = [];
      const outs: string[] = [];
      for (const [cell, us] of users) {
        const inner = [...us].filter(inPh);
        const outer = [...us].filter((u) => !inPh(u));
        if (!inner.length || (!outer.length && !results.includes(cell))) continue;
        if (
          inner.some((u) => leafReads.get(u)!.some((r) => r.name === cell)) &&
          outer.some((u) => leafWrites.get(u)!.includes(cell))
        )
          ins.push(cell);
        if (
          inner.some((u) => leafWrites.get(u)!.includes(cell)) &&
          (results.includes(cell) ||
            outer.some((u) => leafReads.get(u)!.some((r) => r.name === cell)))
        )
          outs.push(cell);
      }
      outs.push(...told.filter((x) => !outs.includes(x)));
      const i = specs(p, ins, () => ({ required: false }));
      const o = specs(p, outs, () => ({ required: false }));
      if (i) j.inputs = i;
      if (o) j.outputs = o;
    } else {
      const o = specs(
        p,
        results.filter((r) => users.has(r)),
        () => ({ required: false }),
      );
      if (o) j.outputs = o;
      if (p.constants) j.constants = p.constants;
    }
    const starts = (p.handlers ?? []).filter((h) => h.state === (ph?.id ?? p.name));
    if (starts.length) {
      j.spawns = starts.flatMap((h) => h.spawns);
      // what the handler hands to them: the start parameters it names
      const names = starts.flatMap((h) =>
        [...h.code.matchAll(/ctx\.variables\.(\w+)/g)].map((x) => x[1]),
      );
      for (const x of new Set(names)) {
        const prm = paramOf(p, x);
        if (!prm || (j.inputs?.variables ?? []).some((y: Json) => y.name === x)) continue;
        j.inputs ??= {};
        listAt<Json>(j.inputs, "variables").push({ name: x, description: prm.description });
      }
    }
    j.transitions = trans.get(c) ?? [];
    j.states = (t.items.get(c) ?? []).map((x) =>
      stepOf(p, x) ? leafJson(stepOf(p, x)!) : composite(x),
    );
    return j;
  };

  const chart = composite("");
  // what each end means to whoever starts the process: with the goal and the criteria, its contract
  chart.ends = (p.ends ?? []).map((e) => ({
    event: e.event,
    description: e.description,
    success: e.success !== false,
  }));
  const props: Json = {};
  const required: string[] = [];
  for (const prm of p.parameters ?? []) {
    props[prm.name] = {
      ...prm.schema,
      description: prm.description,
      ...(prm.default !== undefined ? { default: prm.default } : {}),
    };
    if (prm.default === undefined) required.push(prm.name);
  }
  const manifest: Json = {
    name: p.name,
    version: 1,
    description: p.description,
    parameters: { type: "object", properties: props, ...(required.length ? { required } : {}) },
  };
  const exportsShared: Json[] = [];
  for (const s of p.steps)
    for (const f of s.files ?? [])
      if (f.shared) {
        const path = f.path.replace(/\$\{[^}]*\}/g, "*");
        if (!exportsShared.some((x) => x.path === path))
          exportsShared.push({
            path,
            description: f.description ?? holdsWhat(p, f.content) ?? s.outcome,
          });
      }
  if (exportsShared.length) manifest.exports = { shared: exportsShared };
  return { manifest, chart };
}

/** What a composed file holds, from the cells its template names. */
function holdsWhat(p: Process, content: string): string | undefined {
  const named = [...content.matchAll(/\bvars\.(\w+)|\bfiles\["([^"]+)"\]/g)].map(
    (x) => x[1] ?? x[2],
  );
  const said = [...new Set(named)].map((x) => cellOf(p, x)?.description).filter(Boolean);
  return said.length ? said.join(" ") : undefined;
}

/** Steps in breadth-first order from the start (unreached ones last, in model order). */
export function routeOrder(p: Process): string[] {
  const out: string[] = [];
  const first = entryStep(p, p.start ?? p.steps[0].id);
  const todo = first ? [first] : [];
  while (todo.length) {
    const x = todo.shift()!;
    if (out.includes(x)) continue;
    out.push(x);
    const s = stepOf(p, x);
    if (s)
      for (const e of edgesOf(p, s)) {
        const n = e.to ? entryStep(p, e.to) : undefined;
        if (n && !out.includes(n)) todo.push(n);
      }
  }
  for (const s of p.steps) if (!out.includes(s.id)) out.push(s.id);
  return out;
}

export type { Edge };
export { bare, ENGINE_EVENTS, paramOf };

/** The cells a process gives back: those marked as results, and those its ends name. */
const resultsOf = (p: Process) => {
  const given = new Set((p.ends ?? []).flatMap((e) => e.outputs ?? []));
  return new Set((p.cells ?? []).filter((c) => c.result || given.has(c.name)).map((c) => c.name));
};

/** A phase whose own steps go round (draft, ask, draft again): a stage of the source, whatever crosses it. */
export function holdsLoop(p: Process, phase: string): boolean {
  const mine = p.steps.filter((s) => insidePhase(p, s.id, phase)).map((s) => s.id);
  const start = entryStep(p, phase);
  const after = (id: string) =>
    Object.values(stepOf(p, id)?.next ?? {})
      .map((to) => (to === phase ? start! : phaseOf(p, to) ? entryStep(p, to)! : to))
      .filter((to) => mine.includes(to));
  return mine.some((from) => {
    const seen = new Set<string>();
    const todo = after(from);
    while (todo.length) {
      const x = todo.pop()!;
      if (x === from) return true;
      if (seen.has(x)) continue;
      seen.add(x);
      todo.push(...after(x));
    }
    return false;
  });
}

/**
 * Phases kept only where they group by shared data (the validator's D5): a phase whose steps share no cell
 * scoped at it, or whose contract (cells read from outside plus written up, at least 4) is more than twice the
 * cells it shares, is dissolved into its parent, and a `next` naming it names its first step instead.
 */
export function prunePhases(p0: Process): { p: Process; dropped: string[] } {
  let p: Process = structuredClone(p0);
  const dropped: string[] = [];
  const given = resultsOf(p0);
  for (let round = 0; round < 20; round++) {
    const t = treeOf(p);
    const users = new Map<string, Set<string>>();
    const reads = new Map<string, Set<string>>();
    const writes = new Map<string, Set<string>>();
    for (const s of p.steps) {
      const r = allReads(p, s).map((x) => x.name);
      const w = writesOf(p, s);
      for (const x of [...r, ...w]) {
        if (!users.has(x)) users.set(x, new Set());
        users.get(x)!.add(s.id);
      }
      reads.set(s.id, new Set(r));
      writes.set(s.id, new Set(w));
    }
    let worst: { id: string; why: string } | undefined;
    for (const ph of p.phases ?? []) {
      if (ph.kept) continue;
      const inPh = (id: string) => inside(t, id, ph.id);
      let shared = 0,
        contract = 0;
      for (const [cell, us] of users) {
        const inner = [...us].filter(inPh);
        const outer = [...us].filter((u) => !inPh(u));
        // a start parameter comes from outside whoever reads it
        if (inner.length && paramOf(p, cell) && !cellOf(p, cell)) {
          contract++;
          continue;
        }
        // a cell made inside and handed on is the phase's result: hidden data too, as the validator counts it
        const made =
          inner.some((u) => writes.get(u)!.has(cell)) &&
          (given.has(cell) || outer.some((u) => reads.get(u)!.has(cell)));
        if (made || (inner.length >= 2 && !outer.length)) {
          shared++;
          continue;
        }
        if (!inner.length || !outer.length) continue;
        if (
          inner.some((u) => reads.get(u)!.has(cell)) &&
          outer.some((u) => writes.get(u)!.has(cell))
        )
          contract++;
      }
      if (shared === 0) {
        worst = { id: ph.id, why: `its steps share no cell of their own (${contract} cross it)` };
        break;
      }
      if (contract >= 4 && contract > 2 * shared && !holdsLoop(p, ph.id)) {
        worst = { id: ph.id, why: `it shares ${shared} cell(s) inside while ${contract} cross it` };
        break;
      }
    }
    if (!worst) break;
    const ph = phaseOf(p, worst.id)!;
    const entry = entryStep(p, ph.id)!;
    p = structuredClone(p);
    p.phases = (p.phases ?? [])
      .filter((x) => x.id !== ph.id)
      .map((x) => ({ ...x, steps: x.steps.flatMap((y) => (y === ph.id ? ph.steps : [y])) }));
    for (const s of p.steps)
      for (const [ev, to] of Object.entries(s.next)) if (to === ph.id) s.next[ev] = entry;
    if (p.start === ph.id) p.start = entry;
    dropped.push(
      `PHASE   ${p.name}/${ph.id}: dissolved into its parent: ${worst.why} (a composite groups states that share cells)`,
    );
  }
  return { p, dropped };
}
