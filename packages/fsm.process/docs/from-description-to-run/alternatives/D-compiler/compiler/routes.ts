// Routes over the model's graph: the cells written on every route into a step (the data check), covering
// routes to each end and through each loop, and from them the generated paths and their stand-in rows.
import { type Edge, type Json, type Model, type Process, type Step, cellOf, edgesOf, endOf, entryStep, kebab, paramOf, stepOf, writesOf } from "./model.ts";
import { allReads } from "./chart.ts";

/** Whether a spawn's child has an agent (a stand-in made to fail makes the child fail). */
let childCanFail: (s: Step) => boolean = () => false;
export const setChildCanFail = (f: (s: Step) => boolean) => { childCanFail = f; };

/** Whether a decision's last branch pins nothing (two route searches, strict and soft, give more realizable routes). */
let softPins = false;
export const setSoftPins = (v: boolean) => { softPins = v; };

/** For each step, the cells written on every route reaching it (a must-assign fixpoint). */
export function mustWritten(p: Process): Map<string, Set<string>> {
  const all = new Set((p.cells ?? []).map((c) => c.name));
  const start = entryStep(p, p.start ?? p.steps[0].id)!;
  const IN = new Map<string, Set<string>>();
  for (const s of p.steps) IN.set(s.id, s.id === start ? new Set() : new Set(all));
  const preds = new Map<string, { from: string; e: Edge }[]>();
  for (const s of p.steps) for (const e of edgesOf(p, s)) {
    const t = e.to ? entryStep(p, e.to) : undefined;
    if (!t) continue;
    if (!preds.has(t)) preds.set(t, []);
    preds.get(t)!.push({ from: s.id, e });
  }
  for (let round = 0; round < 200; round++) {
    let changed = false;
    for (const s of p.steps) {
      if (s.id === start && !(preds.get(s.id) ?? []).length) continue;
      const ins = (preds.get(s.id) ?? []).map(({ from, e }) => new Set([...IN.get(from)!, ...e.writes]));
      if (s.id === start) ins.push(new Set());
      if (!ins.length) continue;
      const next = new Set([...ins[0]].filter((x) => ins.every((i) => i.has(x))));
      const prev = IN.get(s.id)!;
      if (next.size !== prev.size || [...next].some((x) => !prev.has(x))) { IN.set(s.id, next); changed = true; }
    }
    if (!changed) break;
  }
  return IN;
}

// ---------------------------------------------------------------------------------------------
// Samples from schemas: deterministic values a stand-in returns and a path answers with.

