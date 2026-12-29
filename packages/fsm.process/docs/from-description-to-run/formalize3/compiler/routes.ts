// Routes over the model's graph: the cells written on every route into a step (the data check), covering
// routes to each end and through each loop, and from them the generated paths and their stand-in rows.

import { allReads } from "./chart.ts";
import {
  answerOf,
  branchOf,
  cellOf,
  type Edge,
  ENGINE_EVENTS,
  edgesOf,
  endOf,
  entryStep,
  type Json,
  kebab,
  type Model,
  movesOf,
  type Process,
  paramOf,
  type Step,
  saidOf,
  stepOf,
  writesOf,
} from "./model.ts";

/** Whether a spawn's child has an agent (a stand-in made to fail makes the child fail). */
let childCanFail: (s: Step) => boolean = () => false;
export const setChildCanFail = (f: (s: Step) => boolean) => {
  childCanFail = f;
};

/** The event a decision sends on some values, by the engine's own table (simulate.ts `decider`), for the root only. */
let decides: { root: string; event: (step: string, vars: Json) => string | undefined } | undefined;
export const setDecides = (v: typeof decides) => {
  decides = v;
};

/** For each step, the cells written on every route reaching it (a must-assign fixpoint). */
export function mustWritten(p: Process): Map<string, Set<string>> {
  const all = new Set((p.cells ?? []).map((c) => c.name));
  const start = entryStep(p, p.start ?? p.steps[0].id)!;
  const IN = new Map<string, Set<string>>();
  for (const s of p.steps) IN.set(s.id, s.id === start ? new Set() : new Set(all));
  const preds = new Map<string, { from: string; e: Edge }[]>();
  for (const s of p.steps)
    for (const e of edgesOf(p, s)) {
      const t = e.to ? entryStep(p, e.to) : undefined;
      if (!t) continue;
      if (!preds.has(t)) preds.set(t, []);
      preds.get(t)!.push({ from: s.id, e });
    }
  for (let round = 0; round < 200; round++) {
    let changed = false;
    for (const s of p.steps) {
      if (s.id === start && !(preds.get(s.id) ?? []).length) continue;
      const ins = (preds.get(s.id) ?? []).map(
        ({ from, e }) => new Set([...IN.get(from)!, ...e.writes]),
      );
      if (s.id === start) ins.push(new Set());
      if (!ins.length) continue;
      const next = new Set([...ins[0]].filter((x) => ins.every((i) => i.has(x))));
      const prev = IN.get(s.id)!;
      if (next.size !== prev.size || [...next].some((x) => !prev.has(x))) {
        IN.set(s.id, next);
        changed = true;
      }
    }
    if (!changed) break;
  }
  return IN;
}

// ---------------------------------------------------------------------------------------------
// Samples from schemas: deterministic values a stand-in returns and a path answers with.

const words = (name: string) =>
  name
    .replace(/\.[a-z]+$/, "")
    .replace(/[/_-]/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase();
export function sample(schema: Json, name: string, i = 1): Json {
  const s = schema ?? { type: "string" };
  if (s.example !== undefined) return s.example;
  if (s.default !== undefined) return s.default;
  if (s.enum) return s.enum[0];
  switch (s.type) {
    case "integer":
      return Math.max(s.minimum ?? 1, 1) + (i - 1);
    case "number":
      return Math.max(s.minimum ?? 1, 1) + (i - 1);
    case "boolean":
      return true;
    case "array": {
      const n = Math.max(s.minItems ?? 2, 1);
      return Array.from({ length: Math.min(n, 3) }, (_, k) =>
        sample(s.items, name.replace(/s$/, ""), k + 1),
      );
    }
    case "object": {
      const o: Json = {};
      for (const [k, v] of Object.entries(s.properties ?? {})) o[k] = sample(v, k, i);
      return o;
    }
    default: {
      const base = `${words(name)} ${i}`;
      return s.format === "date"
        ? `2026-01-0${Math.min(i, 9)}`
        : s.format === "uri"
          ? `https://example.org/${kebab(name)}-${i}`
          : base.charAt(0).toUpperCase() + base.slice(1);
    }
  }
}
export function cellSample(p: Process, name: string, i = 1): Json {
  const c = cellOf(p, name);
  if (!c) return sample(paramOf(p, name)?.schema, name, i);
  if (c.example !== undefined) return c.example;
  if (c.kind === "file") {
    const title = words(name).replace(/^./, (x) => x.toUpperCase());
    return `# ${title}\n\n${(c.headings ?? []).map((h) => `## ${h}\n\n${h} of the ${words(name)}, sample ${i}.\n`).join("\n") || `The ${words(name)}, sample ${i}.\n`}`;
  }
  return sample(c.schema, name, i);
}

// ---------------------------------------------------------------------------------------------
// Covering routes

/** An event one child must send, this many times, and an event of the same step it must not send. */
export type Target = {
  /** The process of the step, where it is no direct child of the run's root. */
  process?: string;
  step: string;
  event: string;
  times: number;
  avoid?: string;
  leave?: string[];
  /** The form's deadline sends the event, not an answer that sends the same one. */
  clock?: boolean;
};

/** One event of a route; `use`: the values a decision needs beyond those the route already fixed. */
export type Hop = { e: Edge; visit: number; use?: Record<string, Json> };
type Node = {
  step: string;
  counts: Record<string, number>;
  visits: Record<string, number>;
  memo?: Record<string, string>;
  pins?: Record<string, string>;
  /** The pinned cells an event set to a literal: no other value can stand there. */
  fixed?: string[];
  /** The values a cell can take where a form's field gave it. */
  domain?: Record<string, Json[]>;
  use?: Record<string, Json>;
};
const cost = (e: Edge) =>
  ({
    answer: 1,
    branch: 1,
    reaction: 1,
    outcome: 1,
    join: 1,
    write: 1,
    wait: 1,
    exhausted: 1,
    decline: 3,
    deadline: 4,
    withdraw: 5,
    revise: 6,
    checkFailed: 20,
    missing: 30,
    failed: 40,
    childFailed: 60,
    timedOut: 1e9,
  })[e.how];

/** Which edges a route may take: never a timeout (a deadline passes in a test copy, short.ts). */
function usable(p: Process, e: Edge, child: boolean): boolean {
  const s = stepOf(p, e.step)!;
  if (e.how === "timedOut") return false;
  if (child)
    return (
      ["answer", "branch", "write", "wait", "join", "exhausted"].includes(e.how) ||
      (e.how === "outcome" && s.outcomes?.[0]?.event === e.event)
    );
  // a child stopping short (its first item declines, the others go on) and a child failing (its agent cannot
  // work): both generated through the first item's or every item's own route
  if (e.how === "childFailed") return childCanFail(s);
  if (e.how === "missing") return true;
  return true;
}
export const durationMs = (d: string): number | undefined => {
  const m = /^(\d+)(ms|s|m|h|d)$/.exec(d.trim());
  return m
    ? Number(m[1]) * ({ ms: 1, s: 1e3, m: 6e4, h: 36e5, d: 864e5 } as Json)[m[2]]
    : undefined;
};

/** The cells an event of a step sets to a literal (JSON text of the value). */
function literalSets(s: Step, e: Edge): Record<string, string> {
  const ev = e.how === "exhausted" ? e.loop!.event : e.event;
  const sets = [
    ...(e.how === "deadline" ? [s.deadline?.set] : []),
    ...(s.answers ?? [])
      .filter(
        (a, i) =>
          e.how !== "deadline" &&
          a.event === ev &&
          !a.declined &&
          (e.nth === undefined || e.nth === i),
      )
      .map((a) => a.set),
    ...(s.outcomes ?? []).filter((o) => o.event === ev).map((o) => o.set),
    ...(s.kind === "write" ? [s.set] : []),
    ...(s.spawn ? [e.how === "missing" ? s.spawn.missing?.set : s.spawn.join.set] : []),
  ].filter(Boolean);
  if (!sets.length) return {};
  const out: Record<string, string> = {};
  // two answers may send one event: only what each of them sets alike is known
  for (const [k, x] of Object.entries(sets[0] ?? {})) {
    const m = /^\s*("(?:[^"\\]|\\.)*"|true|false|-?\d+(?:\.\d+)?)\s*$/.exec(x);
    if (m && sets.every((set) => set?.[k]?.trim() === x.trim()))
      out[k] = JSON.stringify(JSON.parse(m[1]));
  }
  if (sets.length > 1) return out;
  // a form answer's own condition fixes the fields it tests: a cell set from such a field is pinned to it
  const a = s.kind === "form" && e.how !== "decline" ? answerOf(s, e) : undefined;
  if (a && a.when && typeof a.when === "object")
    for (const [k, x] of Object.entries(a.set ?? {})) {
      const f = /^\s*(?:trim\(\s*)?answer\.(\w+)\s*\)?\s*$/.exec(x)?.[1];
      const v = f ? (a.when as Record<string, unknown>)[f] : undefined;
      if (v !== undefined && !Array.isArray(v)) out[k] = JSON.stringify(v);
    }
  return out;
}

