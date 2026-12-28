// The children of a spawn, played on the generated data with the engine's own tables and no run: each child from its
// exact parameters, its forms answered, its agents on their stand-in rows, its shared files kept for the parent. A
// child goes the first way that reaches the end its parent's event needs; where that takes other agent answers than
// the default rows, the rows are written for the path.
import {
  defaultRow,
  formAnswers,
  type GenPath,
  type Given,
  givenTo,
  malformedRow,
  outcomeRow,
  type PlanStep,
  type Row,
  type Target,
} from "./artifacts.ts";
import { askIdOf } from "./chart.ts";
import {
  answerOf,
  type Edge,
  ENGINE_EVENTS,
  entryStep,
  type Json,
  type Model,
  movesOf,
  type Process,
  type Step,
  stepOf,
} from "./model.ts";

export type Tables = (process: string, step: string) => Json | undefined;
export type Child = {
  key: string;
  process: string;
  parameters: Json;
  end: string;
  /** `Step:event`, in order. */
  route: string[];
  visits: Record<string, number>;
  answers: Json[];
  /** Its instance in the run: `root.2`. */
  id: string;
  /** The children it had itself, and theirs. */
  kids: Child[];
  /** What each form showed: `ask#n` → values of the run. */
  forms: Record<string, string[]>;
  /** `Process/Step` of each form whose deadline passed, its own children's too. */
  late: string[];
};
export type Played = {
  children: Child[];
  shared: Record<string, string>;
  /** The stand-in rows the way of a child's own children counts on: kept only where that way is taken. */
  emitted: Emitted[];
  /** What each agent of theirs is given. */
  given: Given;
  stuck?: string;
};

type Emitted = { process: string; step: string; row: Row };
type State = {
  step: string;
  vars: Json;
  files: Record<string, string>;
  shared: Record<string, string>;
  visits: Record<string, number>;
  opened: Record<string, number>;
  reason: string;
  route: string[];
  answers: Json[];
  kids: Child[];
  forms: Record<string, string[]>;
  emitted: Emitted[];
  given: Given;
  late: string[];
};
type Goal = {
  ends: (end: string) => boolean;
  target?: Target;
  /** Every agent fails at its first call. */
  failAgent?: boolean;
  /** An agent may be sent back until its rounds are spent. */
  spendRounds?: boolean;
};
type Found = State & { end: string; taken: number };

/** The most steps tried for one child, and the price of a way that needs more than the shortest route's defaults. */
const STEPS = 1500;
const OTHER_ANSWER = 0.3;
const WRITTEN_ROW = 3;

const FAILS: Row = { fail: "The stand-in could not work on this generated path." };
/** The reason the engine tells the next step when an agent could not work. */
export const failedReason = (row?: Row) => `the agent failed: ${row?.fail ?? FAILS.fail}`;
/** A stand-in row as lib/standins.ts plays it: text as it is, any other value as JSON. */
export const fill = (v: Json, visit: number, vars: Json = {}): Json =>
  typeof v === "string"
    ? v.replace(/\{\{visit\}\}/g, String(visit)).replace(/\{\{inputs\.(\w+)\}\}/g, (_, k) => {
        const x = vars[k];
        return x === undefined ? "" : typeof x === "string" ? x : JSON.stringify(x);
      })
    : Array.isArray(v)
      ? v.map((x) => fill(x, visit, vars))
      : v && typeof v === "object"
        ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x, visit, vars)]))
        : v;

/** The short parameters of a child, which its examples can follow. */
const wordsOf = (p: Process, st: { vars: Json }) => {
  const own = (p.parameters ?? [])
    .filter((x) => typeof st.vars[x.name] === "string" && st.vars[x.name].length < 60)
    .map((x) => `${x.name} '${st.vars[x.name]}'`);
  return own.length
    ? ` (this child has ${own.join(", ")}: an example can hold {{inputs.<parameter>}} to fit every child)`
    : "";
};

/** How often a target's events are sent: its own, then one that leaves the loop. */
const needed = (t: Target) => t.times + (t.leave ? 1 : 0);

