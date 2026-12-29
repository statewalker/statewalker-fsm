// The intermediate model's types, its graph (every step's events and where each goes) and its semantic
// checks: what the schema cannot say (targets exist, cells are declared, events leave a phase once).
import { durationHint, parseDuration } from "../../../../src/definitions/timers.ts";

export type Json = any;
export type Role = {
  id: string;
  kind: "person" | "agent" | "system";
  description: string;
  starts?: boolean;
  tier?: string;
  effort?: string;
  assumed?: boolean;
  /** Of a person: several people have this role, at most so many. */
  many?: number;
  src: string;
  fake?: Fake;
  failure?: { event?: string; description: string; src?: string };
};
export type Entity = {
  id: string;
  description: string;
  states: { id: string; fact: string; src?: string }[];
  src: string;
};
export type Flow = { name: string; process?: string; src?: string };
export type Fake = {
  tool?: string;
  param?: string;
  at?: string;
  responses?: {
    match: string;
    stdout?: string;
    exit?: number;
    when?: string;
    unless?: string;
    sets?: string;
    once?: boolean;
    merges?: string;
    keep?: string;
    add?: { to: string; item: string };
  }[];
  files?: Record<string, string>;
  git?: string | string[];
  commits?: { repo?: string; branch?: string; message: string; files?: Record<string, string> }[];
};
export type Param = {
  name: string;
  schema: Json;
  default?: Json;
  example?: Json;
  description: string;
  src?: string;
};
export type Cell = {
  name: string;
  kind: "var" | "file";
  schema?: Json;
  description: string;
  headings?: string[];
  example?: Json;
  result?: boolean;
  src?: string;
  /** The compiler's own: no part of the model, and no path checks its value. */
  own?: boolean;
};
/** One thing that is true of the whole run, seen by every storyline: a value, or a numbered list (weave.ts). */
export type Fact = {
  name: string;
  description: string;
  form: "value" | "list";
  per?: string;
  fields: Record<
    string,
    { type: string; description: string; enum?: string[]; required?: boolean }
  >;
  firstWins?: boolean;
  writtenBy: string[];
  concerns: string[];
  tells?: Tell[];
  untold?: { roles: string[]; why: string };
  src: string;
};
/** One question about the facts, asked in the same words by every storyline that reacts. */
export type Condition = { id: string; says: string; fact?: string; of?: string; when?: string };
export type Reaction = {
  on: string;
  of?: string;
  event: string;
  description: string;
  set?: Record<string, string>;
  reason?: string;
  to: string;
};
export type Tell = { role: string; who?: string; forEach?: string; when?: string; text: string };
export type Shared = {
  fact: string;
  of?: string;
  forEach?: string;
  when?: string;
  value: Record<string, string>;
};
export type Alongside = {
  process: string;
  forEach?: string;
  itemKey?: string;
  each?: string;
  when?: string;
  atMost?: number;
  parameters?: Record<string, string>;
};
export type Door = {
  id: string;
  role: string;
  who?: string;
  about: string;
  message: string;
  fields: Field[];
  shares: Shared[];
  tells?: Tell[];
  from?: string;
  until?: string;
  src: string;
};
export type Duty = { role: string; duty: string; step?: string; why?: string; src: string };
/** What must hold when a stage is done, and the step (or its event) that proves it. */
export type Criterion = { says: string; by: string; when?: string; src?: string };
export type Phase = {
  id: string;
  description: string;
  outcome: string;
  goal?: string;
  acceptance?: Criterion[];
  steps: string[];
  tier?: string;
  effort?: string;
  src?: string;
  /** Processes that live as long as the phase, and what all its waiting steps react to (weave.ts). */
  alongside?: Alongside[];
  reacts?: Reaction[];
  /** The compiler's own: the cell that lists whom the phase starts; a phase that is never dissolved. */
  starts?: string;
  kept?: boolean;
};
export type End = {
  event: string;
  description: string;
  success?: boolean;
  src: string;
  outputs?: string[];
  /** Who is told that it ended so, and who is not, and why. */
  tells?: Tell[];
  untold?: { roles: string[]; why: string };
};
export type Loop = {
  id: string;
  step: string;
  event: string;
  bound: number;
  exhausted: { event: string; description: string; set?: Record<string, string>; src?: string };
  src: string;
};
export type Field = {
  name: string;
  type: string;
  description: string;
  required?: boolean;
  enum?: string[];
  minLength?: number;
  maxLength?: number;
  minimum?: number;
  maximum?: number;
  format?: string;
  example?: Json;
};
export type FormAnswer = {
  event: string;
  /** The name the model gives an event sent under its end's name (`normalizeEvents`). */
  as?: string;
  description: string;
  declined?: boolean;
  when?: string | Record<string, Json>;
  require?: string[];
  message?: string;
  set?: Record<string, string>;
  reason?: string;
};
export type Outcome = {
  event: string;
  /** The name the model gives an event sent under its end's name (`normalizeEvents`). */
  as?: string;
  description: string;
  requires?: string[];
  check?: string;
  message?: string;
  set?: Record<string, string>;
  reason?: string;
  example?: Record<string, Json>;
  counterExample?: Record<string, Json>;
  /** Of a call: which way of ending this is (calls.ts), and the cell that tells what went wrong. */
  on?: string;
  tell?: string;
};
export type Branch = {
  event: string;
  /** The name the model gives an event sent under its end's name (`normalizeEvents`). */
  as?: string;
  description: string;
  when: string;
  example?: Record<string, Json>;
  set?: Record<string, string>;
  reason?: string;
};
export type Step = {
  id: string;
  kind: "form" | "agent" | "decision" | "spawn" | "write" | "wait" | "call" | "share" | "tell";
  description: string;
  outcome: string;
  goal?: string;
  acceptance?: Criterion[];
  role?: string;
  /** The other roles that may answer a form as well. */
  also?: string[];
  reads?: string[];
  writes?: string[];
  uses?: string[];
  src: string;
  next: Record<string, string>;
  enters?: Record<string, string>;
  form?: {
    kind: "questions" | "approval" | "choice";
    message: string;
    fields?: Field[];
    options?: { value: string; label: string }[];
    defaults?: Record<string, string>;
    display?: string;
  };
  answers?: FormAnswer[];
  deadline?: {
    after?: string;
    at?: string;
    event: string;
    description: string;
    set?: Record<string, string>;
  };
  /** What holds where the step ends with no accepted answer: engine event → cells to set, and the reason sent on. */
  failures?: Record<string, { set?: Record<string, string>; reason?: string }>;
  wait?: { after?: string; at?: string; event: string; description: string };
  /** Which person of the role is asked (CEL), and why a form to somebody else may wait for ever. */
  who?: string;
  noLimit?: string;
  /** Facts the step writes, what happens where somebody was first, and whom it tells (weave.ts). */
  share?: Shared[];
  lost?: { event: string; description: string; set?: Record<string, string> };
  tell?: Tell[];
  /** What it reacts to while it waits, and the conditions of its phase or process it leaves aside. */
  reacts?: Reaction[];
  ignores?: string[];
  /** The compiler's own: the reactions as rules, a form that stays open, a step no finding is about. */
  heard?: {
    event: string;
    description: string;
    when: string;
    set?: Record<string, string>;
    binds?: Record<string, string>;
    reason?: string;
    on?: string;
    /** Heard wherever the process stands, not at this step alone. */
    life?: boolean;
  }[];
  open?: boolean;
  own?: boolean;
  /** The cancel offered while the step waits: placed by `placeCancel`, never written in a model. */
  withdraw?: Cancel;
  /** A call of an outside system's operation by code (calls.ts writes it out). */
  call?: {
    operation: string;
    input?: Record<string, string>;
    each?: string;
    itemKey?: string;
    save?: Record<string, string>;
    retry?: { every?: string; times?: number };
  };
  /** The compiler's own: a call written out, as the chart carries it. */
  code?: Json;
  brief?: string;
  tools?: string[];
  ask?: boolean;
  timeout?: string;
  tier?: string;
  effort?: string;
  rounds?: number;
  outcomes?: Outcome[];
  branches?: Branch[];
  spawn?: {
    process: string;
    forEach: string;
    itemKey: string;
    parameters?: Record<string, string>;
    skipIf?: string;
    into?: string;
    join: { event: string; description: string; ends: string[]; set?: Record<string, string> };
    missing?: { event: string; description: string; set?: Record<string, string> };
  };
  files?: {
    path: string;
    content: string;
    shared?: boolean;
    description?: string;
    when?: string;
  }[];
  event?: string;
  eventDescription?: string;
  set?: Record<string, string>;
};
export type Cancel = {
  role: string;
  event: string;
  description: string;
  before?: string;
  /** The step that follows it (a closing file, a notice); without one the event is the end it stops at. */
  next?: string;
  message?: string;
  src: string;
};
export type Stop = {
  steps?: string[];
  next: string;
  set?: Record<string, string>;
  reason?: string;
};
export type Process = {
  name: string;
  description: string;
  outcome: string;
  goal?: string;
  acceptance?: Criterion[];
  parameters?: Param[];
  cells?: Cell[];
  constants?: Json;
  phases?: Phase[];
  start?: string;
  /** Step → the event it sends first on the way the example parameters lead, where that is not its first. */
  trial?: Record<string, string>;
  steps: Step[];
  ends: End[];
  /** Where agent steps go that give no result and say nothing of it themselves (`spreadStops`). */
  stops?: Stop[];
  loops?: Loop[];
  cancel?: Cancel;
  tier?: string;
  effort?: string;
  src?: string;
  entities?: Entity[];
  imports?: Flow[];
  exports?: Flow[];
  /** What starts a run of the root (docs/automation). */
  startsOn?: {
    kind: "event" | "schedule";
    event?: string;
    every?: string;
    at?: string;
    once?: string;
    parameters?: Record<string, string>;
    src?: string;
  };
  /** What every waiting step of the process reacts to (weave.ts). */
  reacts?: Reaction[];
  /** The compiler's own: a process it made, one written by hand, the handlers of composites. */
  generated?: boolean;
  fixed?: { chart: Json; manifest: Json; files: Record<string, string> };
  handlers?: { state: string; spawns: string[]; code: string }[];
};
export type Note = { what: string; why: string; src?: string; finding?: string };
export type Model = {
  title: string;
  roles: Role[];
  processes: Process[];
  facts?: Fact[];
  conditions?: Condition[];
  doors?: Door[];
  duties?: Duty[];
  /** The compiler's own: who writes and who hears each fact, once written out (weave.ts). */
  weave?: {
    writers: Record<string, string[]>;
    lead?: string;
    beside: string[];
  };
  questions?: Json[];
  answers?: Json[];
  departures?: Note[];
  outOfScope?: Note[];
  assumptions?: Note[];
};

