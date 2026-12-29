// follow.ts: the follow mode, smallest version. A case's dated facts, whatever order they came in, are played into the
// process's state machine, run by the engine as it is. Nothing is patched: each view starts a new run and plays all the
// facts known at that moment, so a late, early or corrected fact needs no special case.
//
//   - The clock is a manual one. It never runs ahead: a timer fires only when the driver fires it (`fireNow`).
//   - A fact whose step is open is that form's answer. The earliest one that fits goes first; one whose step is not open
//     yet waits, and is tried again after every move.
//   - When no fact fits: a wait that is over passes. Else the driver answers, by itself, the open form that brings the
//     first waiting fact nearer, and marks that answer as **assumed**: something nobody reported must have happened.
//   - A fact no route leads to is kept as a deviation, and so is one that came true in the wrong order.
//   - A deadline that passed is not taken for the thing that should have followed. The view names both: the form still
//     open (late), and what the process wants now, found by letting the deadlines fire on the same run at the very end.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildLibrary, manualClock, singleUserPolicy } from "../../../../src/index.ts";
import {
  createNodeHost,
  type HostedRun,
  type NodeHost,
  nodeBundler,
  type OpenRequest,
  readLibrary,
} from "../../../../src/node/index.ts";

// biome-ignore lint/suspicious/noExplicitAny: JSON
type Json = any;
export type Fact = {
  id: number;
  artefact: string;
  happened: string;
  reported: string;
  what: string;
  quote: string;
  standing: string;
  step: string;
  answer: string;
  values: Record<string, string>;
};
export type Move = {
  step: string;
  event: string;
  instance: string;
  /** The fact it plays; none for one the driver assumed or a timer. */
  fact?: Fact;
  kind: "fact" | "assumed" | "time" | "route";
  /** Played after a later fact had been: it came true in another order than the process has. */
  outOfOrder?: boolean;
  /** A wait or deadline ended before its time, because a fact shows that people went on */
  early?: string;
  /** Past the form's own deadline. */
  late?: string;
  /** Fields the form demands and no fact gives. */
  filled?: string[];
};
export type Open = { step: string; instance: string; due: string; wait?: boolean };
export type Followed = {
  ended: string;
  moves: Move[];
  open: Open[];
  /** What the process wants once the deadlines that passed have fired. */
  then: Open[];
  vars: Json;
  children: { instance: string; status: string; vars: Json }[];
  unfit: Fact[];
  fault?: string;
};

const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const actor = { kind: "person" as const, id: "follow" };
const IDLE = 20;

/** The model as a graph: every step's ways on, with what each costs to assume. */
type Way = {
  event: string;
  to: string;
  kind: "answer" | "decline" | "timer" | "auto";
  answer?: Json;
};
export class Graph {
  readonly steps = new Map<string, { process: string; step: Json; ways: Way[] }>();
  readonly processes: Json[];
  /** Step → the steps that ask the same person for the same thing (a first asking, a reminder): a fact fits any of them */
  readonly same = new Map<string, string[]>();
  /** The variables that hold the day of a wait or a deadline */
  readonly dayCells: string[];
  constructor(model: Json) {
    this.processes = model.processes;
    this.dayCells = [
      ...new Set<string>(
        model.processes.flatMap((p: Json) =>
          p.steps.map((s: Json) => (s.wait ?? s.deadline)?.at).filter(Boolean),
        ),
      ),
    ];
    for (const group of sameActs(model)) for (const s of group) this.same.set(s, group);
    for (const p of model.processes) {
      const phases = new Map<string, string>((p.phases ?? []).map((x: Json) => [x.id, x.steps[0]]));
      for (const s of p.steps) {
        const to = (e: string) => {
          const t = s.next?.[e] ?? e;
          return phases.get(t) ?? t;
        };
        const ways: Way[] = [];
        for (const a of s.answers ?? [])
          ways.push({
            event: a.event,
            to: to(a.event),
            kind: a.declined ? "decline" : "answer",
            answer: a,
          });
        if (s.deadline)
          ways.push({ event: s.deadline.event, to: to(s.deadline.event), kind: "timer" });
        if (s.kind === "wait")
          ways.push({ event: s.wait.event, to: to(s.wait.event), kind: "timer" });
        for (const e of Object.keys(s.next ?? {}))
          if (!ways.some((w) => w.event === e)) ways.push({ event: e, to: to(e), kind: "auto" });
        this.steps.set(s.id, { process: p.name, step: s, ways });
      }
    }
  }
  /** What it costs to come from a step to a target of the same process: people's answers to assume; Infinity: no way. */
  far(from: string, target: string): number {
    const best = new Map([[from, 0]]);
    const queue = [from];
    while (queue.length) {
      queue.sort((a, b) => best.get(a)! - best.get(b)!);
      const at = queue.shift()!;
      if (at === target) return best.get(at)!;
      for (const w of this.steps.get(at)?.ways ?? []) {
        const c = best.get(at)! + { answer: 1, decline: 6, timer: 0.1, auto: 0.01 }[w.kind];
        if (c < (best.get(w.to) ?? Infinity)) {
          best.set(w.to, c);
          queue.push(w.to);
        }
      }
    }
    return best.get(target) ?? Infinity;
  }
}