export function playChildren(
  engine: Json,
  tables: Tables,
  m: Model,
  g: GenPath,
  ps: PlanStep,
  spawns: { key: string; process: string; parameters: Json }[],
  shared0: Record<string, string>,
  first: number,
  parent = "root",
  depth = 0,
  // what children were found to do on this path: a child's own children are asked for again on every way it tries
  known: Map<string, Found | undefined> = new Map(),
): Played {
  const { evaluateTable, evaluateEntry } = engine;
  const wish = ps.child ?? { goal: "join", ends: [] };
  let deepest: string[] = [];
  /** The examples a step's own check refuses, by step and event: what such an example leads to is not reached. */
  const refusals = new Map<string, string>();

  const rowOf = (p: Process, s: Step, st: State, emitted: Emitted[], id: string): Row => {
    const visit = st.visits[s.id];
    const own = [
      ...(g.rows[p.name]?.[s.id] ?? []),
      ...emitted.filter((x) => x.process === p.name && x.step === s.id).map((x) => x.row),
    ];
    const hit = own.find(
      (r) =>
        (r.attempt === undefined || r.attempt === visit) &&
        (r.when?.instance === undefined || r.when.instance === id),
    );
    if (!hit && !plays.has(s)) plays.set(s, defaultRow(m, p, s));
    return fill(hit ?? plays.get(s), visit, st.vars);
  };

  /** The states one step leads to from `st0`, each with its price; an end closes the walk. */
  function expand(p: Process, st0: Found, goal: Goal, id: string): { st: Found; cost: number }[] {
    const out: { st: Found; cost: number }[] = [];
    const s = stepOf(p, st0.step);
    const table = s && tables(p.name, s.id);
    if (!s || !table) return out;
    const visit = (st0.visits[s.id] ?? 0) + 1;
    const st = { ...st0, visits: { ...st0.visits, [s.id]: visit } };
    const moves = movesOf(p, s);
    /** The target, where this step is the one it names. */
    const targeted = (x: Step, y: Goal) =>
      y.target?.step === x.id && (y.target.process ?? p.name) === p.name ? y.target : undefined;
    const base = (over: Json): Json => ({
      vars: { ...st.vars },
      files: { ...st.files },
      forms: {},
      children: [],
      shared: st.shared,
      state: { visit, enteredAt: 0, key: s.id, reason: st.reason },
      ...over,
    });
    const say = (why: string) => {
      if (st.route.length >= deepest.length) deepest = [...st.route, `${s.id} ${why}`];
    };
    const go = (event: string, over: Partial<Found>, cost = 0, reason = "") => {
      const e = moves.find((x) => x.event === event);
      const t = targeted(s, goal);
      const hit =
        !!t &&
        (!t.clock || (over.late?.length ?? 0) > st.late.length) &&
        (st.taken < t.times
          ? t.event === event
          : !!t.leave?.includes(event) && st.taken === t.times);
      if (t?.avoid === event) return;
      const nx: Found = {
        ...st,
        ...over,
        route: [...st.route, `${s.id}:${event}`],
        reason,
        taken: (over.taken ?? st.taken) + (hit ? 1 : 0),
        step: e?.to ? (entryStep(p, e.to) ?? "") : "",
        end: e?.to ? "" : (e?.end ?? event),
      };
      if (nx.end && !goal.ends(nx.end)) say(`ends ${nx.end}`);
      else if (nx.end && goal.target && nx.taken < needed(goal.target)) say(`ends ${nx.end}`);
      else out.push({ st: nx, cost: 1 + cost });
    };
    const tried = (data: Json, over: Partial<Found>, cost = 0, meant?: string) => {
      const res = evaluateTable(table, data);
      const ev = res.proposal?.event;
      if (meant && ev === "revise" && s.outcomes?.some((o) => o.event === meant))
        refusals.set(
          `${s.id}'s example for ${meant}`,
          `${String(res.proposal.facts?.reason ?? "").slice(0, 200)}${wordsOf(p, st)}`,
        );
      if (ev === undefined) say(res.failure ? String(res.failure).slice(0, 120) : "sends nothing");
      else
        go(
          ev,
          { ...over, vars: { ...data.vars, ...(res.proposal.assign ?? {}) } },
          cost,
          String(res.proposal.facts?.reason ?? ""),
        );
    };

    if (s.kind === "wait") {
      const e = moves.find((x) => x.how === "wait");
      if (e) go(e.event, {});
      return out;
    }
    const entry = evaluateEntry(table, base({}));
    if (entry.problems.length) {
      say(`fails on entry: ${entry.problems[0]}`);
      return out;
    }
    if (s.kind === "form") {
      const ask = askIdOf(s);
      const n = (st.opened[ask] ?? 0) + 1;
      const text = String(entry.forms.find((f: Json) => f.id === ask)?.message ?? "");
      const shown = Object.values(st.vars).filter(
        (v): v is string =>
          typeof v === "string" &&
          v.length >= 3 &&
          !v.includes("\n") &&
          !v.startsWith("/") &&
          text.includes(v),
      );
      const over = {
        opened: { ...st.opened, [ask]: n },
        forms: shown.length
          ? { ...st.forms, [`${ask}#${n}`]: [...new Set(shown)].slice(0, 3) }
          : st.forms,
      };
      const passed = st.late.includes(`${p.name}/${s.id}`);
      const request = `${id}/${s.id}/${passed ? `${visit}/` : ""}${ask}`;
      const ways = moves.filter((e) => ["answer", "decline", "deadline"].includes(e.how));
      ways.forEach((e, i) => {
        // a deadline is waited for only where the path asks for it
        if (e.how === "deadline" && targeted(s, goal)?.event !== e.event) return;
        const made = formAnswers(p, s, e, visit, { ...st.vars }, {}, {}, n).answer;
        const cells = (e.how === "decline" ? undefined : answerOf(s, e)?.set) ?? {};
        const values = made?.value
          ? [made.value, ...variants(p, cells, "answer").map((v) => ({ ...made.value, ...v }))]
          : [undefined];
        values.forEach((value, v) => {
          const answer = made && (value ? { ...made, value } : made);
          if (answer && refusal(s, answer)) return;
          const form =
            e.how === "deadline"
              ? { status: "expired", value: {}, reason: "" }
              : answer?.decline
                ? { status: "declined", value: {}, reason: answer.decline }
                : { status: "answered", value: answer?.value ?? {}, reason: "" };
          tried(
            base({ forms: { [ask]: form } }),
            {
              ...over,
              answers: answer ? [...st.answers, { ...answer, request }] : st.answers,
              ...(e.how === "deadline" ? { late: [...st.late, `${p.name}/${s.id}`] } : {}),
            },
            // a person who sends the same event is quicker than the clock
            e.how === "deadline" ? 2 * OTHER_ANSWER : i || v ? OTHER_ANSWER : 0,
          );
        });
      });
      return out;
    }
    if (s.kind === "agent") {
      const emit = (row: Row, attempt = visit): Emitted => ({
        process: p.name,
        step: s.id,
        // for this child alone: its siblings, and one spawned for the same item later, play their own
        row: { when: { path: g.name, instance: id }, attempt, ...row },
      });
      const play = (row: Row, emitted: Emitted[], cost: number, made = true) => {
        const files = { ...st.files };
        const r = fill(row, visit, st.vars);
        for (const [k, v] of Object.entries(r.files ?? {})) files[k] = String(v);
        const vars = { ...st.vars, ...(r.outputs ?? {}) };
        const now = givenTo(m, p, s, st);
        tried(
          base({ vars, files }),
          { emitted, files, given: { ...st.given, [`${id}/${s.id}#${visit}`]: now } },
          cost,
          // another answer than the model's own example may well be refused
          made ? r.outputs?.event : undefined,
        );
      };
      if (goal.failAgent) {
        go("failed", { emitted: [...st.emitted, emit(FAILS)] }, 0, failedReason());
        return out;
      }
      const row = rowOf(p, s, st, st.emitted, id);
      if (row.fail) go("failed", {}, 0, failedReason(row));
      else play(row, st.emitted, 0);
      // another answer of this agent, written for the path; not where a row of the path is already fixed
      if ((g.rows[p.name]?.[s.id] ?? []).some((r) => !r.when?.instance)) return out;
      const wanted = targeted(s, goal)
        ? goal.target!.event
        : // the target stands behind this agent's failure, at once or past the step that sends the failure on
          ENGINE_EVENTS.find((ev) => {
            const to = stepOf(p, s.next[ev] ?? "");
            return (
              !!to &&
              !!goal.target &&
              (to.id === goal.target.step ||
                (/^\(engine\)/.test(to.src ?? "") &&
                  Object.values(to.next).includes(goal.target.step)))
            );
          });
      if (wanted === "failed")
        go("failed", { emitted: [...st.emitted, emit(FAILS)] }, 0, failedReason());
      const bad = malformedRow(p, s, s.outcomes![0].event, visit);
      // what an earlier step left stands in for a value the answer leaves out: only an unknown event is refused then
      const first = s.outcomes![0];
      const there = (c: string) => st.vars[c] !== undefined || st.files[c] !== undefined;
      if (first.requires?.length && bad.outputs?.event === first.event && !first.counterExample)
        if (first.requires.every(there)) bad.outputs = { event: `${first.event}Unchecked` };
      // the engine keeps what a refused answer returned
      const kept = {
        vars: { ...st.vars, ...(bad.outputs ?? {}) },
        files: { ...st.files, ...(bad.files ?? {}) },
        given: { ...st.given, [`${id}/${s.id}#${visit}`]: givenTo(m, p, s, st) },
      };
      // and tells the next visit, or the next step, what was wrong with it
      const refused = () =>
        String(
          evaluateTable(table, base({ vars: kept.vars, files: kept.files })).proposal?.facts
            ?.reason ?? "",
        );
      if (wanted === "revise")
        go("revise", { ...kept, emitted: [...st.emitted, emit(bad)] }, 0, refused());
      if (wanted === "checkFailed" || goal.spendRounds) {
        const rounds = s.rounds ?? 3;
        const spent = Array.from({ length: rounds }, (_, i) => emit(bad, visit + i));
        go(
          "checkFailed",
          {
            ...kept,
            emitted: [...st.emitted, ...spent],
            visits: { ...st.visits, [s.id]: visit + rounds - 1 },
          },
          2 * WRITTEN_ROW,
          refused(),
        );
      }
      for (const o of s.outcomes ?? []) {
        const made = outcomeRow(p, s, o.event, visit);
        const cells = {
          ...Object.fromEntries((s.writes ?? []).map((w) => [w, `outputs.${w}`])),
          ...(o.set ?? {}),
        };
        const rows: Row[] = variants(p, cells, "outputs").map((v) => ({
          ...made,
          outputs: { ...made.outputs, ...v },
        }));
        if (o.event !== row.outputs?.event) rows.unshift(made);
        for (const r of rows) play(r, [...st.emitted, emit(r)], WRITTEN_ROW, r === made);
      }
      return out;
    }
    if (s.kind === "spawn") {
      if (depth >= 3) return out;
      // a target of its own children is asked of them, on whichever of the spawn's events they lead to
      const theirs =
        goal.target?.process &&
        st.taken < needed(goal.target) &&
        spawnsOf(m, s.spawn!.process).has(goal.target.process)
          ? goal.target
          : undefined;
      const goals = s.spawn!.missing ? ["join", "missing"] : ["join"];
      for (const wish of goals.flatMap((how) => [
        ...(theirs ? [{ how, target: theirs }] : []),
        { how, target: undefined },
      ])) {
        const got = playChildren(
          engine,
          tables,
          m,
          g,
          {
            step: s.id,
            event: "",
            how: wish.how,
            visit,
            child: {
              goal: wish.how,
              ends: s.spawn!.join.ends,
              ...(wish.target ? { target: wish.target } : {}),
            },
          },
          entry.spawns,
          st.shared,
          // numbered on from the children it had on an earlier visit
          1 + st.kids.filter((k) => k.id.split(".").length === id.split(".").length + 1).length,
          id,
          depth + 1,
          known,
        );
        if (got.stuck) say(got.stuck);
        else
          tried(
            base({ children: asChildren(got.children), shared: got.shared }),
            {
              shared: got.shared,
              answers: [...st.answers, ...got.children.flatMap((c) => c.answers)],
              emitted: [...st.emitted, ...got.emitted],
              given: { ...st.given, ...got.given },
              kids: [...st.kids, ...got.children.flatMap((c) => [c, ...c.kids])],
              late: [...st.late, ...got.children.flatMap((c) => c.late)],
              ...(wish.target ? { taken: st.taken + needed(wish.target) } : {}),
            },
            wish.how === "join" ? 0 : OTHER_ANSWER,
          );
      }
      return out;
    }
    const files = { ...st.files };
    const shared = { ...st.shared };
    for (const w of entry.writes) (w.shared ? shared : files)[w.path] = w.content;
    tried(base({ files, shared }), { files, shared });
    return out;
  }

  /** The cheapest way from the child's start to the goal: best first, by the steps taken and those still ahead. */
  function search(p: Process, start: Found, goal: Goal, id: string): Found | undefined {
    const { target, failAgent, spendRounds } = goal;
    // the rows of the path change only between the children of the root
    const wanted = [
      p.ends.map((e) => goal.ends(e.event)),
      ENGINE_EVENTS.map(goal.ends),
      target,
      failAgent,
      spendRounds,
    ];
    const key = JSON.stringify([p.name, id, start.vars, start.shared, wanted]);
    if (known.has(key)) return known.get(key);
    // what one child cannot do, another cannot that differs only in what decides nothing, or in its number where no
    // row is for one instance alone
    const one = [...spawnsOf(m, p.name)].some((x) =>
      Object.values(g.rows[x] ?? {}).some((rows) => rows.some((r) => r.when?.instance)),
    );
    const none = JSON.stringify(["none", p.name, one ? id : "", sameAs(p, start), wanted]);
    if (known.has(none)) return undefined;
    const hit = searched(p, start, goal, id);
    known.set(hit ? key : none, hit);
    return hit;
  }

  /**
   * A state as the search tells it from others: by the values the rules of the steps ahead decide on, by which of the
   * others are there at all, and by the visits of the steps ahead where a rule or a row of the path counts them. What no rule ahead reads only makes
   * more ways that end alike.
   */
  function sameAs(p: Process, st: Found): string {
    const { read, counted, ahead, shared, visit } = readAhead(tables, p, st.step);
    const cells = (x: Json) =>
      Object.keys(x)
        .sort()
        .map((k) =>
          !read.has(k) ? k : [k, counted.has(k) && x[k]?.length !== undefined ? x[k].length : x[k]],
        );
    return JSON.stringify([
      st.step,
      cells(st.vars),
      cells(st.files),
      shared ? st.shared : Object.keys(st.shared).sort(),
      Object.entries(st.visits).filter(
        ([k]) =>
          ahead.has(k) &&
          (visit || (g.rows[p.name]?.[k] ?? []).some((x) => x.attempt !== undefined)),
      ),
      st.taken,
    ]);
  }

  function searched(p: Process, start: Found, goal: Goal, id: string): Found | undefined {
    const far = distances(m, p, goal);
    const ahead = (st: Found) =>
      st.end
        ? 0
        : goal.target && st.taken < needed(goal.target)
          ? far.target(st.step)
          : far.end(st.step);
    const open = [{ st: start, cost: 0, rank: ahead(start), n: 0 }];
    const seen = new Set<string>();
    // a way that comes to one step more often than any of its bounds asks for goes round for nothing
    const most =
      3 +
      2 *
        Math.max(
          goal.target?.times ?? 0,
          ...(p.loops ?? []).map((l) => l.bound),
          ...p.steps.map((s) => s.rounds ?? 3),
        );
    let n = 0;
    for (let i = 0; i < STEPS && open.length; i++) {
      let at = 0;
      for (let k = 1; k < open.length; k++)
        if (
          open[k].rank < open[at].rank ||
          (open[k].rank === open[at].rank && open[k].n < open[at].n)
        )
          at = k;
      const [{ st, cost }] = open.splice(at, 1);
      if (st.end) return st;
      if ((st.visits[st.step] ?? 0) >= most) continue;
      const key = sameAs(p, st);
      if (seen.has(key)) continue;
      seen.add(key);
      for (const nx of expand(p, st, goal, id)) {
        const rank = cost + nx.cost + ahead(nx.st);
        if (Number.isFinite(rank)) open.push({ st: nx.st, cost: cost + nx.cost, rank, n: ++n });
      }
    }
    return undefined;
  }

  const defaultsOf = (p: Process) =>
    Object.fromEntries(
      (p.parameters ?? []).filter((x) => x.default !== undefined).map((x) => [x.name, x.default]),
    );
  let shared = shared0;
  const emitted: Emitted[] = [];
  const given: Given = {};
  const out: (Child | undefined)[] = spawns.map(() => undefined);
  const engineEnd = (e: string) => ENGINE_EVENTS.includes(e);
  const joined = (e: string) => wish.ends.includes(e);
  const play = (k: number, goal: Goal): boolean => {
    const sp = spawns[k];
    const p = m.processes.find((x) => x.name === sp.process)!;
    const id = `${parent}.${first + k}`;
    const hit = search(
      p,
      {
        step: entryStep(p, p.start ?? p.steps[0].id)!,
        vars: { ...defaultsOf(p), ...sp.parameters },
        files: {},
        shared,
        visits: {},
        opened: {},
        reason: "",
        route: [],
        answers: [],
        kids: [],
        forms: {},
        emitted: [],
        given: {},
        late: [],
        end: "",
        taken: 0,
      },
      goal,
      id,
    );
    if (!hit) return false;
    shared = hit.shared;
    emitted.push(...hit.emitted);
    Object.assign(given, hit.given);
    for (const x of depth ? [] : hit.emitted) {
      g.rows[x.process] ??= {};
      g.rows[x.process][x.step] ??= [];
      const rows = g.rows[x.process][x.step];
      if (rows.some((r) => JSON.stringify(r) === JSON.stringify(x.row))) continue;
      rows.push(x.row);
      known.clear();
    }
    out[k] = {
      key: sp.key,
      process: sp.process,
      parameters: sp.parameters,
      end: hit.end,
      route: hit.route,
      visits: hit.visits,
      answers: hit.answers,
      id,
      kids: hit.kids,
      forms: hit.forms,
      late: hit.late,
    };
    return true;
  };
  const stuck = (what: string): Played => {
    const [first] = refusals;
    const why = first
      ? `: ${first[0]} is refused there by its own check: ${first[1]}`
      : deepest.length
        ? ` (${deepest.join(" > ").slice(-300)})`
        : "";
    return {
      children: [],
      shared: shared0,
      emitted: [],
      given: {},
      stuck: `${spawns[0]?.process ?? "a child"} ${what}${why}`,
    };
  };

  if (wish.goal === "childFailed") {
    for (let k = 0; k < spawns.length; k++)
      if (!play(k, { ends: (e) => e === "failed", failAgent: true }))
        return stuck("has no agent on its way to fail");
  } else {
    // the item the event turns on goes first: its rows are then there for the others
    const missing = wish.goal === "missing";
    const outside = (e: string) => !joined(e) && !engineEnd(e);
    let special = -1;
    if (wish.target) {
      const goal = { ends: missing ? outside : joined, target: wish.target };
      special = spawns.findIndex((_, k) => play(k, goal));
      if (special < 0) return stuck(`never sends ${wish.target.step}:${wish.target.event}`);
    } else if (missing && spawns.length) {
      special = 0;
      // else its agent never answers well enough
      const never = { ends: (e: string) => e === "checkFailed", spendRounds: true };
      if (!play(0, { ends: outside }) && !play(0, never))
        return stuck("has no end outside the join");
    }
    if (special >= 0) ps.childAt = special;
    for (let k = 0; k < spawns.length; k++) {
      if (k === special) continue;
      const any = (e: string) => !engineEnd(e) || e === "checkFailed";
      if (wish.none) {
        if (!play(k, { ends: outside }) && !play(k, { ends: outside, spendRounds: true }))
          return stuck("has no end outside the join");
        continue;
      }
      if (!play(k, { ends: joined }) && !(missing && play(k, { ends: any })))
        return stuck(`does not reach ${wish.ends.join(" or ")}`);
    }
  }
  return { children: out as Child[], shared, emitted, given };
}