export const ENGINE_EVENTS = ["failed", "timedOut", "childFailed", "checkFailed"];

/** An event a step can send, with where it goes ("" for an end of the process, else a step or phase id) and how. */
export type Edge = {
  step: string;
  event: string;
  to: string;
  end?: string;
  how:
    | "answer"
    | "decline"
    | "deadline"
    | "outcome"
    | "revise"
    | "checkFailed"
    | "failed"
    | "timedOut"
    | "branch"
    | "join"
    | "missing"
    | "childFailed"
    | "write"
    | "wait"
    | "withdraw"
    | "reaction"
    | "exhausted";
  /** The cells this event writes (set targets, an agent outcome's required outputs). */
  writes: string[];
  loop?: Loop;
  /** Which of a form's answers or a decision's branches this is, where several send one event. */
  nth?: number;
};

/** The list a record holds under a key, made empty when there is none. */
export function listAt<T>(o: Record<string, T[]>, key: string): T[] {
  o[key] ??= [];
  return o[key];
}

/** Counts one more under a key: the count with it. */
export function countAt(o: Record<string, number>, key: string): number {
  o[key] = (o[key] ?? 0) + 1;
  return o[key];
}

export const camel = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
export const kebab = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
export const bare = (r: string) => r.replace(/\?$/, "");

export const cellOf = (p: Process, name: string) => (p.cells ?? []).find((c) => c.name === name);
export const paramOf = (p: Process, name: string) =>
  (p.parameters ?? []).find((x) => x.name === name);
export const stepOf = (p: Process, id: string) => p.steps.find((s) => s.id === id);
export const phaseOf = (p: Process, id: string) => (p.phases ?? []).find((s) => s.id === id);
export const endOf = (p: Process, ev: string) => p.ends.find((e) => e.event === ev);

/** The cells a CEL `set` map and an outcome write. */
const setTargets = (set?: Record<string, string>) => Object.keys(set ?? {});

/**
 * Every way a step sends an event, in a fixed order, with its target (`next[event]`, else an engine default): an
 * event two things send (an answer, and the decline or the deadline ending on the same end) is there once for each.
 */
export function movesOf(p: Process, s: Step): Edge[] {
  const ways = new Set<string>();
  return allMoves(p, s).filter(
    (e) => !ways.has(`${e.how}:${e.event}:${e.nth}`) && ways.add(`${e.how}:${e.event}:${e.nth}`),
  );
}