/** What the search asks of a process at every move, worked out once (no pass changes it while paths are made). */
type Facts = {
  writes: Map<string, Set<string>>;
  /** What each decision reads, and the cells its examples give. */
  reads: Map<string, string[]>;
  /** The decisions a step can still come to. */
  ahead: Map<string, string[]>;
};
const facts = new WeakMap<Process, Facts>();
function factsOf(p: Process): Facts {
  const known = facts.get(p);
  if (known) return known;
  const decisions = p.steps.filter((s) => s.kind === "decision");
  const ahead = new Map(
    p.steps.map((s) => {
      const seen = new Set([s.id]);
      for (const id of seen)
        for (const e of movesOf(p, stepOf(p, id)!)) if (e.to) seen.add(entryStep(p, e.to)!);
      return [s.id, decisions.map((d) => d.id).filter((id) => seen.has(id))] as const;
    }),
  );
  const f = {
    writes: new Map(p.steps.map((s) => [s.id, new Set(writesOf(p, s))])),
    reads: new Map(
      decisions.map((s) => [
        s.id,
        [
          ...allReads(p, s).map((r) => r.name),
          ...(s.branches ?? []).flatMap((b) => Object.keys(b.example ?? {})),
        ],
      ]),
    ),
    ahead,
  };
  facts.set(p, f);
  return f;
}

/** A node as the search tells it from others: two that differ in a value no decision made or ahead reads go on alike. */
function sameAs(p: Process, n: Node): string {
  const { reads, ahead } = factsOf(p);
  const memo = n.memo ?? {};
  const read = new Set(
    [...(ahead.get(n.step) ?? []), ...Object.keys(memo)].flatMap((d) => reads.get(d) ?? []),
  );
  const of = (x: Record<string, unknown> = {}) => Object.entries(x).filter(([k]) => read.has(k));
  return JSON.stringify([n.step, n.counts, memo, of(n.pins)]);
}

function stepNext(p: Process, n: Node, e: Edge): Node | undefined {
  const s = stepOf(p, e.step)!;
  const counts = { ...n.counts };
  const rk = `rounds:${s.id}`;
  if (e.loop) {
    const c = counts[e.loop.id] ?? 0;
    if (e.how === "exhausted") {
      if (c < e.loop.bound) return undefined;
    } else {
      if (c >= e.loop.bound) return undefined;
      counts[e.loop.id] = c + 1;
    }
  }
  const max = (s.rounds ?? 3) - 1;
  if (e.how === "revise") {
    if ((counts[rk] ?? 0) >= max) return undefined;
    counts[rk] = (counts[rk] ?? 0) + 1;
  } else if (e.how === "checkFailed") {
    if ((counts[rk] ?? 0) < max) return undefined;
    delete counts[rk];
  } else delete counts[rk];
  // a decision whose data no step rewrote since its last visit decides as it did then
  const memo = { ...(n.memo ?? {}) };
  const pins = { ...(n.pins ?? {}) };
  let fixed = [...(n.fixed ?? [])];
  let domain = { ...(n.domain ?? {}) };
  let use: Record<string, Json> | undefined;
  if (s.kind === "decision") {
    if (memo[s.id] !== undefined && memo[s.id] !== e.event && e.how !== "exhausted")
      return undefined;
    memo[s.id] = e.event;
    use = agree(p, s, e, { memo: n.memo ?? {}, pins, fixed, domain });
    if (!use) return undefined;
    for (const [k, v] of Object.entries(use)) pins[k] = JSON.stringify(v);
  } else {
    const known = factsOf(p);
    const w = known.writes.get(s.id)!;
    for (const d of Object.keys(memo))
      if (known.reads.get(d)?.some((r) => w.has(r))) delete memo[d];
    for (const k of Object.keys(pins)) if (w.has(k)) delete pins[k];
    fixed = fixed.filter((k) => !w.has(k));
    domain = {
      ...Object.fromEntries(Object.entries(domain).filter(([k]) => !w.has(k))),
      ...domains(s, e),
    };
    // a value this event sets to a literal (an agent's outcome setting mode to "move") is pinned too
    for (const [k, v] of Object.entries(literalSets(s, e))) {
      pins[k] = v;
      fixed.push(k);
    }
  }
  const visits = { ...n.visits, [s.id]: (n.visits[s.id] ?? 0) + 1 };
  const to = e.to ? entryStep(p, e.to)! : "";
  return { step: to, counts, visits, memo, pins, fixed, domain, ...(use ? { use } : {}) };
}

/**
 * The values that make a decision send this event on a route, beside those fixed before it; undefined when none are
 * found. The branch is asked (the engine's table), not its example compared: a value fixed earlier may satisfy it
 * though the example names another. A value an earlier decision's example gave may change when every decision made on
 * it still goes as it did.
 */
function agree(
  p: Process,
  s: Step,
  e: Edge,
  n: {
    memo: Record<string, string>;
    pins: Record<string, string>;
    fixed: string[];
    domain: Record<string, Json[]>;
  },
): Record<string, Json> | undefined {
  const example: Record<string, Json> = branchOf(s, e)?.example ?? {};
  const pinned = Object.fromEntries(Object.entries(n.pins).map(([k, v]) => [k, JSON.parse(v)]));
  const clash = Object.keys(example).filter(
    (k) => k in pinned && n.pins[k] !== JSON.stringify(example[k]),
  );
  const asked = e.how === "branch" ? e.event : undefined;
  // the values fixed before stand
  const kept = { ...example, ...pinned };
  const sends = verdict(p, s, kept);
  const fits = Object.entries(kept).every(
    ([k, v]) => k in pinned || !n.domain[k] || n.domain[k].includes(v),
  );
  if (sends === undefined || !asked ? !clash.length : sends === asked && fits)
    return Object.fromEntries(Object.entries(example).filter(([k]) => !(k in pinned)));
  if (!asked) return undefined;
  const holds = (moved: Record<string, Json>) =>
    verdict(p, s, moved) === asked &&
    Object.entries(n.memo).every(([id, event]) => {
      const d = stepOf(p, id);
      return !d || d.id === s.id || verdict(p, d, moved) === event;
    });
  // the example's stand, where no literal was set and the earlier decisions still agree
  const takes = (k: string, v: Json) => !n.domain[k] || n.domain[k].includes(v);
  if (
    !clash.some((k) => n.fixed.includes(k)) &&
    Object.entries(example).every(([k, v]) => takes(k, v)) &&
    holds({ ...pinned, ...example })
  )
    return example;
  // else values the cells it reads can take (a list of values: the form's that gave it, or the schema's)
  const free = (s.reads ?? [])
    .map((r) => r.replace(/\?$/, ""))
    .filter((k) => cellOf(p, k)?.kind === "var" && !n.fixed.includes(k))
    .map((k) => {
      const c = cellOf(p, k)?.schema;
      const list: Json[] = n.domain[k] ?? c?.enum ?? (c?.type === "boolean" ? [false, true] : []);
      // the value it has, then the example's, then the others
      const first = [pinned[k], example[k]].filter((v) => list.includes(v));
      return { k, list: [...new Set([...first, ...list])] };
    })
    .filter((x) => x.list.length);
  const at = free.map(() => 0);
  const rest = Object.fromEntries(Object.entries(example).filter(([k, v]) => takes(k, v)));
  for (let i = 0; i < 400; i++) {
    const given = Object.fromEntries(free.map((x, k) => [x.k, x.list[at[k]]]));
    const moved = { ...rest, ...pinned, ...given };
    if (holds(moved))
      return Object.fromEntries(Object.entries(moved).filter(([k]) => k in given || k in rest));
    let k = 0;
    while (k < free.length && ++at[k] === free[k].list.length) at[k++] = 0;
    if (k === free.length) break;
  }
  return undefined;
}