type Ahead = {
  read: Set<string>;
  counted: Set<string>;
  ahead: Set<string>;
  shared: boolean;
  visit: boolean;
};
/** The default row of each agent step: `fill` copies it. */
const plays = new WeakMap<Step, Row>();
const aheadOf = new WeakMap<Tables, (p: Process, step: string) => Ahead>();
/**
 * The steps from `step` on, and the cells whose value there still decides what they send: a rule's condition or a
 * spawn reads it, or a cell so read is set from it, before a step writes it anew. What a rule only passes on as text
 * (a report, a reason) decides nothing, and neither does the text of a review the next review replaces.
 */
export function readAhead(tables: Tables, p: Process, step: string): Ahead {
  if (!aheadOf.has(tables)) aheadOf.set(tables, readsOf(tables));
  return aheadOf.get(tables)!(p, step);
}

function readsOf(tables: Tables) {
  const memo = new Map<string, Map<string, Ahead>>();
  return (p: Process, step: string): Ahead => {
    if (!memo.has(p.name)) memo.set(p.name, new Map(liveIn(tables, p)));
    return memo.get(p.name)!.get(step)!;
  };
}

type Use = { texts: string[]; read: Set<string>; edges: Way[]; shared: boolean; visit: boolean };
type Way = { to?: string; sets: [string, string[]][] };

