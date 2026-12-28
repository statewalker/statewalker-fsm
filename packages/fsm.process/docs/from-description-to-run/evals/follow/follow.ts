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
  kind: "fact" | "assumed" | "time";
  /** Played after a later fact had been: it came true in another order than the process has. */
  outOfOrder?: boolean;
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
const IDLE = 80;

/** The model as a graph: every step's ways on, with what each costs to assume. */
type Way = { event: string; to: string; kind: "answer" | "decline" | "timer" | "auto"; answer?: Json };
export class Graph {
  readonly steps = new Map<string, { process: string; step: Json; ways: Way[] }>();
  readonly processes: Json[];
  constructor(model: Json) {
    this.processes = model.processes;
    for (const p of model.processes) {
      const phases = new Map<string, string>((p.phases ?? []).map((x: Json) => [x.id, x.steps[0]]));
      for (const s of p.steps) {
        const to = (e: string) => {
          const t = s.next?.[e] ?? e;
          return phases.get(t) ?? t;
        };
        const ways: Way[] = [];
        for (const a of s.answers ?? [])
          ways.push({ event: a.event, to: to(a.event), kind: a.declined ? "decline" : "answer", answer: a });
        if (s.deadline) ways.push({ event: s.deadline.event, to: to(s.deadline.event), kind: "timer" });
        if (s.kind === "wait") ways.push({ event: s.wait.event, to: to(s.wait.event), kind: "timer" });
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

export async function library(dir: string) {
  const built = await buildLibrary(await readLibrary(dir), { bundler: nodeBundler() });
  if (!built.valid) throw new Error(built.issues.map((i) => i.message).join("\n"));
  return built.bundles;
}

export async function follow(
  model: Json,
  bundles: Json,
  all: Fact[],
  until: string,
  { parameters = {}, silent = [] }: { parameters?: Json; silent?: string[] } = {},
): Promise<Followed> {
  const graph = new Graph(model);
  const root = model.processes[0];
  const home = mkdtempSync(join(tmpdir(), "follow-"));
  const clock = manualClock(Date.parse(`${all[0]?.happened ?? until.slice(0, 10)}T00:00:00Z`));
  const host = await createNodeHost({ home, actor, policy: singleUserPolicy(actor), clock });
  try {
    await host.publish(bundles);
    const run = await host.start(root.name, { parameters });
    return await play(host, run, clock, graph, silent, corrected(all), until);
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
  return out.sort((a, b) => a.happened.localeCompare(b.happened) || a.reported.localeCompare(b.reported));
}

async function play(
  host: NodeHost,
  run: HostedRun,
  clock: ReturnType<typeof manualClock>,
  graph: Graph,
  silent: string[],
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
    ended = (await run.settle({ idle: IDLE })) === "ended";
    if (ended) end = String((await run.handle.finished).event ?? "failed");
  };
  await settle();
  const stepOf = (r: { state: string }) => r.state.split("/").at(-1)!;
  const isCancel = (r: OpenRequest) => r.request.declinable === false && r.key.startsWith("withdraw");
  const forms = () => (ended ? [] : run.openRequests().filter((r) => !isCancel(r) && graph.steps.has(stepOf(r))));
  const instances = async () => host.api.instances(actor, run.id);
  /** Where every living instance rests: its step, and the time its timer has */
  const places = async () => {
    if (ended) return [];
    const out: { instance: string; step: string; timer?: string; at?: number; form: boolean }[] = [];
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
  const valueOf = (step: Json, a: Json, f?: Fact) => {
    const known: Json = { ...(f?.values ?? {}) };
    const filled: string[] = [];
    const value: Json = {};
    const fixed: Json = {};
    if (a.when && typeof a.when === "object") Object.assign(fixed, a.when);
    else for (const m of String(a.when ?? "").matchAll(/answer\.(\w+) == "([^"]*)"/g)) fixed[m[1]] ??= m[2];
    const needs = new Set<string>([
      ...(a.require ?? []),
      ...[...String(typeof a.when === "string" ? a.when : "").matchAll(/answer\.(\w+)/g)].map((m) => m[1]),
    ]);
    if (step.form.kind === "questions")
      for (const x of step.form.fields) {
        let v = fixed[x.name] ?? known[x.name];
        if (v === "") v = undefined;
        // given ahead: the process asks for it later, and somebody sent it at once
        if (v === undefined && f && !needs.has(x.name)) {
          // a form that asks for the same things again is its own step
          const same = (w: Fact) => (graph.steps.get(w.step)?.step.form?.fields ?? []).length > 2;
          const ahead = waiting.find((w) => w !== f && w.values[x.name] && !same(w));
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
        if (v !== undefined && x.enum) v = x.enum.find((e: string) => e.toLowerCase() === String(v).toLowerCase());
        if (v !== undefined && x.format === "date" && !/^\d{4}-\d\d-\d\d$/.test(v)) v = undefined;
        if (v === undefined && (x.required !== false || needs.has(x.name))) {
          filled.push(x.name);
          v = x.enum?.[0] ?? x.example ?? (x.type === "string" ? "not known" : x.type === "boolean" ? false : (x.minimum ?? 0));
          if (x.type === "string" && !x.enum) v = x.format === "date" ? day((f ? Date.parse(f.happened) : now) + 86400_000) : "not known";
        }
        if (v !== undefined) value[x.name] = v;
      }
    else {
      Object.assign(value, fixed);
      value.comment = known.comment || f?.what || "assumed";
    }
    return { value, filled };
  };
  const answer = async (r: OpenRequest, event: string, f?: Fact): Promise<Move | undefined> => {
    const step = stepOf(r);
    const g = graph.steps.get(step)!;
    const a = g.ways.find((w) => w.event === event && w.answer)?.answer;
    if (!a) return;
    const { value, filled } = valueOf(g.step, a, f);
    // an assumed answer may leave out words, never make up a day or a number others are worked out from
    if (!f && filled.some((x) => g.step.form.fields.find((y: Json) => y.name === x && (y.format === "date" || y.type !== "string")))) return;
    if (f) {
      // the clock follows the facts, and never into a timer
      const t = Math.min(Date.parse(`${f.happened}T12:00:00Z`), (clock.alarm ?? Infinity) - 1);
      if (t > clock.now()) clock.set(t);
    }
    const o = await run.answer(r.surface, (a.declined ? { action: "decline" } : { action: "accept", value }) as Json);
    if (!o.accepted) return;
    await settle();
    // asked again: the form took it, the process did not
    if (!ended) {
      const again = run.openRequests().find((x) => x.instance === r.instance && stepOf(x) === step && x.key === r.key);
      const last = (await instances()).find((i) => i.instance === r.instance)?.machine.event;
      if (again && last === "reask") return;
    }
    return { step, event, instance: r.instance, kind: f ? "fact" : "assumed", ...(f ? { fact: f } : {}), ...(filled.length ? { filled } : {}) };
  };
  const fire = async (p: { instance: string; step: string; timer?: string }) => {
    if (!p.timer) return false;
    const ok = await host.api.fireNow(actor, run.id, { timer: p.timer, instance: p.instance }).catch(() => false);
    await settle();
    return ok !== false;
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
      for (const r of forms().filter((x) => stepOf(x) === f.step)) {
        const token = `${f.id}@${moves.length}`;
        if (refused.has(token)) continue;
        const due = places0.find((p) => p.instance === r.instance)?.at;
        const m = await answer(r, f.answer, f);
        if (!m) {
          refused.add(token);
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
  const goal = (p: { instance: string; step: string }, target: string, all: { instance: string; step: string }[]): [string, number] => {
    const here = graph.steps.get(p.step)!.process;
    const t = graph.steps.get(target)?.process;
    if (here === t) return [target, graph.far(p.step, target)];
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
        const next = g.ways
          .filter((w) => w.kind !== "auto" && (w.kind !== "timer" || g.step.kind === "wait" || passed))
          .map((w) => ({ w, far: { answer: 1, decline: 6, timer: 0.1, auto: 0 }[w.kind] + graph.far(w.to, to[0]) }))
          .sort((a, b) => a.far - b.far)[0];
        if (!next || next.far === Infinity || next.far >= 4) continue;
        if (next.w.kind === "timer") {
          if (await fire(p)) {
            const late = p.at !== undefined && f.happened > day(p.at) ? day(p.at) : undefined;
            moves.push({ step: p.step, event: next.w.event, instance: p.instance, kind: "time", ...(late ? { late } : {}) });
            return true;
          }
          continue;
        }
        const r = forms().find((x) => x.instance === p.instance && stepOf(x) === p.step);
        const m = r && (await answer(r, next.w.event));
        if (m) {
          moves.push(m);
          return true;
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
      const p = (await places()).find((x) => !x.form && x.timer && x.at !== undefined && x.at <= now);
      if (!p || !(await fire(p))) return;
      moves.push({ step: p.step, event: "", instance: p.instance, kind: "time" });
    }
  };
  await passWaits();
  while (!ended && (await passSilent())) await passWaits();
  const openNow = async (): Promise<Open[]> =>
    (await places())
      .filter((p) => graph.steps.get(p.step)!.step.kind !== "spawn")
      .map((p) => ({ step: p.step, instance: p.instance, due: p.at ? day(p.at) : "", ...(p.form ? {} : { wait: true }) }));
  const open = await openNow();
  const snap = ended ? [] : await instances();
  const vars = snap.find((i) => i.instance === "root")?.variables ?? (await instances()).find((i) => i.instance === "root")?.variables ?? {};
  const children = (await instances()).filter((i) => i.instance !== "root").map((i) => ({ instance: i.instance, status: i.status, vars: i.variables }));
  // what the process wants once its passed deadlines have fired
  let then: Open[] = [];
  const over = (await places()).filter((p) => p.form && p.at !== undefined && day(p.at) < until.slice(0, 10));
  if (over.length) {
    for (const p of over) await fire(p);
    await passWaits();
    then = (await openNow()).filter((o) => !open.some((x) => x.step === o.step && x.instance === o.instance));
  }
  return { ended: over.length ? "" : end, moves, open, then, vars, children, unfit, ...(fault ? { fault } : {}) };
}