/** The values a form gives a cell that this answer sets straight from a field with a fixed list: those the answer takes. */
function domains(s: Step, e: Edge): Record<string, Json[]> {
  const out: Record<string, Json[]> = {};
  if (e.how !== "answer") return out;
  const a = answerOf(s, e);
  for (const [k, x] of Object.entries(a?.set ?? {})) {
    const f = s.form?.fields?.find((y) => y.name === /^\s*answer\.(\w+)\s*$/.exec(x)?.[1]);
    if (!f?.enum) continue;
    const when = typeof a?.when === "object" ? (a.when as Json)[f.name] : undefined;
    out[k] = Array.isArray(when)
      ? when
      : when !== undefined
        ? [when]
        : f.required === false
          ? [...f.enum, ""]
          : f.enum;
  }
  return out;
}

const verdicts = new WeakMap<object, Map<string, string | undefined>>();
/** What a decision sends on these values: undefined when it reads something they do not hold. */
function verdict(p: Process, s: Step, values: Record<string, Json>): string | undefined {
  if (!decides || p.name !== decides.root) return undefined;
  const text = JSON.stringify((s.branches ?? []).map((b) => b.when));
  if (/\b(files|children|state|shared|forms)\b/.test(text)) return undefined;
  const vars: Json = {};
  for (const m of text.matchAll(/\b(?:vars|params)\.(\w+)/g)) {
    const prm = paramOf(p, m[1]);
    const v = values[m[1]] ?? prm?.example ?? prm?.default;
    // a rule before the one that holds may not need it: the table says when it does
    if (v !== undefined) vars[m[1]] = v;
  }
  if (!verdicts.has(decides)) verdicts.set(decides, new Map());
  const known = verdicts.get(decides)!;
  const key = s.id + JSON.stringify(vars);
  if (!known.has(key)) known.set(key, decides.event(s.id, vars));
  return known.get(key);
}

/**
 * How many states a search looks at before it takes the goal for out of reach: the routes found so far took 11,000 at
 * most, and one no route reaches would go through millions. What no path reaches is reported (COVER).
 */
const MOST_STATES = 60_000;
/** The cheapest route from a node to an edge that `goal` accepts. */
function search(
  p: Process,
  from: Node,
  goal: (e: Edge, n: Node) => boolean,
  child: boolean,
  maxLen = 40,
  allow?: (e: Edge) => boolean,
): { hops: Hop[]; node: Node } | undefined {
  type Item = { node: Node; hops: Hop[]; c: number; n: number };
  // the cheapest first, then the shortest, then the one found first
  const before = (a: Item, b: Item) =>
    (a.c - b.c || a.hops.length - b.hops.length || a.n - b.n) < 0;
  const heap: Item[] = [];
  let found = 0;
  const push = (node: Node, hops: Hop[], c: number) => {
    const it = { node, hops, c, n: found++ };
    let i = heap.push(it) - 1;
    for (let up = (i - 1) >> 1; i > 0 && before(it, heap[up]); up = (i - 1) >> 1) {
      heap[i] = heap[up];
      i = up;
    }
    heap[i] = it;
  };
  const pop = (): Item => {
    const top = heap[0];
    const last = heap.pop()!;
    if (!heap.length) return top;
    let i = 0;
    for (let k = 1; k < heap.length; k = 2 * i + 1) {
      if (k + 1 < heap.length && before(heap[k + 1], heap[k])) k++;
      if (!before(heap[k], last)) break;
      heap[i] = heap[k];
      i = k;
    }
    heap[i] = last;
    return top;
  };
  push(from, [], 0);
  const best = new Map<string, number>();
  let tried = 0;
  while (heap.length && tried++ < MOST_STATES) {
    const it = pop();
    if (it.hops.length > maxLen) continue;
    const key = sameAs(p, it.node);
    if ((best.get(key) ?? Infinity) <= it.c && it.hops.length) continue;
    best.set(key, it.c);
    const s = stepOf(p, it.node.step);
    if (!s) continue;
    for (const e of movesOf(p, s)) {
      if (!usable(p, e, child) || (allow && !allow(e))) continue;
      const nx = stepNext(p, it.node, e);
      if (!nx) continue;
      const hop: Hop = { e, visit: (it.node.visits[s.id] ?? 0) + 1 };
      if (nx.use) hop.use = nx.use;
      const hops = [...it.hops, hop];
      if (goal(e, it.node)) return { hops, node: nx };
      if (!e.to) continue;
      push(nx, hops, it.c + cost(e));
    }
  }
  return undefined;
}

export type Route = {
  name: string;
  why: string;
  hops: Hop[];
  end: string;
  repeat?: boolean;
  /** What one child of a spawn step must do on this route. */
  child?: {
    step: string;
    how: Edge["how"];
    target: Target;
    /** Cells of the parent that take these values, so the child gets there. */
    given?: Record<string, Json>;
  };
  /** Every child ends outside its join, not the first alone. */
  none?: boolean;
  patch?: Record<string, Json>;
  /** The event the patch is for: the step's first visit sending it takes the values, no other. */
  patchEvent?: string;
  /** Kept only when the routes of these names are dropped as not realizable. */
  insteadOf?: string[];
  /** The start parameters' examples lead it: no decision's example changes a value. */
  asGiven?: boolean;
};

// ---------------------------------------------------------------------------------------------
// Arms of a condition: the parts of a `||` (or a ternary's condition) and values that make one hold

