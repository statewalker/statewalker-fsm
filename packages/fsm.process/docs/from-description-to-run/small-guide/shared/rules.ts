// What follows from the plan and the records of a case. Pure functions, no agent, no clock of their own: the processes,
// the lead's page and the tests all use these. Copied into lib/ of every process (../../../interwoven/parallel/kit/library.mjs).

// biome-ignore lint/suspicious/noExplicitAny: plans and records are plain JSON
type Json = any;

/** The records of a case: one shared file each, a map from id to what is known. */
export const FILES = ["plan", "cast", "inbox", "facts", "lines", "owed", "post", "drafts", "desk"];
export type Records = Record<string, Record<string, Json>>;

const UNITS: Record<string, number> = { m: 6e4, h: 36e5, d: 864e5, w: 6048e5 };
export const ms = (s: string) => {
  const m = /^(\d+(?:\.\d+)?)\s*(m|h|d|w)$/.exec(s);
  if (!m) throw new Error(`not a length of time: ${s}`);
  return Number(m[1]) * UNITS[m[2]];
};
/** A day without a time begins at nine: nobody is written to at midnight. */
export const dateAt = (s: string) => Date.parse(/^\d{4}-\d\d-\d\d$/.test(s) ? `${s}T09:00:00Z` : s);
export const holders = (r: Records, role: string): string[] =>
  Object.keys(r.cast).filter((p) => r.cast[p].roles.includes(role));
export const planOf = (r: Records): Json => r.plan.it;
export const lineOf = (plan: Json, id: string) => plan.storylines.find((l: Json) => l.id === id);
export const stageOf = (plan: Json, line: string, id: string) =>
  lineOf(plan, line)?.stages.find((s: Json) => s.id === id);
export const factOf = (plan: Json, id: string) => plan.facts.find((f: Json) => f.id === id);

/** What is known of a fact. After `since` (the message that moved the storyline back) only later words count for a fact
 *  that can be said again. */
function known(r: Records, id: string, since: number, person?: string) {
  const f = r.facts[person ? `${id}/${person}` : id];
  if (!f || f.gone) return;
  return factOf(planOf(r), id)?.again && f.n < since ? undefined : f;
}
const anyOf = (r: Records, id: string, since: number) =>
  factOf(planOf(r), id)?.each
    ? Object.keys(r.cast)
        .map((p) => known(r, id, since, p))
        .find(Boolean)
    : known(r, id, since);

/** Whether a condition of the plan holds. `reached` is asked for every point in time, so that a trigger wakes then. */
export function holds(c: Json, r: Records, reached: (t: number) => boolean, since = 0): boolean {
  if (c === undefined) return true;
  if (typeof c === "string") return !!anyOf(r, c, since);
  if (c.all) return c.all.map((x: Json) => holds(x, r, reached, since)).every(Boolean);
  if (c.any) return c.any.map((x: Json) => holds(x, r, reached, since)).some(Boolean);
  if (c.not) return !holds(c.not, r, reached, since);
  if (c.each) {
    const who = holders(r, c.of);
    return who.length > 0 && who.every((p) => known(r, c.each, since, p));
  }
  if (c.is) return anyOf(r, c.is[0], since)?.value === c.is[1];
  if (c.over) return r.lines[c.over]?.is === "over";
  if (c.time) {
    // The last day named is the day, also after going back.
    const f = anyOf(r, c.time, 0);
    if (!f) return false;
    const at = factOf(planOf(r), c.time).kind === "date" ? dateAt(f.value) : f.at;
    return reached(at + (c.plus ? ms(c.plus) : 0) - (c.minus ? ms(c.minus) : 0));
  }
  throw new Error(`not a condition: ${JSON.stringify(c)}`);
}
/** The facts a condition speaks of. */
export function factsIn(c: Json): string[] {
  if (c === undefined) return [];
  if (typeof c === "string") return [c];
  if (c.all || c.any) return (c.all ?? c.any).flatMap(factsIn);
  if (c.not) return factsIn(c.not);
  return [c.each ?? c.is?.[0] ?? c.time].filter(Boolean);
}