/** What every step reads and writes, and from there, backwards along the edges, what is read from each step on. */
function liveIn(tables: Tables, p: Process): [string, Ahead][] {
  const names = [...(p.cells ?? []), ...(p.parameters ?? [])].map(
    (c) =>
      [
        c.name,
        new RegExp(
          `(?<![\\w.-])(?:(?:vars|params|outputs)\\.)?${c.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`,
        ),
      ] as const,
  );
  const named = (text: string) => names.filter(([, re]) => re.test(text)).map(([n]) => n);
  const uses = new Map<string, Use>();
  for (const s of p.steps) {
    const says = tables(p.name, s.id)?.says;
    if (tables(p.name, s.id) && !says)
      throw new Error(`${p.name}/${s.id}: its rules came without their text`);
    const rules: Json[] = says?.rules ?? [];
    const texts = [...rules.map((r) => String(r.when ?? "")), JSON.stringify(says?.spawn ?? "")];
    // what each of an agent's answers brings: its rules read that, not what was there before
    const rows = (s.outcomes ?? []).map((o) => outcomeRow(p, s, o.event, 1));
    const brought = rows.map((r) => [
      ...Object.keys(r.outputs ?? {}),
      ...Object.keys(r.files ?? {}),
    ]);
    const always = (all: string[][]) =>
      (all[0] ?? []).filter((c) => all.every((x) => x.includes(c)));
    // a rule for one outcome reads what that outcome brings, whatever the others leave out
    const every = always(brought);
    const its = new Map((s.outcomes ?? []).map((o, i) => [o.event, brought[i]]));
    const ownOf = (when: string) => {
      const evs = [...when.matchAll(/outputs\.event == "(\w+)"/g)].map((x) => x[1]);
      return (evs.length === 1 && its.get(evs[0])) || every;
    };
    const taken = (r: Json, text: string) => {
      const own = ownOf(String(r.when ?? ""));
      return named(text).filter((c) => !own.includes(c));
    };
    uses.set(s.id, {
      texts,
      read: new Set([
        ...rules.flatMap((r) => taken(r, String(r.when ?? ""))),
        ...named(texts.at(-1)!),
        // a rule no move is known for may set its cells on any of them
        ...rules
          .filter((r) => !movesOf(p, s).some((e) => e.event === r.event))
          .flatMap((r) => named(Object.values(r.set ?? {}).join(" "))),
      ]),
      edges: movesOf(p, s).map((e) => {
        const mine = rules.filter((r) => r.event === e.event);
        return {
          to: e.to ? entryStep(p, e.to) : undefined,
          // a cell only some of the rules set may also stay as it was
          sets: [
            ...new Set(
              mine.length
                ? [...mine.flatMap((r) => Object.keys(r.set ?? {})), ...brought.flat()]
                : [],
            ),
          ].map((c) => [
            c,
            mine.flatMap((r) =>
              r.set && c in r.set
                ? taken(r, String(r.set[c]))
                : ownOf(String(r.when ?? "")).includes(c)
                  ? []
                  : [c],
            ),
          ]),
        };
      }),
      shared: /\bshared\b/.test(JSON.stringify(says ?? "")),
      visit: texts.some((x) => /\bvisit\b/.test(x)),
    });
  }
  // a list whose length alone is asked for, wherever it is read, is its length
  const whens = [...uses.values()].flatMap((u) => u.texts);
  const counted = new Set(
    names
      .filter(([n, re]) => {
        const rest = whens.map((x) => x.replaceAll(`size(vars.${n})`, "0"));
        return (
          whens.some((x) => x.includes(`size(vars.${n})`)) &&
          !rest.some((x) => re.test(x)) &&
          ![...uses.values()].some((u) =>
            u.edges.some((e) => e.sets.some(([c, from]) => c !== n && from.includes(n))),
          )
        );
      })
      .map(([n]) => n),
  );
  const live = new Map([...uses.keys()].map((id) => [id, new Set<string>()]));
  for (let grew = true; grew; ) {
    grew = false;
    for (const [id, u] of uses) {
      const now = new Set(u.read);
      for (const e of u.edges) {
        const after = (e.to && live.get(e.to)) || new Set<string>();
        const set = new Map(e.sets);
        for (const c of after) for (const n of set.get(c) ?? [c]) now.add(n);
      }
      const had = live.get(id)!;
      for (const c of now) if (!had.has(c)) grew = !!had.add(c);
    }
  }
  return [...uses.keys()].map((id) => {
    const ahead = new Set([id]);
    for (const x of ahead) for (const e of uses.get(x)!.edges) if (e.to) ahead.add(e.to);
    const some = (f: "shared" | "visit") => [...ahead].some((x) => uses.get(x)![f]);
    return [
      id,
      { read: live.get(id)!, counted, ahead, shared: some("shared"), visit: some("visit") },
    ];
  });
}