/** The top-level parts of an expression split on `sep` (outside parentheses, brackets and strings). */
export function splitTop(x: string, sep: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let q = "";
  let cur = "";
  for (let i = 0; i < x.length; i++) {
    const c = x[i];
    if (q) {
      cur += c;
      if (c === "\\") {
        cur += x[++i] ?? "";
        continue;
      }
      if (c === q) q = "";
      continue;
    }
    if (c === '"' || c === "'") {
      q = c;
      cur += c;
      continue;
    }
    if ("([{".includes(c)) depth++;
    if (")]}".includes(c)) depth--;
    if (depth === 0 && x.startsWith(sep, i)) {
      out.push(cur.trim());
      cur = "";
      i += sep.length - 1;
      continue;
    }
    cur += c;
  }
  out.push(cur.trim());
  return out.filter(Boolean);
}
const unparen = (x: string) => {
  let t = x.trim();
  while (
    t.startsWith("(") &&
    t.endsWith(")") &&
    splitTop(t.slice(1, -1), "||").join("||") ===
      t
        .slice(1, -1)
        .split("||")
        .map((y) => y.trim())
        .join("||") &&
    balanced(t.slice(1, -1))
  )
    t = t.slice(1, -1).trim();
  return t;
};
const balanced = (t: string) => {
  let d = 0;
  for (const c of t) {
    if (c === "(") d++;
    if (c === ")") d--;
    if (d < 0) return false;
  }
  return d === 0;
};
/** A ternary at the top of an expression: [condition, then, else]. */
export function ternary(x: string): [string, string, string] | undefined {
  const [cond, ...rest] = splitTop(x, "?");
  if (!rest.length) return undefined;
  // the `:` that belongs to the first `?`: each condition between them takes one of its own
  const parts = splitTop(x.slice(x.indexOf(cond) + cond.length).replace(/^\s*\?/, ""), ":");
  let open = 1;
  for (let k = 0; k < parts.length; k++) {
    open += splitTop(parts[k], "?").length - 1;
    if (--open === 0 && k + 1 < parts.length)
      return [cond, parts.slice(0, k + 1).join(" : "), parts.slice(k + 1).join(" : ")];
  }
  return undefined;
}
const LIT = String.raw`("(?:[^"\\]|\\.)*"|true|false|-?\d+(?:\.\d+)?)`;
const REF = String.raw`(vars|params|answer|outputs)\.(\w+)`;
/** Values ({"vars.x": v}) that make an atom (or its negation) hold, or undefined when the form is not understood. */
function atomWitness(atom0: string, neg: boolean): Record<string, Json> | undefined {
  let atom = unparen(atom0);
  if (atom.startsWith("!") && !atom.startsWith("!=")) {
    atom = atom.slice(1).trim();
    neg = !neg;
    atom = unparen(atom);
  }
  let m = new RegExp(`^(?:trim\\(\\s*)?${REF}\\s*\\)?\\s*(==|!=|>=|<=|>|<)\\s*${LIT}$`).exec(atom);
  if (m) {
    const key = `${m[1]}.${m[2]}`;
    const v = JSON.parse(m[4]);
    let op = m[3];
    if (neg)
      op = ({ "==": "!=", "!=": "==", ">": "<=", "<": ">=", ">=": "<", "<=": ">" } as Json)[op];
    if (op === "==") return { [key]: v };
    if (op === "!=")
      return {
        [key]:
          typeof v === "string"
            ? v === ""
              ? "some text"
              : `${v}-other`
            : typeof v === "boolean"
              ? !v
              : v + 1,
      };
    if (typeof v !== "number") return undefined;
    return { [key]: op === ">" ? v + 1 : op === "<" ? v - 1 : v };
  }
  m = new RegExp(`^${LIT}\\s*(==|!=)\\s*(?:trim\\(\\s*)?${REF}\\s*\\)?$`).exec(atom);
  if (m) return atomWitness(`${m[3]}.${m[4]} ${m[2]} ${m[1]}`, neg);
  m = new RegExp(`^${REF}\\s+in\\s+\\[\\s*${LIT}`).exec(atom);
  if (m) return neg ? undefined : { [`${m[1]}.${m[2]}`]: JSON.parse(m[3]) };
  m = new RegExp(
    `^size\\(\\s*(?:trim\\(\\s*)?${REF}\\s*\\)?\\s*\\)\\s*(==|!=|>=|<=|>|<)\\s*(\\d+)$`,
  ).exec(atom);
  if (m) {
    let op = m[3];
    const n = Number(m[4]);
    if (neg)
      op = ({ "==": "!=", "!=": "==", ">": "<=", "<": ">=", ">=": "<", "<=": ">" } as Json)[op];
    const len =
      op === "==" || op === ">=" || op === "<="
        ? n
        : op === ">"
          ? n + 1
          : op === "<"
            ? Math.max(n - 1, 0)
            : n === 0
              ? 1
              : 0;
    return { [`${m[1]}.${m[2]}`]: { $size: len } };
  }
  m = new RegExp(`^has\\(\\s*${REF}\\s*\\)$`).exec(atom);
  if (m)
    return neg
      ? { [`${m[1]}.${m[2]}`]: { $absent: true } }
      : { [`${m[1]}.${m[2]}`]: { $present: true } };
  m = new RegExp(`^${REF}$`).exec(atom);
  if (m) return { [`${m[1]}.${m[2]}`]: !neg };
  return undefined;
}
/** Values making one arm of an expression hold (every atom of a `&&`), or its negation (one atom false). */
export function armWitness(arm: string, neg = false): Record<string, Json> | undefined {
  const atoms = splitTop(unparen(arm), "&&");
  if (neg) {
    for (const a of atoms) {
      const w = atomWitness(a, true);
      if (w) return w;
    }
    return undefined;
  }
  const out: Record<string, Json> = {};
  for (const a of atoms) {
    const w = atomWitness(a, false);
    if (!w) return undefined;
    for (const [k, v] of Object.entries(w)) {
      if (k in out && JSON.stringify(out[k]) !== JSON.stringify(v)) return undefined;
      out[k] = v;
    }
  }
  return out;
}
/** The ways through an expression's conditions: for each value it can give, the conditions that lead there. */
function waysOf(x: string): { cond: string; neg: boolean }[][] {
  const t = ternary(unparen(x));
  if (!t) return [[]];
  return [
    ...waysOf(t[1]).map((w) => [{ cond: t[0], neg: false }, ...w]),
    ...waysOf(t[2]).map((w) => [{ cond: t[0], neg: true }, ...w]),
  ];
}
/** Values that make all these conditions go as asked; a number is one that every comparison with it accepts. */
function wayWitness(way: { cond: string; neg: boolean }[]): Record<string, Json> | undefined {
  const limits: { key: string; op: string; n: number }[] = [];
  const out: Record<string, Json> = {};
  for (const { cond, neg } of way) {
    const w = armWitness(cond, neg);
    if (!w) return undefined;
    const m = new RegExp(`^${REF}\\s*(>=|<=|>|<)\\s*(-?\\d+(?:\\.\\d+)?)$`).exec(unparen(cond));
    const not: Record<string, string> = { ">": "<=", "<": ">=", ">=": "<", "<=": ">" };
    if (m) limits.push({ key: `${m[1]}.${m[2]}`, op: neg ? not[m[3]] : m[3], n: Number(m[4]) });
    for (const [k, v] of Object.entries(w)) {
      if (!(k in out)) out[k] = v;
      else if (JSON.stringify(out[k]) !== JSON.stringify(v) && !limits.some((l) => l.key === k))
        return undefined;
    }
  }
  const ok = (v: number, l: (typeof limits)[0]) =>
    l.op === ">" ? v > l.n : l.op === "<" ? v < l.n : l.op === ">=" ? v >= l.n : v <= l.n;
  for (const key of new Set(limits.map((l) => l.key))) {
    const own = limits.filter((l) => l.key === key);
    const v = own.flatMap((l) => [l.n, l.n + 1, l.n - 1]).find((x) => own.every((l) => ok(x, l)));
    if (v === undefined) return undefined;
    out[key] = v;
  }
  return out;
}
/** For each arm of a `||`, values making it hold and the others fail; undefined for an arm not understood. */
export function armsOf(when: string): { arm: string; w?: Record<string, Json> }[] {
  const arms = splitTop(unparen(when), "||");
  if (arms.length < 2) return [];
  return arms.map((arm, i) => {
    const w = armWitness(arm);
    if (!w) return { arm };
    for (const [j, other] of arms.entries()) {
      if (j === i) continue;
      const n = armWitness(other, true);
      if (!n) continue;
      for (const [k, v] of Object.entries(n)) if (!(k in w)) w[k] = v;
    }
    return { arm, w };
  });
}