// ---- owed

/** Whether something is still owed: a stage's question while the stage lasts and has no answer, a promise until it is kept. */
export function isOwed(r: Records, id: string): boolean {
  const o = r.owed[id];
  if (!o || o.done) return false;
  if (!o.line) return true;
  const l = r.lines[o.line];
  if (l?.visit !== o.visit || l.is !== "open") return false;
  const until = stageOf(planOf(r), o.line, l.stage)?.until;
  const mine = factsIn(until).filter((f) => factOf(planOf(r), f)?.each);
  // Who has said their part owes nothing more, though others may.
  return !(mine.length && mine.every((f) => known(r, f, l.since, o.who)));
}
/** When it is late: counted from the moment it was asked, or back from a date. */
export function dueAt(r: Records, id: string): number | undefined {
  const o = r.owed[id];
  if (o.due !== undefined) return o.due;
  if (o.asked === undefined) return;
  const after = o.after ? o.asked + ms(o.after) : undefined;
  const f = o.before && anyOf(r, o.before, 0);
  const before = f ? dateAt(f.value) - ms(o.by ?? "0h") : undefined;
  // A date too near, or gone by when it was asked, or asked before: a day from the asking.
  if (before !== undefined && !o.reminded && before > o.asked) return before;
  return after ?? (before === undefined ? undefined : o.asked + 864e5);
}

// ---- the post of one person

/** What waits to be told to somebody. A question or reminder whose answer has come in is not sent any more. */
export const toTell = (r: Records, person: string): string[] =>
  Object.keys(r.post)
    .filter((id) => r.post[id].to === person && !r.post[id].sent && !r.post[id].dropped)
    .filter((id) => !r.post[id].owed || isOwed(r, r.post[id].owed))
    .sort((a, b) => r.post[a].n - r.post[b].n || (a < b ? -1 : 1));
export const allRead = (r: Records) => Object.values(r.inbox).every((e) => e.settled);

// ---- the way through a storyline

/** What moves a storyline from outside: the oldest fact, or word of the lead, it has not followed yet. */
export function movedBy(
  r: Records,
  line: string,
  moved: number,
): { stage: string; since: number; moved: number } | undefined {
  const all = Object.values(r.facts)
    .filter((f) => !f.gone && f.seq > moved)
    .flatMap((f) => {
      const m = factOf(planOf(r), f.fact)?.moves?.[line];
      const stage = m && typeof m === "object" ? m[f.value] : m;
      return stage ? [{ stage, since: f.n, moved: f.seq }] : [];
    });
  const by = r.lines[line]?.forced;
  if (by && by.n * 100 > moved) all.push({ stage: by.stage, since: by.n, moved: by.n * 100 });
  return all.sort((a, b) => a.moved - b.moved)[0];
}
/** The stage after this one. Going back asks anew: only what is said from now on counts. */
export function nextStage(
  r: Records,
  line: string,
  id: string,
  since: number,
  reached: (t: number) => boolean,
) {
  const { stages } = lineOf(planOf(r), line);
  const at = stages.findIndex((s: Json) => s.id === id);
  const way = stages[at].to?.find((w: Json) => holds(w.when, r, reached, since));
  const stage = way?.stage ?? stages[at + 1]?.id ?? "over";
  const back = way && stages.findIndex((s: Json) => s.id === stage) <= at && stage !== "over";
  return { stage, since: back ? Math.max(...Object.keys(r.inbox).map(Number)) + 1 : since };
}
/** A stage without an end of its own ends when its messages are out. */
export function stageDone(r: Records, line: string, reached: (t: number) => boolean) {
  const l = r.lines[line];
  const s = stageOf(planOf(r), line, l.stage);
  if (s.until) return holds(s.until, r, reached, l.since);
  return Object.keys(r.post)
    .filter((id) => id.startsWith(`${line}.${l.visit}.`))
    .every((id) => r.post[id].sent || r.post[id].dropped);
}

// ---- what one reading of a message brings