/** Every step a child and its own children took. */
export const wentOf = (c: Child): string[] => [
  ...[c, ...c.kids].flatMap((k) => k.route.map((x) => `${k.process}/${x}`)),
];

/** The processes a process has among its children, their children and itself. */
export function spawnsOf(m: Model, process: string): Set<string> {
  const out = new Set([process]);
  for (const name of out)
    for (const s of m.processes.find((p) => p.name === name)?.steps ?? [])
      if (s.spawn) out.add(s.spawn.process);
  return out;
}

/** The steps still ahead of each step at least, by the process's graph alone. */
function distances(m: Model, p: Process, goal: Goal) {
  const table = (cost: (e: Edge) => number | undefined) => {
    const d: Record<string, number> = {};
    for (let changed = true; changed; ) {
      changed = false;
      for (const s of p.steps)
        for (const e of movesOf(p, s)) {
          const done = cost(e);
          const to = e.to ? d[entryStep(p, e.to) ?? ""] : undefined;
          const v = done ?? (to === undefined ? undefined : to + 1);
          if (v !== undefined && v < (d[s.id] ?? Number.POSITIVE_INFINITY)) {
            d[s.id] = v;
            changed = true;
          }
        }
    }
    return (step: string) => d[step] ?? Number.POSITIVE_INFINITY;
  };
  const agents = new Set(p.steps.filter((s) => s.kind === "agent").map((s) => s.id));
  const end = table((e) =>
    goal.failAgent
      ? agents.has(e.step)
        ? 1
        : undefined
      : !e.to && goal.ends(e.end ?? e.event)
        ? 1
        : undefined,
  );
  const t = goal.target;
  const target = table((e) =>
    t &&
    (t.process && t.process !== p.name
      ? ["join", "missing"].includes(e.how) &&
        spawnsOf(m, stepOf(p, e.step)!.spawn!.process).has(t.process)
      : e.step === t.step && e.event === t.event)
      ? 1 + (e.to ? end(entryStep(p, e.to) ?? "") : 0)
      : undefined,
  );
  return { end, target };
}