/** The same event of the same step, sent the same way. */
const same = (a: Edge, b: Edge) =>
  a.step === b.step && a.event === b.event && a.how === b.how && a.nth === b.nth;

/** The most routes the arms of one step's conditions and `set`s add. */
const ARMS_PER_STEP = 4;

/** Covering routes of a root process: one per end, one through each loop, one exhausting each bound. */
export const armNotes: string[] = [];
/** A path named by the step it is about and the event it sends (a step that only sends the run on names its event after itself). */
const nameOf = (step: string, event: string) =>
  kebab(step) === kebab(event) ? kebab(step) : `${kebab(step)}-${kebab(event)}`;
export function coveringRoutes(p: Process): Route[] {
  const start: Node = { step: entryStep(p, p.start ?? p.steps[0].id)!, counts: {}, visits: {} };
  const routes: Route[] = [];
  const sig = new Set<string>();
  const success = new Set(p.ends.filter((e) => e.success !== false).map((e) => e.event));
  const add = (name: string, why: string, r?: { hops: Hop[] }) => {
    if (!r) return;
    const last = r.hops[r.hops.length - 1].e;
    const k = r.hops.map((h) => `${h.e.step}:${h.e.event}:${h.e.how}:${h.e.nth}`).join(">");
    if (sig.has(k)) return;
    sig.add(k);
    let n = name;
    for (let i = 2; routes.some((x) => x.name === n); i++) n = `${name}-${i}`;
    routes.push({ name: n, why, hops: r.hops, end: last.end ?? last.event });
  };
  const toEnd = (from: Node) =>
    search(p, from, (e) => !e.to && success.has(e.end ?? ""), false) ??
    search(p, from, (e) => !e.to, false);
  const concat = (a?: { hops: Hop[]; node: Node }, b?: { hops: Hop[] }) =>
    a && b ? { hops: [...a.hops, ...b.hops] } : undefined;
  // every end
  const ends = [...p.ends.map((e) => e.event), "checkFailed", "failed"];
  for (const end of ends) {
    const r = search(p, start, (e) => !e.to && (e.end ?? e.event) === end, false);
    if (r) add(kebab(end), `the shortest route to the end \`${end}\``, r);
  }
  // every bound: round the loop to its bound, then on
  for (const l of p.loops ?? []) {
    const a = search(
      p,
      start,
      (e, n) => e.how === "exhausted" && e.loop?.id === l.id && (n.counts[l.id] ?? 0) >= l.bound,
      false,
    );
    if (a)
      add(
        `${kebab(l.id)}-bound`,
        `loop \`${l.id}\` taken ${l.bound} time(s), then \`${l.exhausted.event}\``,
        a.node.step ? concat(a, toEnd(a.node)) : a,
      );
  }
  // every edge back to an earlier step (a person's loop): once round, then to an end
  const order = new Map<string, number>();
  {
    const q = [start.step];
    while (q.length) {
      const x = q.shift()!;
      if (order.has(x)) continue;
      order.set(x, order.size);
      const s = stepOf(p, x);
      if (s)
        for (const e of edgesOf(p, s)) {
          const t = e.to ? entryStep(p, e.to) : undefined;
          if (t && !order.has(t)) q.push(t);
        }
    }
  }
  for (const s of p.steps)
    for (const e of edgesOf(p, s)) {
      // (the steps after a cancel come early in this order, and no cancel goes back)
      if (!e.to || ["revise", "exhausted", "withdraw"].includes(e.how)) continue;
      const t = entryStep(p, e.to)!;
      if ((order.get(t) ?? 0) > (order.get(s.id) ?? 0)) continue;
      if (routes.some((r) => r.hops.some((h) => h.e.step === s.id && h.e.event === e.event)))
        continue;
      const a = search(p, start, (x) => x.step === s.id && x.event === e.event, false);
      if (!a) continue;
      // a loop a person drives goes round twice, the second round with the same answers (the repeat of a round)
      const at = a.hops.findIndex((h) => h.e.step === t || entryStep(p, h.e.step) === t);
      const round = at >= 0 ? a.hops.slice(at) : [];
      // a step may stand more than once in the round: an agent sent back until its tries are spent
      const times = (id: string) => round.filter((h) => h.e.step === id).length;
      const twice =
        round.length && !e.loop
          ? {
              hops: [
                ...a.hops,
                ...round.map((h) => ({ e: h.e, visit: h.visit + times(h.e.step) })),
              ],
            }
          : undefined;
      const node2 = twice ? replay(p, start, twice.hops) : undefined;
      const r =
        twice && node2 ? concat({ ...twice, node: node2 }, toEnd(node2)) : concat(a, toEnd(a.node));
      if (r) {
        add(
          nameOf(s.id, e.event),
          `\`${s.id}\` sends \`${e.event}\` back to \`${t}\`${twice && node2 ? " twice, the second round with the same answers" : " once"}`,
          r,
        );
        const main = routes[routes.length - 1];
        if (twice && node2 && !main.repeat) {
          main.repeat = true;
          // the same answers may not lead out of the loop: then once round
          const once = concat(a, toEnd(a.node));
          add(`${main.name}-once`, `\`${s.id}\` sends \`${e.event}\` back to \`${t}\` once`, once);
          if (routes[routes.length - 1] !== main) routes[routes.length - 1].insteadOf = [main.name];
        }
      }
    }
  // every agent step's check failing once, then the work going on: the send-back and its reason. One route does it
  // for every agent it passes
  const revised = new Set<string>();
  for (const s of p.steps) {
    if (s.kind !== "agent" || revised.has(s.id)) continue;
    const a = search(p, start, (x) => x.step === s.id && x.how === "revise", false);
    const r = a?.node.step ? concat(a, toEnd(a.node)) : undefined;
    if (!r) continue;
    const seen = new Set<string>([s.id]);
    const extra: Record<string, number> = {};
    const hops = r.hops.flatMap((h): Hop[] => {
      const at = stepOf(p, h.e.step)!;
      const back =
        at.kind === "agent" && !seen.has(at.id) && !revised.has(at.id)
          ? movesOf(p, at).find((e) => e.how === "revise")
          : undefined;
      seen.add(at.id);
      const first = back ? [{ e: back, visit: h.visit }] : [];
      if (back) extra[at.id] = 1;
      return [...first, { ...h, visit: h.visit + (extra[at.id] ?? 0) }];
    });
    const all = replay(p, start, hops) ? hops : r.hops;
    const sent = [...new Set(all.filter((h) => h.e.how === "revise").map((h) => h.e.step))];
    for (const id of sent) revised.add(id);
    add(
      `${kebab(s.id)}-revised`,
      `the check sends a malformed answer back once: ${sent.map((x) => `\`${x}\``).join(", ")}`,
      { ...r, hops: all },
    );
  }
  // every wait and every deadline not yet taken, and the cancel from each kind of step that offers it
  const withdrawnFrom = new Set<string>();
  for (const s of p.steps)
    for (const e of movesOf(p, s)) {
      if (!["wait", "deadline", "withdraw"].includes(e.how)) continue;
      const taken = (r: Route) => r.hops.some((h) => same(h.e, e));
      if (routes.some(taken) || (e.how === "withdraw" && withdrawnFrom.has(s.kind))) continue;
      const a = search(p, start, (x) => same(x, e), false);
      if (!a) continue;
      if (e.how === "withdraw") withdrawnFrom.add(s.kind);
      const why = {
        wait: "waits, then sends",
        deadline: "'s deadline passes:",
        withdraw: "is cancelled:",
      };
      add(
        nameOf(s.id, e.event),
        `\`${s.id}\`${e.how === "deadline" ? "" : " "}${why[e.how as "wait"]} \`${e.event}\``,
        a.node.step ? concat(a, toEnd(a.node)) : a,
      );
    }
  // two deadlines on one way (the first person does not answer, nor does the next): both pass on one route
  const lates = p.steps.flatMap((s) => movesOf(p, s).filter((e) => e.how === "deadline" && !!e.to));
  for (const e of lates) {
    const a = search(p, start, (x) => same(x, e), false);
    if (!a?.node.step) continue;
    for (const s of p.steps)
      for (const f of movesOf(p, s)) {
        if (f.how !== "deadline" || same(e, f)) continue;
        const both = (r: Route) =>
          r.hops.some((h) => same(h.e, e)) && r.hops.some((h) => same(h.e, f));
        if (routes.some(both)) continue;
        const b = search(p, a.node, (x) => same(x, f), false);
        // only what follows from the first: the next step someone else is asked
        if (!b || b.hops.some((h) => !["deadline", "branch", "write"].includes(h.e.how))) continue;
        const node = b.node;
        const two = { ...concat(a, b)!, node };
        add(
          `${kebab(e.step)}-${kebab(s.id)}-both-late`,
          `the deadlines of \`${e.step}\` and \`${s.id}\` both pass`,
          b.node.step ? concat(two, toEnd(b.node)) : two,
        );
      }
  }
  // every decision branch and form answer not yet taken
  for (const s of p.steps)
    for (const e of movesOf(p, s)) {
      // an agent's failure that leads on to a step (one that ends the run has its path above)
      const failure = ["failed", "checkFailed"].includes(e.how) && !!e.to;
      if (
        !failure &&
        !["branch", "answer", "outcome", "decline", "missing", "childFailed"].includes(e.how)
      )
        continue;
      if (routes.some((r) => r.hops.some((h) => same(h.e, e)))) continue;
      const a = search(p, start, (x) => same(x, e), false);
      if (a)
        add(
          nameOf(s.id, saidOf(s, e)),
          `\`${s.id}\` sends \`${e.event}\`${saidOf(s, e) === e.event ? "" : ` (\`${saidOf(s, e)}\`)`}${e.how === "decline" ? ", declined" : ""}`,
          a.node.step ? concat(a, toEnd(a.node)) : a,
        );
    }
  // every arm of a rule's condition: each part of a decision's or a form answer's `||`, each side of a `set`'s
  // ternary, with values that make that arm hold (the route carries them as a patch the paths apply)
  const via = (s: Step, ev: string) =>
    search(p, start, (x) => x.step === s.id && x.event === ev, false);
  const armRoute = (s: Step, ev: string, label: string, why: string, w: Record<string, Json>) => {
    const made = routes.filter((r) => r.patch?.[s.id]).length;
    if (made >= ARMS_PER_STEP) {
      armNotes.push(`${p.name}/${s.id}: ${label} of ${ev} has no path (${ARMS_PER_STEP} a step)`);
      return;
    }
    const a = via(s, ev);
    const r = a ? (a.node.step ? concat(a, toEnd(a.node)) : a) : undefined;
    if (!r) {
      armNotes.push(`${p.name}/${s.id}: no route reaches ${ev} for ${label}`);
      return;
    }
    const k = r.hops.map((h) => `${h.e.step}:${h.e.event}`).join(">") + JSON.stringify(w);
    if (armSig.has(k)) return;
    armSig.add(k);
    let n = `${kebab(s.id)}-${kebab(ev)}-${label}`;
    for (let i = 2; routes.some((x) => x.name === n); i++)
      n = `${kebab(s.id)}-${kebab(ev)}-${label}-${i}`;
    routes.push({
      name: n,
      why,
      hops: r.hops,
      end: r.hops[r.hops.length - 1].e.end ?? r.hops[r.hops.length - 1].e.event,
      patch: { [s.id]: w },
      patchEvent: ev,
    });
  };
  const armSig = new Set<string>();
  for (const s of p.steps) {
    const conds: { ev: string; when: string; kind: string }[] = [
      ...(s.branches ?? [])
        .filter((b) => b.when.trim() !== "true")
        .map((b) => ({ ev: b.event, when: b.when, kind: "branch" })),
      ...(s.answers ?? [])
        .filter((a) => !a.declined && typeof a.when === "string")
        .map((a) => ({ ev: a.event, when: a.when as string, kind: "answer" })),
      ...(s.outcomes ?? [])
        .filter((o) => o.check)
        .map((o) => ({ ev: o.event, when: o.check!, kind: "check" })),
    ];
    for (const c of conds)
      for (const [i, a] of armsOf(c.when).entries()) {
        if (!a.w) {
          armNotes.push(
            `${p.name}/${s.id}: ${c.ev}'s arm ${i + 1} (${a.arm.slice(0, 60)}) has no witness the generator can build`,
          );
          continue;
        }
        armRoute(
          s,
          c.ev,
          `arm-${i + 1}`,
          `\`${s.id}\` sends \`${c.ev}\` by the arm ${i + 1} of its ${c.kind === "check" ? "check" : "condition"}: \`${a.arm.slice(0, 80)}\``,
          a.w,
        );
      }
    // a ternary in a set: each side
    const sets: { ev: string; set?: Record<string, string> }[] = [
      ...(s.answers ?? []).filter((a) => !a.declined).map((a) => ({ ev: a.event, set: a.set })),
      ...(s.branches ?? []).map((b) => ({ ev: b.event, set: b.set })),
      ...(s.outcomes ?? []).map((o) => ({ ev: o.event, set: o.set })),
      ...(s.kind === "write" ? [{ ev: s.event ?? "written", set: s.set }] : []),
    ];
    // what the compiler keeps for itself is no choice of the model's
    const kept = (p.cells ?? []).filter((c) => c.own).map((c) => c.name);
    // the sides of several cells' ternaries that can hold together share a route
    const bundles: { ev: string; w: Record<string, Json>; sides: string[] }[] = [];
    for (const st of sets)
      for (const [cell, x] of Object.entries(st.set ?? {})) {
        const ways = waysOf(x);
        if (ways.length < 2 || kept.some((c) => c === cell || x.includes(`vars.${c}`))) continue;
        for (const way of ways.slice(0, 6)) {
          const said = way
            .map((y) => `${y.neg ? "not " : ""}\`${y.cond.slice(0, 60)}\``)
            .join(", ");
          const w = wayWitness(way);
          if (!w) {
            armNotes.push(`${p.name}/${s.id}: ${cell} has no witness where ${said}`);
            continue;
          }
          const fits = (b: (typeof bundles)[0]) =>
            b.ev === st.ev &&
            Object.entries(w).every(
              ([k, v]) => !(k in b.w) || JSON.stringify(b.w[k]) === JSON.stringify(v),
            );
          let b = bundles.find(fits);
          if (!b) {
            b = { ev: st.ev, w: {}, sides: [] };
            bundles.push(b);
          }
          Object.assign(b.w, w);
          b.sides.push(`\`${cell}\` where ${said}`);
        }
      }
    for (const b of bundles)
      armRoute(
        s,
        b.ev,
        "sets",
        `\`${s.id}\` sets ${b.sides.slice(0, 4).join(", ")}${b.sides.length > 4 ? ` and ${b.sides.length - 4} more` : ""}`,
        b.w,
      );
  }
  // every bounded loop taken twice and then left the normal way (a bound of 2 or more: the bound route spends it)
  for (const l of p.loops ?? []) {
    if (l.bound < 2) continue;
    const a = search(
      p,
      start,
      (e, n) => e.loop?.id === l.id && e.how !== "exhausted" && (n.counts[l.id] ?? 0) === 1,
      false,
    );
    if (!a || !a.node.step) continue;
    const b = search(p, a.node, (e, n) => !e.to && (n.counts[l.id] ?? 0) === 2, false);
    if (b)
      add(
        `${kebab(l.id)}-twice`,
        `loop \`${l.id}\` taken twice, then left before its bound`,
        concat(a, b),
      );
  }
  // two decisions on one cell (a severity): every pair of branches some value takes, on one route
  let pairs = 0;
  const decides = p.steps.filter((s) => s.kind === "decision" && (s.branches ?? []).length > 1);
  const tests = (s: Step) =>
    new Set(
      (s.branches ?? []).flatMap((b) =>
        [...b.when.matchAll(/\b(?:vars|params)\.(\w+)/g)].map((x) => x[1]),
      ),
    );
  for (const s1 of decides)
    for (const s2 of decides) {
      if (s1 === s2 || ![...tests(s1)].some((x) => tests(s2).has(x))) continue;
      for (const e1 of movesOf(p, s1))
        for (const e2 of movesOf(p, s2)) {
          if (e1.how !== "branch" || e2.how !== "branch" || pairs >= 12) continue;
          if (
            routes.some((r) => {
              const i = r.hops.findIndex((h) => same(h.e, e1));
              return i >= 0 && r.hops.slice(i).some((h) => same(h.e, e2));
            })
          )
            continue;
          const a = search(p, start, (x) => same(x, e1), false);
          const b = a?.node.step ? search(p, a.node, (x) => same(x, e2), false) : undefined;
          if (!a || !b) continue;
          pairs++;
          add(
            `${kebab(s1.id)}-${kebab(e1.event)}-${kebab(s2.id)}-${kebab(e2.event)}`,
            `\`${s1.id}\` sends \`${e1.event}\`, then \`${s2.id}\` sends \`${e2.event}\``,
            b.node.step ? concat({ ...concat(a, b)!, node: b.node }, toEnd(b.node)) : concat(a, b),
          );
        }
    }
  // every success end reached through each branch of each decision (the modes, the categories): a route per pair
  // the routes so far do not take, a decision's branch then an end, so each end is reached from each mode
  const successEnds = p.ends.filter((e) => e.success !== false).map((e) => e.event);
  let extra = 0;
  for (const s of p.steps) {
    if (s.kind !== "decision" || (s.branches ?? []).length < 2) continue;
    for (const e of edgesOf(p, s)) {
      if (e.how !== "branch" || !e.to) continue;
      for (const end of successEnds) {
        if (extra >= 24) break;
        if (
          routes.some(
            (r) => r.end === end && r.hops.some((h) => h.e.step === s.id && h.e.event === e.event),
          )
        )
          continue;
        const a = search(p, start, (x) => x.step === s.id && x.event === e.event, false);
        const b =
          a && a.node.step
            ? search(p, a.node, (x) => !x.to && (x.end ?? x.event) === end, false)
            : undefined;
        if (a && b) {
          add(
            `${kebab(s.id)}-${kebab(e.event)}-${kebab(end)}`,
            `\`${s.id}\` sends \`${e.event}\`, then the end \`${end}\``,
            concat(a, b),
          );
          extra++;
        }
      }
    }
  }
  return routes;
}