const words = (name: string) => name.replace(/\.[a-z]+$/, "").replace(/[/_-]/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
export function sample(schema: Json, name: string, i = 1): Json {
  const s = schema ?? { type: "string" };
  if (s.example !== undefined) return s.example;
  if (s.default !== undefined) return s.default;
  if (s.enum) return s.enum[0];
  switch (s.type) {
    case "integer": return Math.max(s.minimum ?? 1, 1) + (i - 1);
    case "number": return Math.max(s.minimum ?? 1, 1) + (i - 1);
    case "boolean": return true;
    case "array": { const n = Math.max(s.minItems ?? 2, 1); return Array.from({ length: Math.min(n, 3) }, (_, k) => sample(s.items, name.replace(/s$/, ""), k + 1)); }
    case "object": { const o: Json = {}; for (const [k, v] of Object.entries(s.properties ?? {})) o[k] = sample(v, k, i); return o; }
    default: {
      const base = `${words(name)} ${i}`;
      return s.format === "date" ? `2026-01-0${Math.min(i, 9)}` : s.format === "uri" ? `https://example.org/${kebab(name)}-${i}` : base.charAt(0).toUpperCase() + base.slice(1);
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

export type Hop = { e: Edge; visit: number };
type Node = { step: string; counts: Record<string, number>; visits: Record<string, number>; memo?: Record<string, string>; pins?: Record<string, string> };
const cost = (e: Edge) => ({ answer: 1, branch: 1, outcome: 1, join: 1, write: 1, exhausted: 1, decline: 3, deadline: 4, revise: 6, checkFailed: 20, missing: 30, failed: 40, childFailed: 60, timedOut: 1e9 })[e.how];

/** Which edges a route may take: expiry only on a short `after` or a parameter's `at`; never a timeout. */
function usable(p: Process, e: Edge, child: boolean): boolean {
  const s = stepOf(p, e.step)!;
  if (e.how === "timedOut") return false;
  if (e.how === "deadline") {
    if (s.deadline?.at) return !!paramOf(p, s.deadline.at);
    const ms = durationMs(s.deadline?.after ?? "");
    return ms !== undefined && ms <= 5000;
  }
  if (child) return ["answer", "branch", "write", "join", "exhausted"].includes(e.how) || (e.how === "outcome" && s.outcomes?.[0]?.event === e.event);
  // a child stopping short (its first item declines, the others go on) and a child failing (its agent cannot
  // work): both generated through the first item's or every item's own route
  if (e.how === "childFailed") return childCanFail(s);
  if (e.how === "missing") return true;
  return true;
}
export const durationMs = (d: string): number | undefined => {
  const m = /^(\d+)(ms|s|m|h|d)$/.exec(d.trim());
  return m ? Number(m[1]) * ({ ms: 1, s: 1e3, m: 6e4, h: 36e5, d: 864e5 } as Json)[m[2]] : undefined;
};

/** The cells an event of a step sets to a literal (JSON text of the value). */
function literalSets(s: Step, e: Edge): Record<string, string> {
  const ev = e.how === "exhausted" ? e.loop!.event : e.event;
  const sets = [...(s.answers ?? []).filter((a) => a.event === ev && !a.declined).map((a) => a.set), ...(s.outcomes ?? []).filter((o) => o.event === ev).map((o) => o.set), ...(s.kind === "write" ? [s.set] : [])].filter(Boolean);
  if (sets.length !== 1) return {};
  const out: Record<string, string> = {};
  for (const [k, x] of Object.entries(sets[0] ?? {})) { const m = /^\s*("(?:[^"\\]|\\.)*"|true|false|-?\d+(?:\.\d+)?)\s*$/.exec(x); if (m) out[k] = JSON.stringify(JSON.parse(m[1])); }
  // a form answer's own condition fixes the fields it tests: a cell set from such a field is pinned to it
  const a = (s.answers ?? []).find((x) => x.event === ev && !x.declined);
  if (a && a.when && typeof a.when === "object") for (const [k, x] of Object.entries(a.set ?? {})) {
    const f = /^\s*(?:trim\(\s*)?answer\.(\w+)\s*\)?\s*$/.exec(x)?.[1];
    const v = f ? (a.when as Record<string, unknown>)[f] : undefined;
    if (v !== undefined && !Array.isArray(v)) out[k] = JSON.stringify(v);
  }
  return out;
}

function stepNext(p: Process, n: Node, e: Edge): Node | undefined {
  const s = stepOf(p, e.step)!;
  const counts = { ...n.counts };
  const rk = `rounds:${s.id}`;
  if (e.loop) {
    const c = counts[e.loop.id] ?? 0;
    if (e.how === "exhausted") { if (c < e.loop.bound) return undefined; }
    else { if (c >= e.loop.bound) return undefined; counts[e.loop.id] = c + 1; }
  }
  const max = (s.rounds ?? 3) - 1;
  if (e.how === "revise") { if ((counts[rk] ?? 0) >= max) return undefined; counts[rk] = (counts[rk] ?? 0) + 1; }
  else if (e.how === "checkFailed") { if ((counts[rk] ?? 0) < max) return undefined; delete counts[rk]; }
  else delete counts[rk];
  // a decision whose data no step rewrote since its last visit decides as it did then
  const memo = { ...(n.memo ?? {}) };
  const pins = { ...(n.pins ?? {}) };
  if (s.kind === "decision") {
    if (memo[s.id] !== undefined && memo[s.id] !== e.event && e.how !== "exhausted") return undefined;
    memo[s.id] = e.event;
    // two decisions on one unchanged value agree: the branch's example may not contradict a value pinned earlier
    // (the last branch takes whatever the others leave: its example is one witness among many, so it pins nothing)
    const bs = s.branches ?? [];
    const isDefault = softPins && bs.length > 0 && bs[bs.length - 1].event === e.event;
    const ex = isDefault ? {} : bs.find((b) => b.event === e.event)?.example ?? {};
    for (const [k, v] of Object.entries(ex)) { const j = JSON.stringify(v); if (pins[k] !== undefined && pins[k] !== j) return undefined; }
    for (const [k, v] of Object.entries(ex)) pins[k] = JSON.stringify(v);
  } else {
    const w = new Set(writesOf(p, s));
    for (const d of p.steps) if (d.kind === "decision" && memo[d.id] !== undefined && allReads(p, d).some((r) => w.has(r.name))) delete memo[d.id];
    for (const k of Object.keys(pins)) if (w.has(k)) delete pins[k];
    // a value this event sets to a literal (an agent's outcome setting mode to "move") is pinned too
    for (const [k, v] of Object.entries(literalSets(s, e))) pins[k] = v;
  }
  const visits = { ...n.visits, [s.id]: (n.visits[s.id] ?? 0) + 1 };
  const to = e.to ? entryStep(p, e.to)! : "";
  return { step: to, counts, visits, memo, pins };
}

/** The cheapest route from a node to an edge that `goal` accepts. */
function search(p: Process, from: Node, goal: (e: Edge, n: Node) => boolean, child: boolean, maxLen = 40, allow?: (e: Edge) => boolean): { hops: Hop[]; node: Node } | undefined {
  type Item = { node: Node; hops: Hop[]; c: number };
  const queue: Item[] = [{ node: from, hops: [], c: 0 }];
  const best = new Map<string, number>();
  while (queue.length) {
    queue.sort((a, b) => a.c - b.c || a.hops.length - b.hops.length);
    const it = queue.shift()!;
    if (it.hops.length > maxLen) continue;
    const key = `${it.node.step}|${JSON.stringify(it.node.counts)}|${JSON.stringify(it.node.memo ?? {})}|${JSON.stringify(it.node.pins ?? {})}`;
    if ((best.get(key) ?? Infinity) <= it.c && it.hops.length) continue;
    best.set(key, it.c);
    const s = stepOf(p, it.node.step);
    if (!s) continue;
    for (const e of edgesOf(p, s)) {
      if (!usable(p, e, child) || (allow && !allow(e))) continue;
      const nx = stepNext(p, it.node, e);
      if (!nx) continue;
      const hops = [...it.hops, { e, visit: (it.node.visits[s.id] ?? 0) + 1 }];
      if (goal(e, it.node)) return { hops, node: nx };
      if (!e.to) continue;
      queue.push({ node: nx, hops, c: it.c + cost(e) });
    }
  }
  return undefined;
}

export type Route = { name: string; why: string; hops: Hop[]; end: string; repeat?: boolean; child?: Record<string, Hop[]> };

/** Covering routes of a root process: one per end, one through each loop, one exhausting each bound. */
export function coveringRoutes(p: Process): Route[] {
  const start: Node = { step: entryStep(p, p.start ?? p.steps[0].id)!, counts: {}, visits: {} };
  const routes: Route[] = [];
  const sig = new Set<string>();
  const success = new Set(p.ends.filter((e) => e.success !== false).map((e) => e.event));
  const add = (name: string, why: string, r?: { hops: Hop[] }) => {
    if (!r) return;
    const last = r.hops[r.hops.length - 1].e;
    const k = r.hops.map((h) => `${h.e.step}:${h.e.event}`).join(">");
    if (sig.has(k)) return;
    sig.add(k);
    let n = name;
    for (let i = 2; routes.some((x) => x.name === n); i++) n = `${name}-${i}`;
    routes.push({ name: n, why, hops: r.hops, end: last.end ?? last.event });
  };
  const toEnd = (from: Node) => search(p, from, (e) => !e.to && success.has(e.end ?? ""), false) ?? search(p, from, (e) => !e.to, false);
  const concat = (a?: { hops: Hop[]; node: Node }, b?: { hops: Hop[] }) => (a && b ? { hops: [...a.hops, ...b.hops] } : undefined);
  // every end
  const ends = [...p.ends.map((e) => e.event), "checkFailed", "failed"];
  for (const end of ends) {
    const r = search(p, start, (e) => !e.to && (e.end ?? e.event) === end, false);
    if (r) add(kebab(end), `the shortest route to the end \`${end}\``, r);
  }
  // every bound: round the loop to its bound, then on
  for (const l of p.loops ?? []) {
    const a = search(p, start, (e, n) => e.how === "exhausted" && e.loop?.id === l.id && (n.counts[l.id] ?? 0) >= l.bound, false);
    if (a) add(`${kebab(l.id)}-bound`, `loop \`${l.id}\` taken ${l.bound} time(s), then \`${l.exhausted.event}\``, a.node.step ? concat(a, toEnd(a.node)) : a);
  }
  // every edge back to an earlier step (a person's loop): once round, then to an end
  const order = new Map<string, number>();
  { const q = [start.step]; while (q.length) { const x = q.shift()!; if (order.has(x)) continue; order.set(x, order.size); const s = stepOf(p, x); if (s) for (const e of edgesOf(p, s)) { const t = e.to ? entryStep(p, e.to) : undefined; if (t && !order.has(t)) q.push(t); } } }
  for (const s of p.steps) for (const e of edgesOf(p, s)) {
    if (!e.to || e.how === "revise" || e.how === "exhausted") continue;
    const t = entryStep(p, e.to)!;
    if ((order.get(t) ?? 0) > (order.get(s.id) ?? 0)) continue;
    if (routes.some((r) => r.hops.some((h) => h.e.step === s.id && h.e.event === e.event))) continue;
    const a = search(p, start, (x) => x.step === s.id && x.event === e.event, false);
    if (!a) continue;
    // a loop a person drives goes round twice, the second round with the same answers (the repeat of a round)
    const at = a.hops.findIndex((h) => h.e.step === t || entryStep(p, h.e.step) === t);
    const round = at >= 0 ? a.hops.slice(at) : [];
    const twice = round.length && !e.loop ? { hops: [...a.hops, ...round.map((h) => ({ e: h.e, visit: h.visit + 1 }))] } : undefined;
    const node2 = twice ? replay(p, start, twice.hops) : undefined;
    const r = twice && node2 ? concat({ ...twice, node: node2 }, toEnd(node2)) : concat(a, toEnd(a.node));
    if (r) { add(`${kebab(s.id)}-${kebab(e.event)}`, `\`${s.id}\` sends \`${e.event}\` back to \`${t}\`${twice && node2 ? " twice, the second round with the same answers" : " once"}`, r); if (twice && node2) routes[routes.length - 1].repeat = true; }
  }
  // every agent step's check failing once, then the work going on: the send-back and its reason
  for (const s of p.steps) if (s.kind === "agent") {
    const a = search(p, start, (x) => x.step === s.id && x.how === "revise", false);
    if (a && a.node.step) add(`${kebab(s.id)}-revised`, `\`${s.id}\`'s check sends a malformed answer back once`, concat(a, toEnd(a.node)));
  }
  // every decision branch and form answer not yet taken
  for (const s of p.steps) for (const e of edgesOf(p, s)) {
    if (!["branch", "answer", "outcome", "decline", "missing", "childFailed"].includes(e.how)) continue;
    if (routes.some((r) => r.hops.some((h) => h.e.step === s.id && h.e.event === e.event))) continue;
    const a = search(p, start, (x) => x.step === s.id && x.event === e.event, false);
    if (a) add(`${kebab(s.id)}-${kebab(e.event)}`, `\`${s.id}\` sends \`${e.event}\``, a.node.step ? concat(a, toEnd(a.node)) : a);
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
        if (routes.some((r) => r.end === end && r.hops.some((h) => h.e.step === s.id && h.e.event === e.event))) continue;
        const a = search(p, start, (x) => x.step === s.id && x.event === e.event, false);
        const b = a && a.node.step ? search(p, a.node, (x) => !x.to && (x.end ?? x.event) === end, false) : undefined;
        if (a && b) { add(`${kebab(s.id)}-${kebab(e.event)}-${kebab(end)}`, `\`${s.id}\` sends \`${e.event}\`, then the end \`${end}\``, concat(a, b)); extra++; }
      }
    }
  }
  return routes;
}

/** The node a list of hops leads to, or undefined when a hop is not allowed there (a bound spent). */
function replay(p: Process, start: Node, hops: Hop[]): Node | undefined {
  let n: Node | undefined = start;
  for (const h of hops) { if (!n || n.step !== h.e.step) return undefined; n = stepNext(p, n, h.e); }
  return n;
}

/** Routes of a child through each of its loops, bounds and branches that its default route does not take, each to an end the parent joins on. */
export function childCovering(c: Process, ends: string[]): { why: string; hops: Hop[] }[] {
  const start: Node = { step: entryStep(c, c.start ?? c.steps[0].id)!, counts: {}, visits: {} };
  const base = childRoute(c, ends) ?? [];
  const taken = (hs: Hop[], e: Edge) => hs.some((h) => h.e.step === e.step && h.e.event === e.event);
  const out: { why: string; hops: Hop[] }[] = [];
  const toJoin = (n: Node) => search(c, n, (e) => !e.to && ends.includes(e.end ?? e.event), false);
  for (const l of c.loops ?? []) {
    const a = search(c, start, (e, n) => e.how === "exhausted" && e.loop?.id === l.id && (n.counts[l.id] ?? 0) >= l.bound, false);
    const b = a && (a.node.step ? toJoin(a.node) : { hops: [] });
    if (a && b) out.push({ why: `in each ${c.name}, loop \`${l.id}\` taken ${l.bound} time(s), then \`${l.exhausted.event}\``, hops: [...a.hops, ...b.hops] });
  }
  for (const s of c.steps) for (const e of edgesOf(c, s)) {
    if (!["branch", "answer", "outcome"].includes(e.how) || taken(base, e) || out.some((o) => taken(o.hops, e))) continue;
    const a = search(c, start, (x) => x.step === s.id && x.event === e.event, false);
    const b = a && (a.node.step ? toJoin(a.node) : undefined);
    if (a && b) out.push({ why: `in each ${c.name}, \`${s.id}\` sends \`${e.event}\``, hops: [...a.hops, ...b.hops] });
  }
  return out;
}

/** The cheapest route from a start node to an edge `goal` accepts, any edge allowed (a child's way to stop short). */
export function searchRoute(c: Process, start: { step: string; counts: Record<string, number>; visits: Record<string, number> }, goal: (e: Edge) => boolean): Hop[] | undefined {
  return search(c, start, (e) => goal(e), false)?.hops;
}

/** A child's route to one of the ends its parent joins on, through forms and first outcomes only. */
export function childRoute(c: Process, ends: string[], decide?: (step: string) => string | undefined): Hop[] | undefined {
  const start: Node = { step: entryStep(c, c.start ?? c.steps[0].id)!, counts: {}, visits: {} };
  // a decision on the child's parameters goes the way they decide (each item its own branch)
  const allow = decide ? (e: Edge) => { if (stepOf(c, e.step)?.kind !== "decision") return true; const d = decide(e.step); return d === undefined || d === e.event; } : undefined;
  return search(c, start, (e) => !e.to && ends.includes(e.end ?? e.event), true, 40, allow)?.hops;
}

export { endOf };
export type { Step, Model };