/** Steps of one process with the same role and the same answers are one act, whatever the clock made of them */
export function sameActs(model: Json): string[][] {
  const groups = new Map<string, string[]>();
  for (const p of model.processes)
    for (const s of p.steps.filter((x: Json) => x.kind === "form")) {
      const answers = s.answers
        .filter((a: Json) => !a.declined)
        .map((a: Json) => a.event)
        .sort();
      const key = JSON.stringify([p.name, s.role, answers]);
      groups.set(key, [...(groups.get(key) ?? []), s.id]);
    }
  return [...groups.values()];
}

export async function library(dir: string) {
  const built = await buildLibrary(await readLibrary(dir), { bundler: nodeBundler() });
  if (!built.valid) throw new Error(built.issues.map((i) => i.message).join("\n"));
  return built.bundles;
}

/** What the driver writes into a form where no fact says it, from the case's own variables */
export type Assume = (step: string, event: string, vars: Json, fact?: Fact) => Json;

export type Hints = {
  parameters?: Json;
  /** Steps nobody would report: passed by themselves */
  silent?: string[];
  /** Answers that only lead on to another step: given on the way to a fact */
  routes?: Record<string, string[]>;
  assume?: Assume;
};

export async function follow(
  model: Json,
  bundles: Json,
  all: Fact[],
  until: string,
  { parameters = {}, silent = [], routes = {}, assume = () => ({}) }: Hints = {},
): Promise<Followed> {
  const graph = new Graph(model);
  const root = model.processes[0];
  const home = mkdtempSync(join(tmpdir(), "follow-"));
  const clock = manualClock(Date.parse(`${all[0]?.happened ?? until.slice(0, 10)}T00:00:00Z`));
  const host = await createNodeHost({ home, actor, policy: singleUserPolicy(actor), clock });
  try {
    await host.publish(bundles);
    const run = await host.start(root.name, { parameters });
    return await play(host, run, clock, graph, { silent, routes, assume }, corrected(all), until);
  } finally {
    await host.close();
    rmSync(home, { recursive: true, force: true });
  }
}

/** The facts to believe, by the day they happened; one that corrects takes the place of the last of its step. */
function corrected(all: Fact[]): Fact[] {
  const out: Fact[] = [];
  for (const f of [...all].sort((a, b) => a.reported.localeCompare(b.reported))) {
    if (!f.step || f.standing === "repeats" || f.standing.startsWith("contradicts")) continue;
    if (f.standing === "corrects") {
      const i = out.findLastIndex((x) => x.step === f.step);
      if (i >= 0) out.splice(i, 1);
    }
    out.push(f);
  }
  return out.sort(
    (a, b) => a.happened.localeCompare(b.happened) || a.reported.localeCompare(b.reported),
  );
}