function allMoves(p: Process, s: Step): Edge[] {
  const out: Edge[] = [];
  const loops = (p.loops ?? []).filter((l) => l.step === s.id);
  const add = (event: string, how: Edge["how"], writes: string[], loop?: Loop, nth?: number) => {
    const target = s.next[event];
    const isEnd =
      target === undefined
        ? ENGINE_EVENTS.includes(event) || how === "revise"
        : !!endOf(p, target) || ENGINE_EVENTS.includes(target);
    const e: Edge = {
      step: s.id,
      event,
      to: target === undefined ? (how === "revise" ? s.id : "") : isEnd ? "" : target,
      how,
      writes,
      ...(loop ? { loop } : {}),
      ...(nth === undefined ? {} : { nth }),
    };
    if (target !== undefined && isEnd) e.end = target;
    if (target === undefined && how !== "revise") e.end = event;
    out.push(e);
  };
  const withLoops = (event: string, how: Edge["how"], writes: string[], nth?: number) => {
    const l = loops.find((x) => x.event === event);
    // a decline that goes round spends the bound too, with what it sets
    const declines = (s.answers ?? []).filter((a) => a.declined && a.event === event);
    const kept = writes.filter((w) => declines.every((a) => w in (a.set ?? {})));
    if (l)
      add(
        l.exhausted.event,
        "exhausted",
        [...new Set([...kept, ...setTargets(l.exhausted.set)])],
        l,
        nth,
      );
    add(event, how, writes, l, nth);
  };
  if (s.kind === "form") {
    const alike = (a: FormAnswer) =>
      (s.answers ?? []).filter((x) => x.event === a.event && !x.declined).length > 1;
    for (const [i, a] of (s.answers ?? []).entries()) {
      if (a.declined)
        add(
          a.event,
          "decline",
          setTargets(a.set),
          loops.find((x) => x.event === a.event),
        );
      else withLoops(a.event, "answer", setTargets(a.set), alike(a) ? i : undefined);
    }
    if (s.deadline) add(s.deadline.event, "deadline", setTargets(s.deadline.set));
  } else if (s.kind === "agent") {
    for (const o of s.outcomes ?? [])
      withLoops(o.event, "outcome", [...(o.requires ?? []), ...setTargets(o.set)]);
    // code is not sent back with its answer, and its answer needs no check
    if (!s.code) add("revise", "revise", []);
    for (const ev of [
      ...(s.code ? [] : ["checkFailed"]),
      "failed",
      ...(s.timeout ? ["timedOut"] : []),
    ] as const)
      add(ev, ev as Edge["how"], setTargets(s.failures?.[ev]?.set));
  } else if (s.kind === "decision") {
    for (const [i, b] of (s.branches ?? []).entries()) {
      const alike = (s.branches ?? []).filter((x) => x.event === b.event).length > 1;
      withLoops(b.event, "branch", setTargets(b.set), alike ? i : undefined);
    }
  } else if (s.kind === "spawn" && s.spawn) {
    withLoops(s.spawn.join.event, "join", [
      ...(s.spawn.into ? [s.spawn.into] : []),
      ...setTargets(s.spawn.join.set),
    ]);
    if (s.spawn.missing) add(s.spawn.missing.event, "missing", setTargets(s.spawn.missing.set));
    add("childFailed", "childFailed", setTargets(s.failures?.childFailed?.set));
  } else if (s.kind === "write") {
    const files = (s.files ?? [])
      .filter((f) => !f.shared && !f.path.includes("${"))
      .map((f) => f.path);
    withLoops(s.event ?? "written", "write", [...files, ...setTargets(s.set)]);
  } else if (s.kind === "wait" && s.wait) {
    add(s.wait.event, "wait", []);
  }
  for (const h of s.heard ?? []) withLoops(h.event, "reaction", setTargets(h.set));
  if (s.withdraw) add(s.withdraw.event, "withdraw", []);
  return out;
}

/** Every event of a step once: the first way it is sent, writing only what every way writes. */
export function edgesOf(p: Process, s: Step): Edge[] {
  const seen = new Map<string, Edge>();
  for (const e of allMoves(p, s)) {
    const prev = seen.get(e.event);
    if (!prev) seen.set(e.event, e);
    else prev.writes = prev.writes.filter((w) => e.writes.includes(w));
  }
  return [...seen.values()];
}

/**
 * The process with its cancel offered on every step that waits (a form, children, a timer) and can be reached
 * before `cancel.before`. The canceller's own form needs none when declining it already cancels. Agent work is
 * left out: it ends by itself, and the next step that waits offers the cancel. So are the steps that follow the
 * cancel: what was cancelled is not cancelled again.
 */
export function placeCancel(p0: Process): Process {
  const c = p0.cancel;
  if (!c) return p0;
  const p: Process = structuredClone(p0);
  const stop = c.before ? entryStep(p, c.before) : undefined;
  const target = c.next ?? c.event;
  /** The steps reached from one, short of `short`. */
  const from = (id: string | undefined, short?: string) => {
    const seen = new Set<string>();
    const todo = [id];
    while (todo.length) {
      const s = stepOf(p, todo.pop() ?? "");
      if (!s || s.id === short || seen.has(s.id)) continue;
      seen.add(s.id);
      for (const e of edgesOf(p, s)) if (e.to) todo.push(entryStep(p, e.to));
    }
    return seen;
  };
  const seen = from(entryStep(p, p.start ?? p.steps[0].id), stop);
  const after = c.next ? from(entryStep(p, c.next)) : new Set<string>();
  for (const s of p.steps) {
    if (!seen.has(s.id) || after.has(s.id)) continue;
    if (!["form", "spawn", "wait"].includes(s.kind)) continue;
    const cancels = (s.answers ?? []).some((a) => a.declined && s.next[a.event] === target);
    if (s.kind === "form" && s.role === c.role && cancels) continue;
    s.withdraw = c;
    s.next[c.event] ??= target;
  }
  return p;
}

/** The answer of a form a move is. */
export function answerOf(s: Step, e: Edge): FormAnswer | undefined {
  const event = e.how === "exhausted" ? e.loop?.event : e.event;
  if (e.nth !== undefined) return s.answers?.[e.nth];
  return s.answers?.find((a) => a.event === event && !a.declined);
}

/** The branch of a decision a move is. */
export function branchOf(s: Step, e: Edge): Branch | undefined {
  const event = e.how === "exhausted" ? e.loop?.event : e.event;
  return e.nth === undefined ? s.branches?.find((b) => b.event === event) : s.branches?.[e.nth];
}

/** What a move is called in the model: its own event, where it is sent under its end's name. */
export function saidOf(s: Step, e: Edge): string {
  if (e.how === "exhausted") return e.event;
  const own =
    e.how === "answer"
      ? answerOf(s, e)
      : e.how === "branch"
        ? branchOf(s, e)
        : e.how === "decline"
          ? s.answers?.find((a) => a.declined && a.event === e.event)
          : undefined;
  return own?.as ?? e.event;
}

/** The step a target names: a step, or a phase's first step (recursively). */
export function entryStep(p: Process, id: string): string | undefined {
  if (stepOf(p, id)) return id;
  const ph = phaseOf(p, id);
  return ph ? entryStep(p, ph.steps[0]) : undefined;
}

/** What a step reads and writes, as cells (parameters left out). */
export function readsOf(p: Process, s: Step): { name: string; optional: boolean }[] {
  return (s.reads ?? [])
    .map((r) => ({ name: bare(r), optional: r.endsWith("?") }))
    .filter((r) => !paramOf(p, r.name) || cellOf(p, r.name));
}
export function writesOf(p: Process, s: Step): string[] {
  const set = new Set<string>(s.writes ?? []);
  for (const e of edgesOf(p, s)) for (const w of e.writes) set.add(w);
  if (s.kind === "spawn" && s.spawn?.into) set.add(s.spawn.into);
  for (const l of p.loops ?? []) if (l.step === s.id) set.add(l.id);
  return [...set].filter((w) => cellOf(p, w));
}