/** The node a list of hops leads to, or undefined when a hop is not allowed there (a bound spent). */
function replay(p: Process, start: Node, hops: Hop[]): Node | undefined {
  let n: Node | undefined = start;
  for (const h of hops) {
    if (!n || n.step !== h.e.step) return undefined;
    n = stepNext(p, n, h.e);
    if (n?.use) h.use = n.use;
  }
  return n;
}

/**
 * The way the start parameters' own examples lead, every person and agent giving their first answer. `sent`: what
 * the decisions were seen to send, by `Step#visit`; the others are taken by their first branch until a replay tells.
 * Where first answers go round for ever (an agent that always asks one more question), one who is asked again gives
 * an answer they have not given yet.
 */
export function asGivenRoute(
  p: Process,
  sent: Record<string, string>,
  onward = false,
): Route | undefined {
  const round = () => (onward ? undefined : asGivenRoute(p, sent, true));
  const visits: Record<string, number> = {};
  const hops: Hop[] = [];
  let at: string | undefined = entryStep(p, p.start ?? p.steps[0].id);
  while (at && hops.length < 80) {
    const s: Step = stepOf(p, at)!;
    visits[at] = (visits[at] ?? 0) + 1;
    const known: string | undefined = sent[`${at}#${visits[at]}`];
    const given = (x: Edge) => hops.some((h) => h.e.step === s.id && h.e.event === x.event);
    const moves = movesOf(p, s);
    const next =
      onward && !known && visits[at] > 1
        ? moves.find((x) => ["answer", "outcome"].includes(x.how) && !given(x))
        : undefined;
    const e: Edge | undefined =
      next ??
      moves.find((x) =>
        known
          ? x.event === known
          : visits[s.id] === 1 && p.trial?.[s.id]
            ? x.event === p.trial[s.id]
            : ["answer", "outcome", "branch", "join", "write", "wait"].includes(x.how),
      );
    if (!e) return undefined;
    if (visits[at] > 6) return round();
    hops.push({ e, visit: visits[at] });
    at = e.to ? entryStep(p, e.to) : undefined;
  }
  const last = hops.at(-1)?.e;
  if (!last) return undefined;
  if (last.to) return round();
  return {
    name: "as-given",
    why: "the start parameters' examples lead the way, every person and agent giving their first answer",
    hops,
    end: last.end ?? last.event,
    asGiven: true,
  };
}