async function play(
  host: NodeHost,
  run: HostedRun,
  clock: ReturnType<typeof manualClock>,
  graph: Graph,
  { silent, routes, assume }: Required<Omit<Hints, "parameters">>,
  facts: Fact[],
  until: string,
): Promise<Followed> {
  const moves: Move[] = [];
  const waiting = [...facts];
  const unfit: Fact[] = [];
  /** Facts whose value went into an earlier form */
  const given = new Set<number>();
  const now = Date.parse(`${until}Z`);
  let ended = false;
  let end = "";
  let fault: string | undefined;
  const settle = async () => {
    // the host calls a run quiet after a time without news. That is a guess under load, so the places are asked too:
    // a run rests only when every living instance is at a form that is open, a wait, or children at work
    for (let n = 0; n < 300; n++) {
      ended = (await run.settle({ idle: IDLE })) === "ended";
      if (ended) break;
      const all = (await host.api.instances(actor, run.id)).filter((i) => i.status === "running");
      const open = run.openRequests();
      const rests = all.every((i) => {
        const step = i.machine.path.at(-1) as string;
        const kind = graph.steps.get(step)?.step.kind;
        if (kind === "form")
          return open.some((o) => o.instance === i.instance && o.state.split("/").at(-1) === step);
        if (kind === "spawn") return all.some((c) => c.instance.startsWith(`${i.instance}.`));
        return kind === "wait";
      });
      if (all.length && rests) break;
      await new Promise((r) => setTimeout(r, 10));
    }
    if (ended) end = String((await run.handle.finished).event ?? "failed");
  };
  await settle();
  const stepOf = (r: { state: string }) => r.state.split("/").at(-1)!;
  const isCancel = (r: OpenRequest) =>
    r.request.declinable === false && r.key.startsWith("withdraw");
  const forms = () =>
    ended ? [] : run.openRequests().filter((r) => !isCancel(r) && graph.steps.has(stepOf(r)));
  const instances = async () => host.api.instances(actor, run.id);
  /** Where every living instance rests: its step, and the time its timer has */
  const places = async () => {
    if (ended) return [];
    const out: { instance: string; step: string; timer?: string; at?: number; form: boolean }[] =
      [];
    for (const i of await instances()) {
      if (i.status !== "running") continue;
      const step = i.machine.path.at(-1) as string;
      const g = graph.steps.get(step);
      if (!g) continue;
      const t = g.step.kind === "wait" ? g.step.wait : g.step.deadline;
      const at = t?.at ? Number((i.variables as Json)[t.at]) : undefined;
      out.push({
        instance: i.instance,
        step,
        form: g.step.kind === "form",
        ...(t ? { timer: t.at ? `${step}/at/${t.at}` : `${step}/after/${t.after}` } : {}),
        ...(at ? { at } : {}),
      });
    }
    return out;
  };
  /** The value of a form for one of its answers, from what is known; what is missing is filled and named. */
  const valueOf = (step: Json, a: Json, vars: Json, f?: Fact) => {
    const known: Json = { ...assume(step.id, a.event, vars, f), ...(f?.values ?? {}) };
    const filled: string[] = [];
    const value: Json = {};
    const fixed: Json = {};
    if (a.when && typeof a.when === "object") Object.assign(fixed, a.when);
    else
      for (const m of String(a.when ?? "").matchAll(/answer\.(\w+) == "([^"]*)"/g))
        fixed[m[1]] ??= m[2];
    const needs = new Set<string>([
      ...(a.require ?? []),
      ...[...String(typeof a.when === "string" ? a.when : "").matchAll(/answer\.(\w+)/g)].map(
        (m) => m[1],
      ),
    ]);
    if (step.form.kind === "questions")
      for (const x of step.form.fields) {
        let v = fixed[x.name] ?? known[x.name];
        if (v === "") v = undefined;
        // given ahead: the process asks for it later, and somebody sent it at once
        if (v === undefined && f && !needs.has(x.name)) {
          // only a fact that says nothing else: one with more to say is a step of its own
          const ahead = waiting.find(
            (w) => w !== f && w.values[x.name] && Object.keys(w.values).length === 1,
          );
          if (ahead) {
            v = ahead.values[x.name];
            given.add(ahead.id);
          }
        }
        if (v !== undefined && (x.type === "number" || x.type === "integer")) {
          v = Number(String(v).replace(/[^\d.-]/g, ""));
          if (Number.isNaN(v)) v = undefined;
        }
        if (v !== undefined && x.type === "boolean") v = v === true || v === "true" || v === "yes";
        if (v !== undefined && x.enum)
          v = x.enum.find((e: string) => e.toLowerCase() === String(v).toLowerCase());
        if (v !== undefined && x.format === "date" && !/^\d{4}-\d\d-\d\d$/.test(v)) v = undefined;
        // in an answer nobody reported, words the form does not insist on are filled too: the process may insist on them
        const word = !f && x.type === "string" && !x.enum && !x.format;
        if (v === undefined && (word || x.required !== false || needs.has(x.name))) {
          filled.push(x.name);
          v =
            x.enum?.[0] ??
            x.example ??
            (x.type === "string" ? "not known" : x.type === "boolean" ? false : (x.minimum ?? 0));
          if (x.type === "string" && !x.enum)
            v =
              x.format === "date"
                ? (waiting.find((w) => w !== f)?.happened ?? day(now))
                : "not known";
        }
        if (v !== undefined) value[x.name] = v;
      }
    else {
      Object.assign(value, fixed);
      if (step.form.kind === "choice" && !value.choice)
        value.choice =
          step.form.options[0].value ?? step.form.options[0].name ?? step.form.options[0].id;
      value.comment = known.comment || f?.what || "assumed";
    }
    return { value, filled };
  };
  const answer = async (r: OpenRequest, event: string, f?: Fact): Promise<Move | undefined> => {
    const step = stepOf(r);
    const g = graph.steps.get(step)!;
    const a = g.ways.find((w) => w.event === event && w.answer)?.answer;
    if (!a) return;
    const { value, filled } = valueOf(
      g.step,
      a,
      (await instances()).find((i) => i.instance === r.instance)?.variables ?? {},
      f,
    );
    // an assumed answer may leave out words, never make up a number others are worked out from; a day it needs is that
    // of the fact that shows it
    if (
      !f &&
      filled.some((x) =>
        g.step.form.fields.find(
          (y: Json) => y.name === x && ["number", "integer"].includes(y.type),
        ),
      )
    )
      return;
    if (f) {
      // the clock follows the facts, but never past a day some step waits for, now or later: a step entered after its
      // day is left at once, and the fact that answers it finds it closed
      const days = (await instances()).flatMap((i) =>
        i.status === "running"
          ? graph.dayCells.map((c) => Number((i.variables as Json)[c])).filter((x) => x > 0)
          : [],
      );
      const t = Math.min(
        Date.parse(`${f.happened}T12:00:00Z`),
        (clock.alarm ?? Infinity) - 1,
        ...days.map((x) => x - 1),
      );
      if (t > clock.now()) clock.set(t);
    }
    const o = await run.answer(
      r.surface,
      (a.declined
        ? { action: "decline", reason: f?.what ?? "nothing more to say" }
        : { action: "accept", value }) as Json,
    );
    if (!o.accepted) return;
    await settle();
    // asked again: the form took it, the process did not
    if (!ended) {
      const again = run
        .openRequests()
        .find((x) => x.instance === r.instance && stepOf(x) === step && x.key === r.key);
      const last = (await instances()).find((i) => i.instance === r.instance)?.machine.event;
      if (again && last === "reask") return;
    }
    return {
      step,
      event,
      instance: r.instance,
      kind: f ? "fact" : "assumed",
      ...(f ? { fact: f } : {}),
      ...(filled.length ? { filled } : {}),
    };
  };
  const fire = async (p: { instance: string; step: string; timer?: string }) => {
    if (!p.timer) return false;
    const ok = await host.api
      .fireNow(actor, run.id, { timer: p.timer, instance: p.instance })
      .catch(() => false);
    await settle();
    return ok !== false;
  };
  /** One answer that leads from a shared step to the fact's own */
  const route = async (f: Fact) => {
    const targets = graph.same.get(f.step) ?? [];
    if (forms().some((r) => targets.includes(stepOf(r)))) return false;
    for (const r of forms())
      for (const event of routes[stepOf(r)] ?? []) {
        const way = graph.steps.get(stepOf(r))!.ways.find((w) => w.event === event);
        const token = `${f.id}>${event}@${moves.length}`;
        if (!way || !targets.includes(way.to) || refused.has(token)) continue;
        refused.add(token);
        const m = await answer(r, event);
        if (m) {
          moves.push({ ...m, kind: "route" });
          return true;
        }
      }
    return false;
  };
  const refused = new Set<string>();
  let newest = "";
  /** Plays the earliest fact whose step is open */
  const playOne = async () => {
    for (const f of waiting) {
      if (f.step === "WITHDRAW") {
        const r = ended ? undefined : run.openRequests().find(isCancel);
        if (!r) continue;
        await run.answer(r.surface, { action: "accept", value: { reason: f.what } } as Json);
        await settle();
        moves.push({ step: f.step, event: f.answer, instance: r.instance, kind: "fact", fact: f });
        waiting.splice(waiting.indexOf(f), 1);
        return true;
      }
      const places0 = await places();
      if (await route(f)) return playOne();
      for (const r of forms().filter((x) => (graph.same.get(f.step) ?? []).includes(stepOf(x)))) {
        const token = `${f.id}@${moves.length}`;
        if (refused.has(token)) continue;
        const due = places0.find((p) => p.instance === r.instance)?.at;
        const m = await answer(r, f.answer, f);
        if (!m) {
          refused.add(token);
          // led here for nothing: back
          const way =
            moves.at(-1)?.kind === "route" &&
            graph.steps.get(stepOf(r))!.ways.find((w) => w.kind === "decline");
          const back = way && (await answer(r, way.event));
          if (back) moves.push({ ...back, kind: "route" });
          continue;
        }
        if (f.happened < newest) m.outOfOrder = true;
        if (due && f.happened > day(due)) m.late = day(due);
        if (f.happened > newest) newest = f.happened;
        moves.push(m);
        waiting.splice(waiting.indexOf(f), 1);
        return true;
      }
    }
    return false;
  };
  /** How far each resting place is from a step: a child's parent waits for the child's end */
  const parentOf = (i: string) => i.slice(0, i.lastIndexOf("."));
  const goal = (
    p: { instance: string; step: string },
    target: string,
    all: { instance: string; step: string }[],
  ): [string, number] => {
    const here = graph.steps.get(p.step)!.process;
    const t = graph.steps.get(target)?.process;
    if (here === t)
      return (graph.same.get(target) ?? [target])
        .map((s): [string, number] => [s, graph.far(p.step, s)])
        .sort((a, b) => a[1] - b[1])[0];
    // in the parent, for a step of a child not started yet
    const spawns = graph.processes
      .find((x) => x.name === here)!
      .steps.filter((s: Json) => s.spawn?.process === t);
    const start = spawns
      .map((s: Json): [string, number] => [s.id, graph.far(p.step, s.id)])
      .sort((a: Json, b: Json) => a[1] - b[1])[0];
    if (start) return start;
    // in a child, for a step of its parent: the end that lets the parent go on towards it
    const parent = all.find((x) => x.instance === parentOf(p.instance));
    if (!parent) return ["", Infinity];
    const spawn = graph.steps.get(parent.step)!.step.spawn;
    if (!spawn) return ["", Infinity];
    const ways = graph.steps.get(parent.step)!.ways;
    const child = graph.processes.find((x) => x.name === here)!;
    let best: [string, number] = ["", Infinity];
    for (const e of child.ends) {
      const event = spawn.join.ends.includes(e.event) ? spawn.join.event : spawn.missing?.event;
      const w = ways.find((x) => x.event === event);
      if (!w) continue;
      const far = graph.far(p.step, e.event) + graph.far(w.to, target);
      if (far < best[1]) best = [e.event, far];
    }
    return best;
  };
  /** One move towards the first waiting fact any way leads to: a timer, or an answer nobody reported */
  const assumeOne = async () => {
    for (const f of [...waiting]) {
      const t = f.step === "WITHDRAW" ? undefined : f.step;
      if (!t || !graph.steps.has(t) || given.has(f.id)) continue;
      const all = await places();
      const near = all
        .filter((p) => graph.steps.get(p.step)!.step.kind !== "spawn")
        .map((p) => ({ p, to: goal(p, t, all) }))
        .filter((x) => x.to[1] < 3.9)
        .sort((a, b) => a.to[1] - b.to[1]);
      for (const { p, to } of near) {
        const g = graph.steps.get(p.step)!;
        const passed = p.at !== undefined && day(p.at) <= f.happened;
        const ways = g.ways
          .filter((w) => w.kind !== "auto" && !routes[p.step]?.includes(w.event))
          .map((w) => ({
            w,
            far:
              {
                answer: 1,
                decline: 6,
                timer: g.step.kind === "wait" || passed ? 0.1 : p.at === undefined ? 6 : 3,
                auto: 0,
              }[w.kind] + graph.far(w.to, to[0]),
          }))
          .filter((x) => x.far < 4)
          .sort((a, b) => a.far - b.far);
        for (const [n, { w }] of ways.entries()) {
          // of the answers only the nearest is assumed: the others give something up, or go round
          if (w.kind !== "timer" && n > 0) continue;
          if (
            w.kind !== "timer" &&
            moves
              .slice(moves.findLastIndex((m) => m.fact) + 1)
              .some((m) => m.step === p.step && m.event === w.event && m.instance === p.instance)
          )
            continue;
          if (w.kind === "timer") {
            if (!(await fire(p))) continue;
            const late = p.at !== undefined && f.happened > day(p.at) ? day(p.at) : undefined;
            moves.push({
              step: p.step,
              event: w.event,
              instance: p.instance,
              kind: "time",
              ...(late ? { late } : {}),
              ...(p.at !== undefined && !passed ? { early: day(p.at) } : {}),
            });
            return true;
          }
          const r = forms().find((x) => x.instance === p.instance && stepOf(x) === p.step);
          const m = r && (await answer(r, w.event));
          if (m) {
            moves.push(m);
            return true;
          }
        }
      }
    }
    return false;
  };
  /** A step nobody would report is passed by itself, once no fact is left that answers it */
  const passSilent = async () => {
    for (const r of forms().filter((x) => silent.includes(stepOf(x)))) {
      const way = graph.steps.get(stepOf(r))!.ways.find((w) => w.kind === "answer");
      const m = way && (await answer(r, way.event));
      if (m) {
        moves.push(m);
        return true;
      }
    }
    return false;
  };
  for (let n = 0; !ended && waiting.length && n < 150; n++) {
    if (await playOne()) continue;
    if (await passSilent()) continue;
    if (await assumeOne()) continue;
    break;
  }
  unfit.push(...waiting.filter((f) => !given.has(f.id)));
  // time that has passed by itself: waits, no deadline
  const passWaits = async () => {
    for (let n = 0; !ended && n < 20; n++) {
      const p = (await places()).find(
        (x) => !x.form && x.timer && x.at !== undefined && x.at <= now,
      );
      if (!p || !(await fire(p))) return;
      moves.push({ step: p.step, event: "", instance: p.instance, kind: "time" });
    }
  };
  await passWaits();
  while (!ended && (await passSilent())) await passWaits();
  const openNow = async (): Promise<Open[]> =>
    (await places())
      .filter((p) => graph.steps.get(p.step)!.step.kind !== "spawn")
      .map((p) => ({
        step: p.step,
        instance: p.instance,
        due: p.at ? day(p.at) : "",
        ...(p.form ? {} : { wait: true }),
      }));
  const open = await openNow();
  const snap = ended ? [] : await instances();
  const vars =
    snap.find((i) => i.instance === "root")?.variables ??
    (await instances()).find((i) => i.instance === "root")?.variables ??
    {};
  const children = (await instances())
    .filter((i) => i.instance !== "root")
    .map((i) => ({ instance: i.instance, status: i.status, vars: i.variables }));
  // what the process wants once its passed deadlines have fired
  let then: Open[] = [];
  const over = (await places()).filter(
    (p) => p.form && p.at !== undefined && day(p.at) < until.slice(0, 10),
  );
  if (over.length) {
    for (const p of over) await fire(p);
    await passWaits();
    then = (await openNow()).filter(
      (o) => !open.some((x) => x.step === o.step && x.instance === o.instance),
    );
  }
  return {
    ended: over.length ? "" : end,
    moves,
    open,
    then,
    vars,
    children,
    unfit,
    ...(fault ? { fault } : {}),
  };
}