/** Semantic problems of the model, one line each (a model error: the writer fixes the model). */
export function modelProblems(m: Model): string[] {
  const out: string[] = [];
  const roles = new Set(m.roles.map((r) => r.id));
  const procs = new Set(m.processes.map((p) => p.name));
  if (m.roles.filter((r) => r.starts).length < 1) out.push("roles: no role `starts` the run");
  for (const r of m.roles)
    if (r.kind === "agent" && (!r.tier || !r.effort))
      out.push(`role ${r.id}: an agent role needs tier and effort`);
  for (const r of m.roles)
    if (r.failure && r.kind !== "system") out.push(`role ${r.id}: failure is for a system role`);
  for (const p of m.processes) {
    const at = (x: string) => `${p.name}${x ? "/" + x : ""}`;
    const ids = new Set<string>();
    for (const x of [...p.steps.map((s) => s.id), ...(p.phases ?? []).map((ph) => ph.id)]) {
      if (ids.has(x))
        out.push(`${at(x)}: the id is used twice (steps and phases share one namespace)`);
      ids.add(x);
    }
    if (ids.has(p.name)) out.push(`${at(p.name)}: a step or phase may not have the process's name`);
    const cells = new Set((p.cells ?? []).map((c) => c.name));
    const params = new Set((p.parameters ?? []).map((x) => x.name));
    for (const c of p.cells ?? [])
      if (params.has(c.name)) out.push(`${at("")}: ${c.name} is both a cell and a parameter`);
    for (const c of p.cells ?? [])
      if (c.kind === "var" && !c.schema) out.push(`${at("")}: var ${c.name} needs a schema`);
    const ends = new Set(p.ends.map((e) => e.event));
    if (p === m.processes[0])
      for (const prm of p.parameters ?? [])
        if (prm.default === undefined && prm.example === undefined)
          out.push(
            `${at("")}: the start parameter ${prm.name} has no default: give it an example (a realistic value the generated paths and the real-agent run start from)`,
          );
    for (const [id, ev] of Object.entries(p.trial ?? {})) {
      const s = stepOf(p, id);
      if (!s) out.push(`${at("")}: trial names ${id}, no step`);
      else if (!movesOf(p, s).some((e) => e.event === ev))
        out.push(`${at(id)}: trial sends ${ev}, which the step does not`);
    }
    if (p.start && !ids.has(p.start)) out.push(`${at("")}: start ${p.start} is no step or phase`);
    const placed = new Map<string, string>();
    for (const ph of p.phases ?? [])
      for (const x of ph.steps) {
        if (!ids.has(x)) out.push(`${at(ph.id)}: phase lists ${x}, which is no step or phase`);
        if (placed.has(x)) out.push(`${at(x)}: in two phases (${placed.get(x)}, ${ph.id})`);
        placed.set(x, ph.id);
      }
    const known = (name: string) => cells.has(name) || params.has(name);
    for (const s of p.steps) {
      for (const r of s.also ?? [])
        if (m.roles.find((x) => x.id === r)?.kind !== "person")
          out.push(`${at(s.id)}: also ${r} is no person in roles`);
      if (s.role && !roles.has(s.role)) out.push(`${at(s.id)}: role ${s.role} is not in roles`);
      for (const u of s.uses ?? [])
        if (m.roles.find((r) => r.id === u)?.kind !== "system")
          out.push(`${at(s.id)}: uses ${u}, which is no system role`);
      if (s.kind === "agent" && s.role && m.roles.find((r) => r.id === s.role)?.kind === "person")
        out.push(`${at(s.id)}: an agent step with a person's role ${s.role}`);
      if (s.kind === "form" && !s.role)
        out.push(`${at(s.id)}: a form needs the role of the person asked`);
      for (const r of s.reads ?? [])
        if (!known(bare(r)))
          out.push(`${at(s.id)}: reads ${bare(r)}, which is no cell or parameter`);
      for (const w of s.writes ?? [])
        if (!cells.has(w)) out.push(`${at(s.id)}: writes ${w}, which is no cell`);
      const es = edgesOf(p, s);
      for (const e of es)
        for (const w of e.writes)
          if (!cells.has(w)) out.push(`${at(s.id)}: ${e.event} writes ${w}, which is no cell`);
      // a step's events are named where they arise: say where, or the writer guesses names
      const more =
        s.kind === "form" && !s.deadline
          ? '; silence sends one named in the step\'s `deadline`: { "after": "15m", "event": "…", "description": "…" }'
          : s.kind === "agent" && !s.timeout
            ? '; `timedOut` once the step has a `timeout`: "30m"'
            : "";
      for (const t of [s.timeout, s.deadline?.after, s.wait?.after])
        if (typeof t === "string" && parseDuration(t) === undefined)
          out.push(`${at(s.id)}: ${JSON.stringify(t)} is not a duration ${durationHint}`);
      for (const [ev, to] of Object.entries(s.next)) {
        if (!es.some((e) => e.event === ev))
          out.push(
            `${at(s.id)}: next names ${ev}, which the step does not send (it sends ${es.map((e) => e.event).join(", ")}${more})`,
          );
        if (!ids.has(to) && !ends.has(to) && !ENGINE_EVENTS.includes(to))
          out.push(`${at(s.id)}: next ${ev} → ${to}: no step, phase or end of ${p.name}`);
        if (ids.has(to) && phaseOf(p, to) === undefined && placed.has(to)) {
          const ph = phaseOf(p, placed.get(to)!)!;
          if (ph.steps[0] !== to && !insidePhase(p, s.id, ph.id))
            out.push(
              `${at(s.id)}: next ${ev} → ${to}, inside phase ${ph.id} but not its first step: enter a phase at its first step`,
            );
        }
      }
      for (const e of es) {
        const plain = !ENGINE_EVENTS.includes(e.event) && e.how !== "revise";
        if (plain && s.next[e.event] === undefined)
          out.push(`${at(s.id)}: ${e.event} has no next (a step, a phase or an end)`);
      }
      for (const [ev, f] of Object.entries(s.failures ?? {})) {
        if (!es.some((e) => e.event === ev && ENGINE_EVENTS.includes(ev)))
          out.push(`${at(s.id)}: failures.${ev}: the step never ends that way`);
        else if (s.next[ev] === undefined)
          out.push(`${at(s.id)}: failures.${ev} has no next: say where the run goes on ${ev}`);
        if (/\boutputs\./.test(JSON.stringify(f)))
          out.push(
            `${at(s.id)}: failures.${ev} reads outputs: no answer was accepted; read vars or state.reason`,
          );
      }
      if (s.kind === "form") {
        const f = s.form!;
        if (!s.open && !(s.answers ?? []).some((a) => a.declined))
          out.push(`${at(s.id)}: every form can be declined: give an answer with declined: true`);
        if (f.kind === "questions" && !(f.fields ?? []).length)
          out.push(`${at(s.id)}: a questions form needs fields`);
        if (f.kind === "choice" && !(f.options ?? []).length)
          out.push(`${at(s.id)}: a choice form needs options`);
        if (s.deadline && !s.deadline.after && !s.deadline.at)
          out.push(`${at(s.id)}: a deadline needs after or at`);
        if (s.deadline?.at && !known(s.deadline.at))
          out.push(`${at(s.id)}: deadline at ${s.deadline.at}: no cell or parameter`);
        if (f.display && !cells.has(f.display))
          out.push(`${at(s.id)}: display ${f.display} is no file cell`);
        const names = new Set(
          f.kind === "approval"
            ? ["decision", "comment"]
            : f.kind === "choice"
              ? ["choice", "comment"]
              : (f.fields ?? []).map((x) => x.name),
        );
        for (const a of s.answers ?? []) {
          if (a.when && typeof a.when === "object")
            for (const k of Object.keys(a.when))
              if (!names.has(k))
                out.push(
                  `${at(s.id)}: answer ${a.event} tests ${k}, which the form does not have (${[...names].join(", ")})`,
                );
          for (const k of a.require ?? [])
            if (!names.has(k))
              out.push(
                `${at(s.id)}: answer ${a.event} requires ${k}, which the form does not have`,
              );
          for (const x of [a.when, a.reason, ...Object.values(a.set ?? {})])
            if (typeof x === "string")
              for (const mm of x.matchAll(/\banswer\.(\w+)/g))
                if (!names.has(mm[1]) && !(a.declined && mm[1] === "reason"))
                  out.push(
                    `${at(s.id)}: answer ${a.event} reads answer.${mm[1]}, which the form does not have`,
                  );
        }
      }
      if (s.kind === "wait" && !s.wait && !s.heard?.length)
        out.push(
          `${at(s.id)}: a wait needs \`wait\` (a time) or \`reacts\` (what it waits to hear)`,
        );
      if (s.kind === "wait" && s.wait) {
        if (!s.wait.after === !s.wait.at) out.push(`${at(s.id)}: a wait needs after or at`);
        if (s.wait.at && !known(s.wait.at))
          out.push(`${at(s.id)}: waits until ${s.wait.at}, which is no cell or parameter`);
      }
      if (s.kind === "agent") {
        if (!s.role) out.push(`${at(s.id)}: an agent step needs its agent role`);
        if (!(s.writes ?? []).length && !s.code)
          out.push(`${at(s.id)}: an agent step writes at least one cell`);
        for (const o of s.outcomes ?? [])
          for (const r of o.requires ?? [])
            if (!(s.writes ?? []).includes(r))
              out.push(
                `${at(s.id)}: outcome ${o.event} requires ${r}, which the step does not write`,
              );
      }
      if (s.kind === "decision") {
        const bs = s.branches ?? [];
        if (bs.length && bs[bs.length - 1].when.trim() !== "true")
          out.push(`${at(s.id)}: a decision's last branch is "when": "true"`);
      }
      if (s.kind === "spawn" && s.spawn) {
        if (!procs.has(s.spawn.process))
          out.push(`${at(s.id)}: spawns ${s.spawn.process}, which is no process of the model`);
        const child = m.processes.find((x) => x.name === s.spawn!.process);
        if (child) {
          for (const e of s.spawn.join.ends)
            if (!child.ends.some((x) => x.event === e))
              out.push(`${at(s.id)}: join waits for end ${e}, which ${child.name} does not have`);
          // the ends a child can stop on (a failed child sends childFailed instead: it is not an end the join sees)
          const childEnds = new Set(
            child.steps.flatMap((cs) =>
              edgesOf(child, cs)
                .filter((e) => !e.to && !["failed", "childFailed"].includes(e.end ?? e.event))
                .map((e) => e.end ?? e.event),
            ),
          );
          const other = [...childEnds].filter((e) => !s.spawn!.join.ends.includes(e));
          if (s.spawn.missing && !other.length)
            out.push(
              `${at(s.id)}: missing can never fire: ${child.name} ends only on ${[...childEnds].join(", ")}, all joined on (a failed child sends childFailed: route that with next)`,
            );
          if (!s.spawn.missing && other.length)
            out.push(
              `${at(s.id)}: ${child.name} can also end ${other.join(", ")}, which the join does not wait for: give spawn.missing (and route it), or join on those ends too`,
            );
          for (const prm of child.parameters ?? [])
            if (prm.default === undefined && !(prm.name in (s.spawn.parameters ?? {})))
              out.push(`${at(s.id)}: ${child.name}'s parameter ${prm.name} is not bound`);
          for (const k of Object.keys(s.spawn.parameters ?? {}))
            if (!(child.parameters ?? []).some((x) => x.name === k))
              out.push(`${at(s.id)}: binds ${k}, which ${child.name} has no parameter for`);
        }
      }
      if (s.kind === "write") {
        for (const f of s.files ?? [])
          if (!f.shared && !f.path.includes("${") && !cells.has(f.path))
            out.push(`${at(s.id)}: writes file ${f.path}, which is no file cell`);
      }
    }
    for (const l of p.loops ?? []) {
      const s = stepOf(p, l.step);
      if (!s) {
        out.push(`${at("")}: loop ${l.id} names step ${l.step}, which does not exist`);
        continue;
      }
      if (!edgesOf(p, s).some((e) => e.event === l.event && e.how !== "exhausted"))
        out.push(`${at(s.id)}: loop ${l.id} bounds ${l.event}, which the step does not send`);
      if (s.next[l.exhausted.event] === undefined)
        out.push(`${at(s.id)}: loop ${l.id}'s exhausted event ${l.exhausted.event} has no next`);
      if (!cells.has(l.id))
        out.push(
          `${at("")}: loop ${l.id} counts in a var cell named ${l.id} (schema integer): declare it`,
        );
    }
    if (p.cancel) {
      const c = p.cancel;
      if (!roles.has(c.role)) out.push(`${p.name}: cancel's role ${c.role} is not in roles`);
      if (c.next === undefined && !ends.has(c.event))
        out.push(
          `${p.name}: cancel sends ${c.event}, which is no end of ${p.name}: name the end it stops at, or give the step that follows it as \`next\``,
        );
      if (c.next !== undefined && !ids.has(c.next))
        out.push(`${p.name}: cancel goes on to ${c.next}, which is no step or phase`);
      if (c.next !== undefined && ends.has(c.event))
        out.push(
          `${p.name}: cancel sends ${c.event}, the name of an end, but goes on to ${c.next}: name what the person did (cancelAsked)`,
        );
      if (c.before && !ids.has(c.before))
        out.push(`${p.name}: cancel is offered before ${c.before}, which is no step or phase`);
      if (c.next !== undefined || ends.has(c.event))
        for (const s of placeCancel(p).steps)
          if (s.withdraw && s.next[c.event] !== (c.next ?? c.event))
            out.push(
              `${at(s.id)}: sends ${c.event} to ${s.next[c.event]}, but ${c.event} is the cancel's event: rename the step's`,
            );
    }
    // the extended model (REDESIGN.md): entities and their states, ends' outputs, imports and exports
    const ents = new Map((p.entities ?? []).map((e) => [e.id, new Set(e.states.map((x) => x.id))]));
    for (const s of p.steps)
      for (const [ev, es] of Object.entries(s.enters ?? {})) {
        const [en, st] = es.split(".");
        if (!ents.has(en)) out.push(`${at(s.id)}: enters ${es}: ${en} is no entity of ${p.name}`);
        else if (!ents.get(en)!.has(st))
          out.push(`${at(s.id)}: enters ${es}: ${st} is no state of ${en}`);
        if (!edgesOf(p, s).some((e) => e.event === ev))
          out.push(`${at(s.id)}: enters names ${ev}, which the step does not send`);
      }
    for (const e of p.ends)
      for (const o of e.outputs ?? [])
        if (!cells.has(o)) out.push(`${at("")}: end ${e.event} outputs ${o}, which is no cell`);
    for (const x of p.imports ?? [])
      if (!known(x.name) && !x.name.includes("/"))
        out.push(`${at("")}: imports ${x.name}, which is no cell or parameter`);
    for (const x of p.exports ?? [])
      if (!cells.has(x.name) && !x.name.includes("/"))
        out.push(
          `${at("")}: exports ${x.name}, which is no cell (a shared file is a path with a /)`,
        );
    // reachability
    const seen = new Set<string>();
    const first = entryStep(p, p.start ?? p.steps[0].id);
    const todo = first ? [first] : [];
    const cancelled = p.cancel?.next && entryStep(p, p.cancel.next);
    if (cancelled) todo.push(cancelled);
    while (todo.length) {
      const x = todo.pop()!;
      if (seen.has(x)) continue;
      seen.add(x);
      const s = stepOf(p, x);
      if (s)
        for (const e of edgesOf(p, s)) {
          const t = e.to ? entryStep(p, e.to) : undefined;
          if (t) todo.push(t);
        }
    }
    for (const s of p.steps)
      if (!seen.has(s.id)) out.push(`${at(s.id)}: no route reaches it from the start`);
  }
  return out;
}