const CONDITION =
  /\b(if|unless|provided|as long as|only when|on condition|subject to|depends on|assuming)\b/i;
const plain = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** Why a line of a reading can not count by itself. Only code speaks here; nothing for a line that may count. */
export function doubt(r: Records, e: Json, x: Json): string | undefined {
  const plan = planOf(r);
  if (x.kind === "unclear") return x.why || "unclear";
  if (!x.sentence || !plain(e.text).includes(plain(x.sentence)))
    return "the sentence is not in the message";
  if (x.kind !== "fact")
    return x.sure === "clear" ? undefined : `the reader is not sure: ${x.why ?? x.sure}`;
  const f = factOf(plan, x.fact);
  if (!f) return `the plan has no fact "${x.fact}"`;
  if (x.sure !== "clear") return `the reader is not sure: ${x.why || x.sure}`;
  if (CONDITION.test(x.sentence)) return "there is a condition in the sentence";
  if (!f.mayBeSaidBy.some((role: string) => r.cast[e.from]?.roles.includes(role)))
    return `only ${f.mayBeSaidBy.join(" or ")} can say this`;
  return misfit(r, e, x);
}
function misfit(r: Records, e: Json, x: Json): string | undefined {
  const f = factOf(planOf(r), x.fact);
  if (f.kind === "date" && Number.isNaN(Date.parse(x.value))) return `"${x.value}" is not a date`;
  if (f.kind === "choice" && !f.options.includes(x.value))
    return `"${x.value}" is none of ${f.options.join(", ")}`;
  const old = r.facts[keyOf(f, e.from, x)];
  if (saidBefore(f, old, x)) return;
  if (old && !old.gone && !f.again && old.value !== x.value)
    return `it was settled before as "${old.value}"`;
  const against = (f.not ?? []).find((n: string) => anyOf(r, n, 0));
  if (against) return `it goes against what is settled: ${factOf(planOf(r), against).says}`;
}
/** Known already: the same value said once more, or a text the reader takes for the same in other words. */
const saidBefore = (f: Json, old: Json, x: Json): boolean =>
  !!old &&
  !old.gone &&
  (old.value === x.value ? !f.again || !!x.repeat : f.kind === "text" && !!x.repeat);
const keyOf = (f: Json, from: string, x: Json) => (f.each ? `${f.id}/${x.of ?? from}` : f.id);