/** A route that takes another event at one of its decisions, then goes on from there to an end. */
export function strayRoute(p: Process, r: Route, at: number, event: string): Route | undefined {
  const start: Node = { step: r.hops[0].e.step, counts: {}, visits: {} };
  const before = r.hops.slice(0, at);
  const n = replay(p, start, before);
  const e = movesOf(p, stepOf(p, r.hops[at].e.step)!).find((x) => x.event === event);
  if (!n || !e) return undefined;
  // the data already sends this event: no example is asked of it
  const hop: Hop = { e, visit: r.hops[at].visit, use: {} };
  const after = stepNext(p, { ...n, memo: {}, pins: {}, fixed: [] }, e);
  const rest = e.to && after ? search(p, after, (x) => !x.to, false)?.hops : [];
  if (!rest) return undefined;
  const hops = [...before, hop, ...rest];
  const last = hops[hops.length - 1].e;
  return {
    ...r,
    name: `${r.name}-${kebab(event)}`,
    why: `${r.why}; there \`${e.step}\` sends \`${event}\``,
    hops,
    end: last.end ?? last.event,
    insteadOf: [r.name],
  };
}

/** A route whose children do what they do on another. */
export const withChild = (r: Route, from: Route): Route => ({
  ...r,
  name: `${r.name}-${kebab(from.child!.target.step)}`,
  why: `${r.why}; a child sends \`${from.child!.target.event}\` at \`${from.child!.target.step}\``,
  child: from.child,
  none: from.none,
  insteadOf: [r.name],
});

/** Whether two routes take the same steps with the same values. */
export const sameWay = (a: Route, b: Route): boolean => {
  const way = (r: Route) =>
    JSON.stringify([r.patch, r.hops.map((h) => `${h.e.step}:${h.e.event}`)]);
  return way(a) === way(b);
};

/**
 * The route of a form that refuses its answer for what an earlier step wrote: another of its answers sends the work
 * back, the earlier step writes it anew (its patch holds for its first visit alone), and the form then takes it.
 */