export function insidePhase(p: Process, id: string, phase: string): boolean {
  const ph = phaseOf(p, phase);
  if (!ph) return false;
  return ph.steps.some((x) => x === id || insidePhase(p, id, x));
}

const pascal = (x: string) =>
  x.replace(/(^|[^A-Za-z0-9]+)([a-z0-9])/gi, (_, _s, c) => c.toUpperCase());

/**
 * An event the engine sends itself (an agent that cannot work, a child that failed) is sent by no rule, so it cannot
 * take an end's name: a step that only sends the end's event stands between, in the phase of the step it follows.
 */
function endAfter(p: Process, s: Step, to: string, failed = true): string {
  const ph = (p.phases ?? []).find((x) => x.steps.includes(s.id));
  const taken = (id: string) => !!stepOf(p, id) || !!phaseOf(p, id);
  const base = `End${pascal(to)}`;
  let id = base;
  for (let i = 2; taken(id); i++) {
    const there = stepOf(p, id);
    const home = (p.phases ?? []).find((x) => x.steps.includes(id));
    if (there && home?.id === ph?.id) return id;
    id = `${base}${i}`;
  }
  const end = endOf(p, to)!;
  p.steps.push({
    id,
    kind: "decision",
    src: `(engine) ${end.src ?? end.description}`,
    description: `End the run as ${to}.`,
    outcome: failed
      ? `The run ends as ${to}: a step before had no result.`
      : `The run ends as ${to}: ${end.description}`,
    reads: [],
    branches: [
      {
        event: to,
        description: failed
          ? "The decision read that a step had no result."
          : "The decision read what the step before found.",
        when: "true",
      },
    ],
    next: { [to]: to },
  } as Step);
  ph?.steps.push(id);
  return id;
}