export type Step = [file: string, id: string, to: (old: Json, all: Json) => Json];
/** What a message, or an act of the lead, changes in the records. Every id is made from its number, so doing it twice does no harm. */
export function settle(r: Records, n: number, lines: Json[]): Step[] {
  const plan = planOf(r);
  const e = r.inbox[n];
  const lead = e.kind === "lead";
  const steps: Step[] = [];
  const once = (file: string, id: string, v: Json) => steps.push([file, id, (old) => old ?? v]);
  const desk = (i: number | string, v: Json) =>
    once("desk", `${n}-${i}`, { n, from: e.from, ...v });
  const post = (id: string, v: Json) => once("post", id, { n, ...v });
  /** Settled in this very message; a later line of it is judged with that in view. */
  const now: Records = { ...r, facts: { ...r.facts } };
  lines.forEach((x, i) => {
    const why = lead ? undefined : doubt(now, e, x);
    if (why) {
      desk(i, { kind: "unclear", line: x, why });
      return;
    }
    if (x.kind === "fact") {
      const f = factOf(plan, x.fact);
      const from = lead ? (r.desk[e.act.desk]?.from ?? e.from) : e.from;
      const key = keyOf(f, from, x);
      const old = now.facts[key];
      if (old?.n === n) return;
      if (saidBefore(f, old, x)) return;
      const { before = [], ...last } = old ?? {};
      const fact = {
        fact: f.id,
        value: x.value ?? "yes",
        by: from,
        n,
        seq: n * 100 + i,
        at: e.at,
        sentence: x.sentence ?? "",
        ...(lead ? { lead: true } : {}),
        before: old ? [...before, last] : [],
      };
      now.facts[key] = fact;
      steps.push(["facts", key, (o) => (o?.n === n ? o : fact)]);
      if (lead)
        for (const other of f.not ?? [])
          for (const k of Object.keys(now.facts).filter(
            (k) => k === other || k.startsWith(`${other}/`),
          )) {
            now.facts[k] = { ...now.facts[k], gone: n };
            steps.push(["facts", k, (o) => (o ? { ...o, gone: o.gone ?? n } : undefined)]);
          }
      for (const role of f.tell)
        for (const to of holders(r, role))
          if (to !== from)
            post(`${n}-${i}-news-${to}`, {
              to,
              kind: "news",
              fact: key,
              says: f.says,
              value: fact.value,
              by: from,
              sentence: fact.sentence,
              changed: !!old && !old.gone && old.value !== fact.value,
            });
    }
    if (x.kind === "promise")
      once("owed", `${n}-${i}`, {
        who: x.of ?? e.from,
        what: x.what,
        due: Number.isNaN(Date.parse(x.by)) ? e.at + 3 * 864e5 : dateAt(x.by),
        promised: e.at,
        reminders: 1,
      });
    if (x.kind === "kept")
      steps.push(["owed", x.owed, (o) => (o && !o.done ? { ...o, done: n } : undefined)]);
    if (x.kind === "question")
      post(`${n}-${i}-answer`, { to: e.from, kind: "answer", says: x.what, sentence: x.sentence });
    if (x.kind === "wait")
      steps.push([
        "owed",
        x.owed,
        (o) => (o ? { ...o, due: dateAt(x.until), handed: undefined } : undefined),
      ]);
    if (x.kind === "move")
      steps.push(["lines", x.line, (l) => ({ ...l, forced: { stage: x.stage, n } })]);
    if (x.kind === "tell")
      for (const to of r.cast[x.to] ? [x.to] : holders(r, x.to))
        post(`${n}-${i}-lead-${to}`, { to, kind: "news", says: x.what, by: "the lead" });
  });
  if (!lead && !lines.length)
    desk("none", {
      kind: "nothing",
      why: "nothing follows from this message by the plan",
      quiet: true,
    });
  if (lead) {
    const a = e.act;
    const late = r.desk[a.desk]?.owed;
    // Asked about something late and left as it is: it comes back in two days.
    if (late && !lines.some((x) => x.owed === late))
      steps.push([
        "owed",
        late,
        (o) => (o ? { ...o, due: e.at + 2 * 864e5, handed: undefined } : undefined),
      ]);
    if (a.desk)
      steps.push([
        "desk",
        a.desk,
        (d) => (d ? { ...d, closed: n, decided: a.why ?? "" } : undefined),
      ]);
    if (a.draft)
      steps.push([
        "drafts",
        a.draft,
        (d) =>
          d && !d.is
            ? {
                ...d,
                is: a.do === "send" ? "send" : "drop",
                n,
                ...(a.text && a.text !== d.text ? { proposed: d.text, text: a.text } : {}),
                why: a.why,
              }
            : undefined,
      ]);
  }
  return steps;
}