export function sentBackRoute(p: Process, r: Route, at: number): Route | undefined {
  const start: Node = { step: r.hops[0].e.step, counts: {}, visits: {} };
  const before = r.hops.slice(0, at);
  const n = replay(p, start, before);
  const { step, event } = r.hops[at].e;
  if (!n) return undefined;
  const patched = Object.keys(r.patch ?? {});
  const left = new Set(patched.flatMap((x) => writesOf(p, stepOf(p, x)!)));
  // round by the step that left it out, or by another that writes the same (a second form to complete the first)
  const mends = (x: string) =>
    patched.includes(x) || writesOf(p, stepOf(p, x)!).some((c) => left.has(c));
  for (const e of movesOf(p, stepOf(p, step)!)) {
    if (e.how !== "answer" || e.event === event || !e.to) continue;
    const after = stepNext(p, n, e);
    const again = after && search(p, after, (x) => x.step === step && x.event === event, false);
    if (!again?.hops.some((h) => mends(h.e.step))) continue;
    // on to an end that is a success where there is one
    const well = (x: Edge) =>
      !x.to && p.ends.find((y) => y.event === (x.end ?? x.event))?.success !== false;
    const rest = again.node.step
      ? (search(p, again.node, well, false) ?? search(p, again.node, (x) => !x.to, false))?.hops
      : [];
    if (!rest) continue;
    const hops = [...before, { e, visit: r.hops[at].visit }, ...again.hops, ...rest];
    const last = hops[hops.length - 1].e;
    return {
      ...r,
      name: `${r.name}-sent-back`,
      why: `${r.why}; \`${step}\` sends it back (\`${e.event}\`), and takes it once it is complete`,
      hops,
      end: last.end ?? last.event,
      insteadOf: [r.name],
    };
  }
  return undefined;
}

/**
 * Routes to a decision's event the data did not lead to at once: back to the decision from where it went instead, or
 * by a step the route left out that writes what the decision reads (a count one more round raises).
 */
export function laterRoutes(p: Process, r: Route, at: number, event: string): Route[] {
  const s = stepOf(p, r.hops[at].e.step)!;
  const wanted = r.hops[at].e.event;
  const start: Node = { step: r.hops[0].e.step, counts: {}, visits: {} };
  const goal = (x: Edge) => x.step === s.id && x.event === wanted;
  const out: Hop[][] = [];
  const finish = (hops: Hop[], n?: Node) => {
    if (!n) return;
    // the wanted event is what the data must send by itself here: its example asks nothing of an earlier step
    const own = hops.map((h) => (goal(h.e) ? { ...h, use: {} } : h));
    const rest = n.step ? search(p, n, (x) => !x.to, false)?.hops : [];
    if (rest) out.push([...own, ...rest]);
  };
  const before = r.hops.slice(0, at);
  const n = replay(p, start, before);
  const e = movesOf(p, s).find((x) => x.event === event);
  const loose = (x: Node): Node => ({ ...x, memo: {}, pins: {}, fixed: [] });
  const after = n && e?.to ? stepNext(p, loose(n), e) : undefined;
  if (after && e) {
    const again = search(p, loose(after), goal, false);
    if (again)
      finish([...before, { e, visit: r.hops[at].visit, use: {} }, ...again.hops], again.node);
  }
  const reads = new Set(allReads(p, s).map((x) => x.name));
  const been = new Set(before.map((h) => h.e.step));
  for (const w of p.steps) {
    if (been.has(w.id) || out.length >= 3 || !writesOf(p, w).some((c) => reads.has(c))) continue;
    for (const x of movesOf(p, w).filter((y) => ["answer", "outcome", "write"].includes(y.how))) {
      const first = search(p, start, (y) => same(y, x), false);
      const then = first?.node.step ? search(p, loose(first.node), goal, false) : undefined;
      if (first && then) finish([...first.hops, ...then.hops], then.node);
      if (out.length >= 3) break;
    }
  }
  return out.map((hops, i) => {
    const last = hops[hops.length - 1].e;
    return {
      name: `${r.name}-later${i ? `-${i + 1}` : ""}`,
      why: `${r.why}, once the data leads there`,
      hops,
      end: last.end ?? last.event,
      insteadOf: [r.name],
    };
  });
}

/** The shortest way of a process to a step's event, by its graph and its decisions' examples; empty when none is found. */
export function shortestTo(p: Process, target: Target): Hop[] {
  const first = entryStep(p, p.start ?? p.steps[0].id)!;
  const at: Node = { step: first, counts: {}, visits: {} };
  return (
    search(p, at, (e) => e.step === target.step && e.event === target.event, false)?.hops ?? []
  );
}

/**
 * What the paths must see one child of a process do, over all of them: every loop spent, every loop and every way
 * back taken twice, every answer, outcome and branch once. How it gets there is found by playing it (children.ts).
 */
export function childTargets(c: Process): { why: string; name: string; target: Target }[] {
  const out: { why: string; name: string; target: Target }[] = [];
  const add = (
    why: string,
    step: string,
    event: string,
    times: number,
    avoid?: string,
    leave?: string[],
  ) =>
    out.push({
      why: `one ${c.name}: ${why}`,
      name: `${kebab(c.name)}-${kebab(step)}-${kebab(event)}${times > 1 ? "-twice" : ""}${leave ? "-left" : ""}`,
      target: { step, event, times, ...(avoid ? { avoid } : {}), ...(leave ? { leave } : {}) },
    });
  for (const l of c.loops ?? [])
    add(
      `loop \`${l.id}\` spent, \`${l.step}\` sends \`${l.exhausted.event}\``,
      l.step,
      l.exhausted.event,
      1,
    );
  for (const l of c.loops ?? [])
    if (l.bound >= 2) {
      add(`loop \`${l.id}\` taken twice`, l.step, l.event, 2, l.exhausted.event);
      // and left by the step that drives it, not by another step's failure
      const s = stepOf(c, l.step)!;
      const others = [...(s.outcomes ?? []), ...(s.answers ?? []), ...(s.branches ?? [])]
        .map((x) => x.event)
        .filter((x) => x !== l.event && x !== l.exhausted.event && !ENGINE_EVENTS.includes(x));
      if (others.length)
        add(
          `loop \`${l.id}\` taken twice, then left by \`${l.step}\``,
          l.step,
          l.event,
          2,
          l.exhausted.event,
          [...new Set(others)],
        );
    }
  // the steps by their distance from the start: an edge to a nearer one goes back
  const at: Record<string, number> = { [entryStep(c, c.start ?? c.steps[0].id)!]: 0 };
  const todo = Object.keys(at);
  for (let id = todo.shift(); id; id = todo.shift())
    for (const e of movesOf(c, stepOf(c, id)!)) {
      const to = e.to ? entryStep(c, e.to) : undefined;
      if (to && at[to] === undefined) {
        at[to] = at[id] + 1;
        todo.push(to);
      }
    }
  const own = (e: Edge) => ["branch", "answer", "outcome", "decline", "deadline"].includes(e.how);
  const moves = c.steps.flatMap((s) => movesOf(c, s)).filter((e) => own(e) && !e.loop);
  const reaches = (from: string, to: string) => {
    const seen = new Set([from]);
    for (const id of seen) {
      if (id === to) return true;
      for (const e of movesOf(c, stepOf(c, id)!)) if (e.to) seen.add(entryStep(c, e.to)!);
    }
    return false;
  };
  for (const e of moves) {
    const to = e.to ? entryStep(c, e.to) : undefined;
    if (to && at[to] <= (at[e.step] ?? 0) && reaches(to, e.step))
      add(`\`${e.step}\` sends \`${e.event}\` back to \`${to}\` twice`, e.step, e.event, 2);
  }
  for (const e of moves) {
    add(`\`${e.step}\` sends \`${e.event}\``, e.step, e.event, 1);
    if (e.how !== "deadline") continue;
    const last = out[out.length - 1];
    last.target.clock = true;
    last.why = `one ${c.name}: \`${e.step}\`'s deadline passes`;
    last.name = `${last.name}-late`;
  }
  for (const s of c.steps)
    if (s.kind === "agent")
      add(`the check sends \`${s.id}\`'s malformed answer back once`, s.id, "revise", 1);
  return out;
}

export type { Model, Step };
export { endOf };