/**
 * An engine event keeps its name, and a phase sends each name to one place: where a step's own leaves the phase for a
 * step while another's goes elsewhere (to the end, say), a step inside the phase sends it on under a name of its own.
 */
function relayFailure(p: Process, s: Step, ev: string, to: string): string | undefined {
  const ph = (p.phases ?? []).find((x) => x.steps.includes(s.id));
  if (!ph || to === ph.id || insidePhase(p, to, ph.id)) return;
  const others = p.steps.filter(
    (x) =>
      x !== s &&
      insidePhase(p, x.id, ph.id) &&
      (x.kind === "agent" || x.kind === "spawn") &&
      (ev !== "timedOut" || !!x.next[ev]) &&
      (ev !== "childFailed" || x.kind === "spawn") &&
      x.next[ev] !== to,
  );
  if (!others.length) return;
  const own = `${s.id}${pascal(ev)}`;
  let id = own;
  for (let i = 2; stepOf(p, id) || phaseOf(p, id); i++) id = `${own}${i}`;
  const event = id[0].toLowerCase() + id.slice(1);
  p.steps.push({
    id,
    kind: "decision",
    src: `(engine) ${s.src ?? s.description}`,
    description: `Send the run on from ${s.id}, which ended with ${ev}.`,
    outcome: `${s.id} is known to have ended with ${ev}.`,
    reads: [],
    branches: [
      { event, description: `${s.id} ended with ${ev}.`, when: "true", reason: "state.reason" },
    ],
    next: { [event]: to },
  } as Step);
  ph.steps.push(id);
  return id;
}

/** The end of a child whose agent could not work, where its parent waits for every child (`settleChildren`). */
const COULD_NOT_WORK = "couldNotWork";

/** The root with the files it says it exports among its results: each is given back where the run made it. */
export function giveExports(p0: Process): Process {
  const p: Process = structuredClone(p0);
  const out = new Set((p.exports ?? []).map((x) => x.name));
  for (const c of p.cells ?? []) if (c.kind === "file" && out.has(c.name)) c.result = true;
  return p;
}

/**
 * A child that fails makes its parent leave at once, stopping the children still at work. Where the parent has a way
 * for a child that ends short of the join (`missing`) and no other for one that fails, the child ends on an end of its
 * own instead, so every child ends first.
 */
export function settleChildren(m0: Model): Model {
  const m: Model = structuredClone(m0);
  for (const child of m.processes) {
    const by = m.processes.flatMap((p) => p.steps).filter((s) => s.spawn?.process === child.name);
    const waits = (s: Step) =>
      !!s.spawn?.missing &&
      [undefined, s.next[s.spawn.missing.event]].includes(s.next.childFailed) &&
      s.next.childFailed !== "failed";
    if (child === m.processes[0] || !by.length || !by.every(waits)) continue;
    const lost = child.steps.filter((s) => s.kind === "agent" && s.next.failed === undefined);
    if (!lost.length || child.ends.some((e) => e.event === COULD_NOT_WORK)) continue;
    child.ends.push({
      event: COULD_NOT_WORK,
      description: `An agent of ${child.name} could not work.`,
      success: false,
      src: "(engine) a child that cannot work stops no other",
      outputs: [],
    });
    for (const s of lost) s.next.failed = COULD_NOT_WORK;
    for (const s of by) delete s.next.childFailed;
  }
  return m;
}