// ---- the text of a draft

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const two = (n: number | string) => String(n).padStart(2, "0");
/** The dates, times and numbers of a text, each in one form: d:03-18, t:16:00, 8.1. */
export function numbers(text: string): Set<string> {
  const found = new Set<string>();
  let t = text.replace(/^\s*\d+[.)]\s/gm, " ").replace(/\b(\d+)(st|nd|rd|th)\b/gi, "$1");
  const take = (re: RegExp, to: (...m: string[]) => string) => {
    t = t.replace(re, (...m) => {
      found.add(to(...(m as string[])));
      return " ";
    });
  };
  take(/\b\d{4}-(\d\d)-(\d\d)/g, (_, m, d) => `d:${m}-${d}`);
  const month = "(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?";
  take(
    new RegExp(`\\b(\\d{1,2})\\s+${month}(?:,?\\s+\\d{4})?`, "gi"),
    (_, d, m) => `d:${two(MONTHS.indexOf(m.toLowerCase()) + 1)}-${two(d)}`,
  );
  take(
    new RegExp(`\\b${month}\\s+(\\d{1,2})(?!\\d)(?:,?\\s+\\d{4})?`, "gi"),
    (_, m, d) => `d:${two(MONTHS.indexOf(m.toLowerCase()) + 1)}-${two(d)}`,
  );
  take(/T(\d\d):(\d\d)(?::\d\d(?:\.\d+)?)?Z?/g, (_, h, m) => `t:${h}:${m}`);
  take(/\b(\d{1,2}):(\d\d)(?::\d\d(?:\.\d+)?)?Z?/g, (_, h, m) => `t:${two(h)}:${m}`);
  take(
    /\b(\d{1,2})\s?(am|pm)\b/gi,
    (_, h, p) => `t:${two((Number(h) % 12) + (p.toLowerCase() === "pm" ? 12 : 0))}:00`,
  );
  for (const m of t.matchAll(/\d+(?:[.,-]\d+)*/g)) found.add(m[0]);
  return found;
}
/** The numbers of a draft that stand nowhere in the records. */
export function foreign(text: string, r: Records, now = 0): string[] {
  const have = numbers(JSON.stringify([r.plan, r.cast, r.inbox, r.facts, r.owed, r.post]));
  for (const o of Object.keys(r.owed)) {
    // Not asked yet: the limit will run from now.
    const due = dueAt(r, o) ?? (r.owed[o].after ? now + ms(r.owed[o].after) : undefined);
    if (due) for (const x of numbers(new Date(due).toISOString())) have.add(x);
  }
  for (const e of Object.values(r.inbox))
    for (const x of numbers(new Date(e.at).toISOString())) have.add(x);
  return [...numbers(text)].filter((x) => !have.has(x) && !/^\d$/.test(x));
}

/** Everything is said and done but for closing: which end it is. */
export function endOf(r: Records, reached: (t: number) => boolean): string | undefined {
  if (!planOf(r) || !allRead(r)) return;
  const end = planOf(r).ends.find((x: Json) => holds(x.when, r, reached));
  if (!end) return;
  if (Object.keys(r.cast).some((p) => toTell(r, p).length)) return;
  if (Object.keys(r.owed).some((o) => isOwed(r, o))) return;
  if (Object.values(r.desk).some((d) => !d.closed && !d.quiet && !CASE.includes(d.kind))) return;
  return end.id;
}
/** The questions about the case as a whole. */
export const CASE = ["close", "stuck"];
/** Nothing more will happen by itself: nobody owes anything, nothing is unsaid or open, no time is waited for, and it is no
 *  end. Gives the storylines that wait. The lead has to hear of it: a case must never stand still unseen. */
export function stuck(r: Records, reached: (t: number) => boolean): string[] | undefined {
  const plan = planOf(r);
  if (!plan || !allRead(r) || !Object.values(r.inbox).some((e) => e.kind !== "start")) return;
  if (Object.keys(r.cast).some((p) => toTell(r, p).length)) return;
  if (Object.keys(r.owed).some((o) => isOwed(r, o))) return;
  if (Object.values(r.drafts).some((d) => !d.is)) return;
  if (Object.values(r.desk).some((d) => !d.closed && !d.quiet && !CASE.includes(d.kind))) return;
  let later = false;
  const see = (t: number) => {
    const now = reached(t);
    if (!now) later = true;
    return now;
  };
  const waiting: string[] = [];
  for (const { id } of plan.storylines) {
    const l = r.lines[id];
    if (!l) return; // it has not begun yet
    if (l.is === "over") continue;
    const s = stageOf(plan, id, l.stage);
    if (!s || l.is === "open") {
      if (!s || stageDone(r, id, see)) return; // it is just going on
    } else if (holds(s.needs, r, see)) return;
    waiting.push(id);
  }
  for (const end of plan.ends) if (holds(end.when, r, see)) return;
  return later ? undefined : waiting;
}