/**
 * Other values for the fields that give a step's cells (`set`: cell → expression over `prefix`): those the process's
 * decisions name for these cells in their examples.
 */
function variants(p: Process, set: Record<string, string>, prefix: string): Json[] {
  const fieldOf: Record<string, string> = {};
  for (const [cell, x] of Object.entries(set)) {
    const f = new RegExp(`^\\s*(?:trim\\(\\s*)?${prefix}\\.(\\w+)\\s*\\)?\\s*$`).exec(x)?.[1];
    if (f) fieldOf[cell] = f;
  }
  const out = new Map<string, Json>();
  for (const s of p.steps)
    for (const b of s.branches ?? []) {
      const v = Object.fromEntries(
        Object.entries(b.example ?? {})
          .filter(([k]) => fieldOf[k])
          .map(([k, x]) => [fieldOf[k], x]),
      );
      if (Object.keys(v).length) out.set(JSON.stringify(v), v);
    }
  return [...out.values()].slice(0, 8);
}

/** The children as a spawn's rules see them. */
export const asChildren = (cs: Child[]): Json[] =>
  cs.map((c) => ({
    key: c.key,
    status: "done",
    end: c.end,
    process: c.process,
    parameters: c.parameters,
    outcome: { event: c.end },
  }));

/** Why a form refuses an answer: a value outside a field's or the options' list. */
export function refusal(s: Step, answer: Json): string | undefined {
  if (!answer.value) return undefined;
  const f = s.form;
  if (f?.kind === "choice" && !f.options?.some((o) => o.value === answer.value.choice))
    return `the form has no option ${JSON.stringify(answer.value.choice)}`;
  for (const x of f?.fields ?? []) {
    const v = answer.value[x.name];
    if (x.enum && v !== undefined && !x.enum.includes(v))
      return `the form's ${x.name} takes no ${JSON.stringify(v)}`;
  }
  return undefined;
}