/** The step's reads a text names. */
const readIn = (s: Step, text: string) =>
  (s.reads ?? []).filter((r) =>
    new RegExp(`\\b${bare(r).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(text),
  );

/** How a step stopped with no accepted answer, in words. */
const STOPPED: Record<string, string> = {
  failed: "could not work",
  timedOut: "ran out of time",
  childFailed: "lost a child",
  checkFailed: "gave no answer its check accepts",
};

/** What cells hold once they are set, as facts: a value as it is, a text by what it tells. */
const factsSet = (set: Record<string, string> = {}): string =>
  Object.entries(set)
    .map(([cell, x]) => {
      const v = x.trim();
      if (/^(''|"")$/.test(v)) return `${cell} is empty`;
      if (/^(true|false|null|-?\d+(\.\d+)?|'[^']*'|"[^"]*"|\[\]|\{\})$/.test(v))
        return `${cell} is ${v}`;
      if (/\bstate\.reason\b/.test(v)) return `${cell} says why`;
      // a value handed on, or a fallback where there is none: told in words, not as the rule computes it
      const from = /^(?:has\(vars\.(\w+)\) \? vars\.\1 : [^?:]+|vars\.(\w+))$/.exec(v);
      const other = from?.[1] ?? from?.[2];
      const none = from?.[1] ? ", where there is one" : "";
      if (!other) return `${cell} is set`;
      return other === cell
        ? `${cell} keeps its value${none}`
        : `${cell} holds the value of ${other}${none}`;
    })
    .join("; ");

/** The two ways an agent step ends with no result. */
const NO_RESULT = ["failed", "checkFailed"];
const stopFor = (p: Process, s: Step): Stop | undefined =>
  s.kind === "agent"
    ? ((p.stops ?? []).find((x) => x.steps?.includes(s.id)) ??
      // the step that hands the stopped work over does not hand over itself
      (p.stops ?? []).find((x) => !x.steps && x.next !== s.id))
    : undefined;

/** What is wrong with a process's `stops`, in its own words: spread, one mistake would read as one for each step. */
export function stopProblems(m: Model): string[] {
  return m.processes.flatMap((p) => {
    const at = (i: number) => `${p.name}.stops[${i}]`;
    const targets = new Set([...p.steps, ...(p.phases ?? [])].map((x) => x.id));
    for (const e of p.ends) targets.add(e.event);
    const out: string[] = [];
    (p.stops ?? []).forEach((x, i) => {
      if (!targets.has(x.next)) out.push(`${at(i)}.next: ${x.next} is no step, phase or end`);
      for (const id of x.steps ?? []) {
        const s = stepOf(p, id);
        if (s?.kind !== "agent") out.push(`${at(i)}.steps: ${id} is no agent step of ${p.name}`);
        else if (id === x.next) out.push(`${at(i)}: ${id} would go to itself`);
      }
      const texts = [...Object.values(x.set ?? {}), x.reason ?? ""];
      if (texts.some((t) => /\boutputs\./.test(t)))
        out.push(`${at(i)} reads outputs: no answer was accepted; read vars or state.reason`);
      if (!x.steps && (p.stops ?? []).findIndex((y) => !y.steps) !== i)
        out.push(`${at(i)}: a second rule for every step is never used; name its steps`);
    });
    return out;
  });
}

/** `stops` written out on the steps it is for, where the step does not say itself where `failed` or `checkFailed` goes. */
export function spreadStops(m0: Model): Model {
  if (!m0.processes.some((p) => p.stops)) return m0;
  const m: Model = structuredClone(m0);
  for (const p of m.processes) {
    for (const s of p.steps) {
      const x = stopFor(p, s);
      if (!x) continue;
      const said = (t: string) => t.replaceAll("{{step}}", s.id);
      for (const ev of NO_RESULT) {
        if (s.next[ev] || s.code) continue;
        s.next[ev] = x.next;
        const own = s.failures?.[ev];
        const reason = own?.reason ?? (x.reason === undefined ? undefined : said(x.reason));
        const set = {
          ...Object.fromEntries(Object.entries(x.set ?? {}).map(([c, t]) => [c, said(t)])),
          ...own?.set,
        };
        if (reason !== undefined || Object.keys(set).length)
          s.failures = {
            ...s.failures,
            [ev]: { set, ...(reason === undefined ? {} : { reason }) },
          };
      }
    }
    delete p.stops;
  }
  return m;
}

const escaped = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * What holds where an agent or a child stopped (`failures`): the engine sends such an event through no rule, so it
 * leads to a step that sets the cells and sends the run on, in the phase of the step that stopped. Events that set
 * the same and go to the same place share one.
 */
export function settleFailures(p0: Process): Process {
  const p: Process = structuredClone(p0);
  // a rule's own message tells the agent what to send ("Return event passed with …"), not a person what happened
  const plain = (s: Step, x: string) => {
    const own = (s.outcomes ?? [])
      .map((o) => (o.message ?? "").split(/\$\{|\n/)[0].slice(0, 60))
      .filter((y) => y.trim());
    const told = [...new Set(["First see that ", "Return event ", ...own])]
      .map((y) => `state.reason.startsWith(${JSON.stringify(y)})`)
      .join(" || ");
    return x.replace(
      /(?<![\w.])state\.reason\b/g,
      `(${told} ? "its answers did not pass the check" : state.reason)`,
    );
  };
  for (const s of [...p.steps]) {
    const alike = new Map<string, string[]>();
    for (const [ev, { set, reason }] of Object.entries(s.failures ?? {})) {
      if (!s.next[ev] || (!reason && !Object.keys(set ?? {}).length)) continue;
      const key = JSON.stringify([s.next[ev], Object.entries(set ?? {}).sort(), reason]);
      alike.set(key, [...(alike.get(key) ?? []), ev]);
    }
    for (const evs of alike.values()) {
      const to = s.next[evs[0]];
      const said = s.failures![evs[0]];
      const reason = plain(s, said.reason ?? "state.reason");
      const set =
        said.set && Object.fromEntries(Object.entries(said.set).map(([c, x]) => [c, plain(s, x)]));
      const own = `${s.id}${evs.length > 1 ? "Stopped" : pascal(evs[0])}`;
      let id = own;
      for (let i = 2; stepOf(p, id) || phaseOf(p, id); i++) id = `${own}${i}`;
      const event = camel(id);
      const text = [...Object.values(set ?? {}), reason].join(" ");
      const how = `${s.id} ${evs.length > 1 ? "gave no result" : (STOPPED[evs[0]] ?? `ended with ${evs[0]}`)}`;
      const facts = factsSet(set);
      p.steps.push({
        id,
        kind: "decision",
        src: `(engine) ${s.src ?? s.description}`,
        description: `Record that ${how}.`,
        outcome: facts ? `${facts}: ${how}.` : `The next step is told why ${how}.`,
        reads: readIn(s, text),
        branches: [
          {
            event,
            description: `${how}.`,
            when: "true",
            ...(set ? { set } : {}),
            // what the engine would have told the next step itself
            reason,
          },
        ],
        next: { [event]: to },
      } as Step);
      (p.phases ?? []).find((x) => x.steps.includes(s.id))?.steps.push(id);
      for (const ev of evs) s.next[ev] = id;
    }
    // a cell only the stop sets is no answer of the agent: asked for one, it could tell of a stop that never was
    const theirs = Object.values(s.failures ?? {}).flatMap((x) => Object.keys(x.set ?? {}));
    const used = JSON.stringify(s.outcomes ?? []);
    if (s.kind === "agent")
      s.writes = s.writes?.filter(
        (c) => !theirs.includes(c) || new RegExp(`(?<!\\w)${escaped(c)}(?!\\w)`).test(used),
      );
    delete s.failures;
  }
  return p;
}

/**
 * The engine takes a timer's event as it is, through no rule, so a deadline cannot set cells itself: it leads to a
 * step that sets them and sends the deadline's own event on, in the phase of the form.
 */
export function settleDeadlines(p0: Process): Process {
  const p: Process = structuredClone(p0);
  for (const s of [...p.steps]) {
    const d = s.deadline;
    if (s.kind !== "form" || !d?.set || !Object.keys(d.set).length) continue;
    const { event, set } = d;
    const own = `${s.id}Late`;
    let id = own;
    for (let i = 2; stepOf(p, id) || phaseOf(p, id); i++) id = `${own}${i}`;
    // a name of its own: another way out of the form may send the deadline's event too, or it may be an end's
    const used = (x: string) => x === event || x in s.next || !!endOf(p, x);
    let passed = "deadlinePassed";
    for (let i = 2; used(passed); i++) passed = `deadlinePassed${i}`;
    const text = Object.values(set).join(" ");
    const to = s.next[event];
    p.steps.push({
      id,
      kind: "decision",
      src: s.src,
      description: `Record that nobody answered ${s.id} in time.`,
      outcome: `${factsSet(set)}: nobody answered ${s.id} in time.`,
      reads: readIn(s, text),
      branches: [{ event, description: d.description, when: "true", set }],
      next: { [event]: to },
    } as Step);
    (p.phases ?? []).find((x) => x.steps.includes(s.id))?.steps.push(id);
    const others = [...(s.answers ?? []), ...(s.withdraw ? [s.withdraw] : [])];
    if (!others.some((x) => x.event === event)) delete s.next[event];
    s.next[passed] = id;
    s.deadline = { ...d, event: passed };
    delete s.deadline.set;
  }
  return p;
}

/**
 * An event sent straight to an end of another name is sent under the end's name (the engine leaves a process
 * with the event itself): `next: { givenUp: "rejected" }` makes the step send `rejected`.
 */
export function normalizeEvents(p0: Process): { p: Process; renamed: string[] } {
  const p: Process = structuredClone(p0);
  const renamed: string[] = [];
  for (const s of [...p.steps]) {
    const said = { ...s.next };
    for (const [ev, to] of Object.entries(said)) {
      const isEnd = !!endOf(p, to) || ENGINE_EVENTS.includes(to);
      if (!isEnd && ENGINE_EVENTS.includes(ev)) {
        const relay = relayFailure(p, s, ev, to);
        if (relay) s.next[ev] = relay;
      }
      if (!isEnd || to === ev) continue;
      const own = [...(s.outcomes ?? []), ...(s.answers ?? []), ...(s.branches ?? [])];
      if (ENGINE_EVENTS.includes(ev) && endOf(p, to) && !own.some((x) => x.event === ev)) {
        s.next[ev] = endAfter(p, s, to);
        continue;
      }
      // an agent names the fact it found: two that end alike keep their names, a step between them and the end
      const alike = (s.outcomes ?? []).filter((o) => said[o.as ?? o.event] === to);
      const bounded = (p.loops ?? []).some((l) => l.step === s.id && l.exhausted.event === ev);
      if (s.kind === "agent" && alike.length > 1 && endOf(p, to) && !bounded) {
        s.next[ev] = endAfter(p, s, to, false);
        continue;
      }
      const r = (x: { event: string; as?: string } | undefined) => {
        if (x && x.event === ev) x.event = to;
      };
      for (const x of own) if (x.event === ev) x.as = ev;
      (s.answers ?? []).forEach(r);
      (s.outcomes ?? []).forEach(r);
      (s.branches ?? []).forEach(r);
      r(s.spawn?.join);
      r(s.spawn?.missing);
      r(s.deadline);
      r(s.wait);
      (s.heard ?? []).forEach(r);
      if (s.event === ev) s.event = to;
      for (const l of p.loops ?? [])
        if (l.step === s.id) {
          if (l.event === ev) l.event = to;
          if (l.exhausted.event === ev) l.exhausted.event = to;
        }
      if (p.trial?.[s.id] === ev) p.trial[s.id] = to;
      delete s.next[ev];
      s.next[to] = to;
      // the texts an agent reads name the event it returns
      const word = new RegExp(`(?<![\\w.-])${ev}(?![\\w-])`, "g");
      // (a cell of that name is a cell)
      if (s.kind === "agent" && !cellOf(p, ev)) {
        if (s.brief && /[A-Z]/.test(ev)) s.brief = s.brief.replace(word, to);
        for (const o of s.outcomes ?? [])
          if (o.message && /[A-Z]/.test(ev)) o.message = o.message.replace(word, to);
      }
      renamed.push(`${p.name}/${s.id}: ${ev} → the end ${to}: sent as ${to}`);
    }
  }
  return { p, renamed };
}

const settled = new WeakMap<Process, Set<string>>();
/** No pass changes these processes any more: their cycles are worked out once (asked for each stand-in row tried). */
export function settle(processes: Process[]) {
  for (const p of processes) settled.set(p, cyclicOf(p));
}
/** The steps on a cycle: a path pins their visits, so a path without the loop is told from one with it. */
export function cyclicOf(p: Process): Set<string> {
  const known = settled.get(p);
  if (known) return known;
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
}

/** An expression without the conditions that choose between its lists of fixed words. */
const literalOnly = (x: string) =>
  /^\s*[^?[\]]*\?\s*\[["\w\s,-]*\]\s*:\s*\[["\w\s,-]*\]\s*$/.test(x) ? "" : x;

/**
 * Whether two items of a spawn may be one to it: its list comes from the run (a person's, an agent's), and nothing
 * refuses two that read alike. `path` is a shared file both children would write; without one only the key repeats.
 */
export function alikeItems(m: Model, p: Process, s: Step): { path?: string } | undefined {
  const sp = s.spawn;
  if (!sp) return;
  /** Whether a person, an agent or a caller gives the cell its value, not the process's own words. */
  const given = (name: string) =>
    p.steps.some((x) =>
      [...(x.outcomes ?? []), ...(x.answers ?? []), ...(x.branches ?? []), x].some((o) => {
        if ("requires" in o && o.requires?.includes(name)) return true;
        const set = (o as { set?: Record<string, string> }).set?.[name];
        return !!set && /\b(answer|outputs|vars|params|files|shared)\b/.test(literalOnly(set));
      }),
    );
  const lists = [...sp.forEach.matchAll(/\b(vars|params)\.(\w+)/g)].filter(([, from, name]) => {
    const schema = from === "vars" ? cellOf(p, name)?.schema : paramOf(p, name)?.schema;
    if (schema?.type !== "array" || schema.items?.enum) return false;
    return from === "params" || given(name);
  });
  if (!lists.length) return;
  const child = m.processes.find((x) => x.name === sp.process);
  /** What the items are told apart by, in an expression of the parent: its fields, and whether as a slug. */
  const by = (x: string) => ({
    fields: [...x.matchAll(/\bitem\.(\w+)/g)].map((y) => y[1]),
    slug: /\bslug\(/.test(`${x} ${sp.forEach}`),
  });
  const rules = p.steps.flatMap((x) => [
    ...(x.outcomes ?? []).map((o) => o.check ?? ""),
    ...(x.answers ?? []).map((a) => (typeof a.when === "string" ? a.when : "")),
    ...(x.branches ?? []).map((b) => b.when),
  ]);
  /** A rule counts the items that have this one's value, and wants one. */
  const refused = (x: string, slug: boolean) => {
    const { fields } = by(x);
    return rules.some(
      (r) =>
        /\.filter\(/.test(r) &&
        /\.size\(\)\s*(==\s*1|<=\s*1|<\s*2)|size\([\s\S]*\)\s*==\s*1/.test(r) &&
        (!slug || /\b(slug|normalize)\(/.test(r)) &&
        (fields.length
          ? fields.some((f) => new RegExp(`\\.${f}\\b\\)*\\s*==`).test(r))
          : lists.some(([, , name]) => new RegExp(`\\.${name}\\b`).test(r))),
    );
  };
  for (const f of child?.steps.flatMap((x) => x.files ?? []) ?? []) {
    if (!f.shared) continue;
    const named = [...f.path.matchAll(/\bparams\.(\w+)/g)]
      .map((x) => sp.parameters?.[x[1]] ?? "")
      .filter((x) => /\bitem\b/.test(x));
    // (a file of the group, no item's own, is written by all on purpose)
    if (!named.length) continue;
    const slug = /\bslug\(/.test(f.path) || named.some((x) => by(x).slug);
    if (!named.some((x) => /\bindex\b/.test(x) || refused(x, slug))) return { path: f.path };
  }
  return refused(sp.itemKey, by(sp.itemKey).slug) ? undefined : {};
}

/** Whether a text is a document in words, no data (JSON, a table) and no single line. */
export const isProse = (text: string) => text.includes("\n") && !/^\s*([[{|<]|---)/.test(text);
