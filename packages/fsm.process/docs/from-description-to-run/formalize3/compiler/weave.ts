// Storylines side by side. A model may have shared facts, processes that live alongside a phase, reactions to a fact,
// steps that tell somebody something, and open doors. This pass writes them out as what the rest of the compiler
// knows: steps, cells and rules. A model with none of them passes through as the same object, so nothing changes for it.
//
//   a fact        a file of the shared data (`facts/<name>.json`), written by one small process, `Share`
//   a condition   one question about a fact, written once, compiled into the table of each state that hears it
//   alongside     children the phase's own handler starts: they live as long as the phase, not one step
//   a telling     an entry of the list fact `notices`; one `Desk` for each role told shows it, and takes a reply
//   a door        a form that stays open, in a small process of its own; what is said there becomes a fact
import { parseDuration } from "../../../../src/definitions/timers.ts";
import { exhaustive, templateToCel } from "./chart.ts";
import {
  bare,
  type Cell,
  type Condition,
  camel,
  type Door,
  ENGINE_EVENTS,
  edgesOf,
  endOf,
  entryStep,
  type Fact,
  insidePhase,
  type Json,
  kebab,
  type Model,
  type Param,
  type Phase,
  type Process,
  phaseOf,
  type Reaction,
  type Shared,
  type Step,
  stepOf,
  type Tell,
} from "./model.ts";
import { splitTop } from "./routes.ts";

/** The children one visit may start (the engine's own limit, which a host may raise). */
const MOST = 16;
/** How many notices may lie open before one person, each in a form of its own: newer news closes none of them until then. */
const FORMS = 3;
/** Kept by the compiler itself: what was told, what was answered, what was read. */
const OWN: Fact[] = [
  {
    name: "notices",
    description: "What was told to somebody, in order.",
    form: "list",
    fields: {
      role: { type: "string", description: "The role told." },
      who: { type: "string", description: "Which person of the role." },
      text: { type: "string", description: "What they are told." },
    },
    writtenBy: [],
    concerns: [],
    src: "(engine)",
  },
  {
    name: "said",
    description: "What somebody answered to what they were told, in order.",
    form: "list",
    fields: {
      role: { type: "string", description: "The role that answered." },
      who: { type: "string", description: "Which person of the role." },
      text: { type: "string", description: "Their words." },
    },
    writtenBy: [],
    concerns: [],
    src: "(engine)",
  },
  {
    name: "read",
    description: "How far each person has read what each of their forms told them.",
    form: "value",
    per: "role, seat and form",
    fields: { upto: { type: "integer", description: "The number of the last notice read." } },
    writtenBy: [],
    concerns: [],
    src: "(engine)",
  },
];
const ENTRY = new Set(["by", "at", "n", "v"]);
/** How long the run stays open at its end for those told to read it. */
const LAST_WORDS = "1d";

export const pascal = (x: string) =>
  x.replace(/(^|[^A-Za-z0-9]+)([a-z0-9])/gi, (_, _s, c) => c.toUpperCase());
const q = (x: string) => JSON.stringify(x);

/** A model that uses anything this pass writes out. */
export const isWoven = (m: Model): boolean =>
  !!(m.facts?.length || m.conditions?.length || m.doors?.length) ||
  m.processes.some(
    (p) =>
      !!p.reacts?.length ||
      (p.phases ?? []).some((x) => x.reacts?.length || x.alongside?.length) ||
      p.ends.some((e) => e.tells?.length) ||
      p.steps.some((s) => s.kind === "share" || s.kind === "tell" || s.reacts?.length),
  );

/** A CEL expression changed outside its quoted texts. */
function outside(x: string, change: (part: string) => string): string {
  return x
    .split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/)
    .map((part, i) => (i % 2 ? part : change(part)))
    .join("");
}

/** A CEL expression without its quoted texts. */
const unquoted = (x: string) => x.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""');

/** What an expression over `answer.*` comes to when only these fields are given: undefined where it hangs on more. */
function plainly(x: string, given: Record<string, unknown>): boolean | undefined {
  const t = x.trim();
  const inner = t.startsWith("(") && t.endsWith(")") ? t.slice(1, -1) : undefined;
  if (inner !== undefined && balanced(inner)) return plainly(inner, given);
  if (splitTop(t, "?").length > 1) return undefined;
  for (const [sep, settles] of [
    ["||", true],
    ["&&", false],
  ] as const) {
    const parts = splitTop(t, sep);
    if (parts.length < 2) continue;
    const all = parts.map((y) => plainly(y, given));
    if (all.includes(settles)) return settles;
    return all.includes(undefined) ? undefined : !settles;
  }
  if (t.startsWith("!")) {
    const y = t.slice(1).trim();
    // only a plain term or a group: `!a == b` is not taken apart
    if (!/^[\w.]+$|^has\([\w.]+\)$/.test(y) && !(y.startsWith("(") && balanced(y.slice(1, -1))))
      return undefined;
    const v = plainly(y, given);
    return v === undefined ? undefined : !v;
  }
  if (t === "true" || t === "false") return t === "true";
  const has = /^has\(answer\.(\w+)\)$/.exec(t);
  if (has) return has[1] in given;
  const is = /^answer\.(\w+)(?:\s*(==|!=)\s*(true|false))?$/.exec(t);
  if (is && typeof given[is[1]] === "boolean")
    return is[2] ? (given[is[1]] === (is[3] === "true")) === (is[2] === "==") : !!given[is[1]];
  return undefined;
}
/** Whether every bracket closes inside, so that a pair around it belongs together. */
function balanced(x: string): boolean {
  let depth = 0;
  for (const c of unquoted(x)) {
    if (c === "(") depth++;
    if (c === ")" && --depth < 0) return false;
  }
  return depth === 0;
}

/** `has(x.f)` takes no computed x: where a fact or an entry is one, the field is looked up as a key. */
const asKeys = (x: string) =>
  x.replace(
    /(?<![\w.])has\(\s*((?:facts\.\w+(?:\[[^\]]+\])?|it))\.(\w+)\s*\)/g,
    (_, of, f) => `("${f}" in ${of})`,
  );

const fileOf = (name: string) => q(`facts/${name}.json`);
/** The fact as it is now: its entry, its entries by key, or its list; empty while nothing was written. */
const factCel = (f: Fact) =>
  `(${fileOf(f.name)} in shared ? parse(shared[${fileOf(f.name)}]) : ${f.form === "list" ? "[]" : "{}"})`;

/** One reaction as a rule of a state's table. */
export type Heard = {
  event: string;
  description: string;
  when: string;
  set?: Record<string, string>;
  /** Values for parameters: a sleeping child learns what it is about. */
  binds?: Record<string, string>;
  reason?: string;
  /** The condition it asks. */
  on?: string;
  life?: boolean;
};

type Entry = {
  fact: Fact;
  of?: string;
  value: Record<string, string>;
  when?: string;
  forEach?: string;
  seats?: number;
};

const emptyFor = (schema: Json): Json =>
  schema.enum
    ? schema.enum[0]
    : ({ string: "", array: [], integer: 0, number: 0, boolean: false, object: {} } as Json)[
        schema.type ?? "string"
      ];

/** Every text of a value, with the way to it. */
function texts(v: Json, at: string[] = []): { at: string[]; text: string }[] {
  if (typeof v === "string") return [{ at, text: v }];
  if (!v || typeof v !== "object") return [];
  return Object.entries(v).flatMap(([k, x]) => texts(x, [...at, k]));
}

/** The process that writes facts: the first writer wins where the fact says so, and a list numbers its entries. */
const SHARE_TS = `// Writes facts of the run's shared data. A fact whose first writer wins is written once: whoever comes later is told so
// (\`lost\`), and nothing of theirs is written. A list numbers its entries. A write that meets another tries again.
import type { StateContext } from "@statewalker/fsm.process";

type Entry = { by: string; at: number; n: number; v?: number; upto?: number; role?: string; who?: string; seat?: number; slot?: number };

/**
 * Which form of a person shows a notice. News within ten seconds goes to one form. Else it is a form with nothing
 * unread, so that what they have not read stays open and a late answer to it arrives; with none left, the one that
 * waited longest, which shows both.
 */
function slotOf(told: Entry[], read: Record<string, Entry>, now: number): number {
  const unread = (e: Entry) => e.n > (read[\`\${e.role}/\${e.seat}/\${e.slot}\`]?.upto ?? 0);
  const last = told.at(-1);
  if (last && unread(last) && now - last.at < 10_000) return last.slot!;
  const latest = (slot: number) => told.findLast((e) => e.slot === slot);
  const slots = Array.from({ length: ${FORMS} }, (_, i) => i + 1);
  return (
    slots.find((s) => !latest(s) || !unread(latest(s)!)) ??
    slots.reduce((a, b) => (latest(b)!.n < latest(a)!.n ? b : a))
  );
}

type Write = {
  fact: string;
  form: "value" | "list";
  of?: string;
  first?: boolean;
  seats?: number;
  when?: boolean;
  value: Record<string, unknown>;
};

export async function Write(ctx: StateContext) {
  const { writes, by } = ctx.variables as { writes: Write[]; by: string };
  for (const [i, w] of writes.entries()) {
    if (w.when === false) continue;
    const mine = \`\${by}.\${i}\`;
    for (;;) {
      const path = \`facts/\${w.fact}.json\`;
      const file = await ctx.shared.read(path);
      let next: unknown;
      if (w.form === "list") {
        const all = JSON.parse(file?.content ?? "[]") as Entry[];
        if (all.some((e) => e.by === mine)) break;
        const entry: Record<string, unknown> = { ...w.value, by: mine, at: ctx.now(), n: all.length + 1 };
        if (w.seats) {
          const who = [...new Set(all.filter((e) => e.role === entry.role).map((e) => e.who))];
          const at = who.indexOf(entry.who as string);
          entry.seat = Math.min(w.seats, (at < 0 ? who.length : at) + 1);
          const read = await ctx.shared.read("facts/read.json");
          entry.slot = slotOf(
            all.filter((e) => e.role === entry.role && e.seat === entry.seat),
            JSON.parse(read?.content ?? "{}"),
            ctx.now(),
          );
        }
        next = [...all, entry];
      } else {
        const all = JSON.parse(file?.content ?? "{}");
        const old: Entry | undefined = w.of === undefined ? all : all[w.of];
        if (old?.by === mine) break;
        if (w.first && old?.by) {
          ctx.variables.lost = true;
          return;
        }
        const entry = { ...w.value, by: mine, at: ctx.now(), v: (old?.v ?? 0) + 1 };
        next = w.of === undefined ? entry : { ...all, [w.of]: entry };
      }
      try {
        await ctx.shared.write(path, \`\${JSON.stringify(next, null, 1)}\\n\`, { version: file?.version });
        break;
      } catch (e) {
        if ((e as { code?: string }).code !== "stale") throw e;
      }
    }
  }
}
`;

const share = (facts: Fact[]): Process => ({
  name: "Share",
  description: "Write facts for all storylines of the run to see.",
  outcome: "The facts are written, or somebody was first and nothing is.",
  parameters: [
    { name: "writes", schema: { type: "array" }, description: "What to write.", example: [] },
    { name: "by", schema: { type: "string" }, description: "Who writes it.", example: "" },
  ],
  steps: [
    {
      id: "Write",
      kind: "decision",
      description: "Write each fact, unless its first writer was somebody else.",
      outcome: "The facts are written, or `lost` says that somebody was first.",
      src: "(engine)",
      own: true,
      branches: [
        { event: "taken", description: "Somebody was first.", when: "true" },
        { event: "written", description: "The facts are written.", when: "true" },
      ],
      next: { taken: "taken", written: "written" },
    },
  ],
  ends: [
    { event: "written", description: "The facts are written.", src: "(engine)" },
    {
      event: "taken",
      description: "Somebody was first: nothing of this was written.",
      src: "(engine)",
      success: false,
    },
  ],
  generated: true,
  fixed: {
    manifest: {
      name: "Share",
      version: 1,
      description: "Write facts for all storylines of the run to see.",
      parameters: {
        type: "object",
        properties: {
          writes: { type: "array", description: "What to write." },
          by: { type: "string", description: "Who writes it: process, item, state and visit." },
        },
        required: ["writes", "by"],
      },
      exports: {
        shared: facts.map((f) => ({
          path: `facts/${f.name}.json`,
          description: f.description,
          merge: true,
        })),
      },
    },
    chart: {
      key: "Share",
      description: "Write facts for all storylines of the run to see.",
      outcome: "The facts are written, or somebody was first and nothing is.",
      transitions: [
        ["", "*", "Write"],
        ["Write", "taken", ""],
        ["Write", "written", ""],
      ],
      states: [
        {
          key: "Write",
          description: "Write each fact, unless its first writer was somebody else.",
          outcome: "The facts are written, or `lost` says that somebody was first.",
          inputs: {
            variables: [
              { name: "writes", description: "What to write." },
              { name: "by", description: "Who writes it." },
            ],
          },
          outputs: {
            variables: [
              {
                name: "lost",
                description: "Somebody was first.",
                schema: { type: "boolean" },
                required: false,
              },
            ],
          },
          events: [
            { event: "taken", description: "Somebody was first.", when: "has(vars.lost)" },
            { event: "written", description: "The facts are written.", when: "true" },
          ],
        },
      ],
      ends: [
        { event: "written", description: "The facts are written.", success: true },
        { event: "taken", description: "Somebody was first.", success: false },
      ],
    },
    files: { "handlers/main/share.ts": SHARE_TS },
  },
});

/** A state name no step or phase of the process has yet. */
const freshId = (p: Process, base: string) => {
  let id = base;
  for (let i = 2; stepOf(p, id) || phaseOf(p, id); i++) id = `${base}${i}`;
  return id;
};

/** Whether every answer a form takes is one of its events: a boolean field answered both ways, or what a chart sees. */
function takesAll(s: Step): boolean {
  if (exhaustive(s)) return true;
  const yes = (s.answers ?? []).filter((x) => !x.declined && !x.require?.length);
  return (s.form?.fields ?? []).some(
    (f) =>
      f.type === "boolean" &&
      f.required !== false &&
      [true, false].every((v) =>
        yes.some(
          (x) =>
            x.when &&
            typeof x.when === "object" &&
            Object.keys(x.when).join() === f.name &&
            Object.values(x.when).flat().includes(v),
        ),
      ),
  );
}
const isLimited = (s: Step) =>
  s.kind === "form" &&
  !s.own &&
  parseDuration(s.deadline?.after) !== undefined &&
  (!takesAll(s) || Object.values(s.next).includes(s.id));

/**
 * Each limit of a form counted from the first asking of its question. An answer that is not taken, or that leads
 * straight back to its form, enters the state anew, and a timer of the state would start anew with it: the moment is
 * worked out once, in a step before the form. Who comes from another step comes to a new round, whatever that step
 * is, and passes the step before the form again: the limit starts anew.
 */
function limitOnce(p: Process) {
  for (const s of p.steps.filter(isLimited)) {
    const { after, ...rest } = s.deadline!;
    const id = freshId(p, `Before${s.id}`);
    const until = `${camel(s.id)}Until`;
    const event = camel(id);
    // why the form is opened, said by the step before it, is handed on
    const others = p.steps.filter((x) => x !== s);
    const reason = others.some((x) =>
      [
        ...(x.answers ?? []),
        ...(x.branches ?? []),
        ...(x.outcomes ?? []),
        ...((x as { heard?: Heard[] }).heard ?? []),
      ].some((y) => y.reason && x.next[y.event] && entryStep(p, x.next[y.event]) === s.id),
    );
    p.cells ??= [];
    p.cells.push({
      name: until,
      kind: "var",
      own: true,
      schema: { type: "integer" },
      description: `When the time to answer ${s.id} is over.`,
    });
    for (const x of others)
      for (const [ev, to] of Object.entries(x.next)) if (to === s.id) x.next[ev] = id;
    for (const x of p.stops ?? []) if (x.next === s.id) x.next = id;
    const start = p.start ?? p.steps[0].id;
    p.start = start === s.id ? id : start;
    const up = (p.phases ?? []).find((x) => x.steps.includes(s.id));
    if (up) up.steps.splice(up.steps.indexOf(s.id), 0, id);
    p.steps.push({
      id,
      kind: "decision",
      own: true,
      description: `Work out until when ${s.id} may be answered: ${after} from now, however often it is asked.`,
      outcome: `${until}: the time to answer ${s.id} is known.`,
      src: "(engine)",
      branches: [
        {
          event,
          description: `The time to answer runs: ${after}.`,
          when: "true",
          set: { [until]: `int(state.enteredAt) + ${parseDuration(after)}` },
          ...(reason ? { reason: "state.reason" } : {}),
        },
      ],
      next: { [event]: s.id },
      limits: { step: s.id, after },
    } as Step);
    s.deadline = { ...rest, at: until };
  }
}

/** The model without the steps `limitOnce` put before its forms: what is asked of the writer is asked of these. */
export function withoutLimits(m0: Model): Model {
  type Limiting = Step & { limits?: { step: string; after: string } };
  if (!m0.processes.some((p) => p.steps.some((s) => (s as Limiting).limits))) return m0;
  const m: Model = structuredClone(m0);
  for (const p of m.processes)
    for (const b of p.steps.filter((s) => (s as Limiting).limits)) {
      const { step, after } = (b as Limiting).limits!;
      const s = stepOf(p, step)!;
      const { at, ...rest } = s.deadline!;
      s.deadline = { ...rest, after };
      p.cells = (p.cells ?? []).filter((c) => c.name !== at);
      p.steps = p.steps.filter((x) => x !== b);
      for (const x of [...p.steps, ...(p.stops ?? [])] as { next: Json }[]) {
        if (x.next === b.id) x.next = step;
        else if (x.next && typeof x.next === "object")
          for (const [ev, to] of Object.entries(x.next)) if (to === b.id) x.next[ev] = step;
      }
      if (p.start === b.id) p.start = step;
      for (const f of p.phases ?? []) f.steps = f.steps.filter((x) => x !== b.id);
    }
  return m;
}

/** The model with everything of its storylines written out, and what is wrong with them. */
export function weave(m0: Model): { model: Model; problems: string[] } {
  if (!isWoven(m0)) {
    if (!m0.processes.some((p) => p.steps.some(isLimited))) return { model: m0, problems: [] };
    const plain: Model = structuredClone(m0);
    for (const p of plain.processes) limitOnce(p);
    return { model: plain, problems: [] };
  }
  const m: Model = structuredClone(m0);
  const problems: string[] = [];
  const say = (x: string) => problems.push(x);
  const root = m.processes[0];
  const facts = new Map([...(m.facts ?? []), ...OWN].map((f) => [f.name, f]));
  const conditions = new Map((m.conditions ?? []).map((c) => [c.id, c]));
  const roleOf = (id: string) => m.roles.find((r) => r.id === id);
  const lead =
    m.roles.find((r) => r.starts && r.kind === "person") ??
    m.roles.find((r) => r.kind === "person");
  const names = new Set(m.processes.map((p) => p.name));
  for (const f of m.facts ?? []) {
    if (OWN.some((x) => x.name === f.name)) say(`facts.${f.name}: the name is the compiler's own`);
    if (f.firstWins && f.form === "list")
      say(`facts.${f.name}: a list takes every entry: \`firstWins\` is for a value`);
    for (const p of [...f.writtenBy, ...f.concerns])
      if (!names.has(p) && !(m.doors ?? []).some((d) => d.id === p))
        say(`facts.${f.name}: names ${p}, which is no process or door`);
  }
  for (const n of ["Share", ...(m.doors ?? []).map((d) => `Door${d.id}`)])
    if (names.has(n)) say(`${n}: the name is the compiler's own`);

  /** `facts.<name>` in an expression → the fact as it is now. */
  const seen = new Set<string>();
  const lower = (x: string, at: string): string =>
    outside(asKeys(x), (part) =>
      part.replace(/(?<![\w.])facts\.(\w+)/g, (_, name) => {
        const f = facts.get(name);
        if (!f) {
          if (!seen.has(`${at}:${name}`)) say(`${at}: names facts.${name}, which is no fact`);
          seen.add(`${at}:${name}`);
          return `facts.${name}`;
        }
        return factCel(f);
      }),
    );
  const lowerText = (x: string, at: string) =>
    x.replace(
      /\$\{((?:[^{}"']|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')*)\}/g,
      (_, e) => `\${${lower(e, at)}}`,
    );
  const checkIt = (f: Fact, x: string, at: string) =>
    outside(x, (part) => {
      for (const [, k] of part.matchAll(/(?<![\w.])it\.(\w+)/g))
        if (!(k in f.fields) && !ENTRY.has(k))
          say(
            `${at}: reads it.${k}, which the fact ${f.name} does not have (${Object.keys(f.fields).join(", ")})`,
          );
      return part;
    });

  // who writes: the process, which one of its children, the state and the visit
  const selfOf = (p: Process) => (p === root ? '""' : "params.self");
  const meOf = (p: Process) => (p === root ? `"${p.name}@/"` : `"${p.name}@" + params.self + "/"`);
  const needsSelf = new Set<Process>();
  const cell = (p: Process, c: Cell) => {
    p.cells ??= [];
    if (!p.cells.some((x) => x.name === c.name)) p.cells.push(c);
  };

  /** One question of a condition, as a rule of one state. `life`: heard all through a phase or process, once a change. */
  const heard = (p: Process, r: Reaction, at: string, life: boolean): Heard | undefined => {
    const c = conditions.get(r.on);
    if (!c) {
      say(`${at}: reacts to ${r.on}, which is no condition`);
      return;
    }
    const cursor = `heard${pascal(c.id)}`;
    const base = {
      event: r.event,
      description: r.description,
      on: c.id,
      ...(life ? { life } : {}),
    };
    const own = Object.fromEntries(
      Object.entries(r.set ?? {}).map(([k, v]) => [k, lower(v, at)] as const),
    );
    const finish = (h: Heard, it?: (x: string) => string): Heard => {
      const to = it ?? ((x: string) => x);
      for (const [k, v] of Object.entries(own)) h.set = { ...(h.set ?? {}), [k]: to(v) };
      if (r.reason) h.reason = to(lower(r.reason, at));
      return h;
    };
    const keep = (schema: Json) =>
      cell(p, {
        name: cursor,
        kind: "var",
        own: true,
        schema,
        description: `How far this process has heard: ${c.says}`,
      });
    const question = lower(c.when ?? "true", `conditions.${c.id}`);
    if (!c.fact) {
      if (!life) return finish({ ...base, when: question });
      keep({ type: "boolean" });
      return finish({
        ...base,
        when: `!has(vars.${cursor}) && (${question})`,
        set: { [cursor]: "true" },
      });
    }
    const f = facts.get(c.fact);
    if (!f) {
      say(`conditions.${c.id}: asks about ${c.fact}, which is no fact`);
      return;
    }
    for (const x of [c.when, r.reason, ...Object.values(r.set ?? {})]) if (x) checkIt(f, x, at);
    const and = question === "true" ? "" : ` && (${question})`;
    if (life) needsSelf.add(p);
    const others = life ? ` && !it.by.startsWith(${meOf(p)})` : "";
    const now = factCel(f);
    if (f.form === "list") {
      keep({ type: "integer" });
      const test = `it.n > (has(vars.${cursor}) ? int(vars.${cursor}) : 0)${others}${and}`;
      const it = (x: string) =>
        outside(x, (part) => part.replace(/(?<![\w.])it\b/g, `${now}.filter(it, ${test})[0]`));
      return finish(
        { ...base, when: `${now}.exists(it, ${test})`, set: { [cursor]: it("it.n") } },
        it,
      );
    }
    const of = r.of ?? c.of;
    if (f.per && !of)
      say(`${at}: ${c.id} asks about ${f.name}, kept for each ${f.per}: say which (\`of\`)`);
    const entry =
      f.per && of
        ? `(string(${lower(of, at)}) in ${now} ? ${now}[string(${lower(of, at)})] : {})`
        : now;
    const it = (x: string) => outside(x, (part) => part.replace(/(?<![\w.])it\b/g, entry));
    const news = life ? ` && it.by != (has(vars.${cursor}) ? vars.${cursor} : "")` : "";
    if (life) keep({ type: "string" });
    return finish(
      {
        ...base,
        when: `[${entry}].exists(it, has(it.by)${news}${others}${and})`,
        ...(life ? { set: { [cursor]: `${entry}.by` } } : {}),
      },
      it,
    );
  };

  // ---- what is written and told ----
  const told = new Set<string>();
  const seatsOf = (role: string) => (roleOf(role)?.many ? Number(roleOf(role)!.many) : 1);
  const notice = (t: Tell, at: string, it: (x: string) => string = (x) => x): Entry | undefined => {
    const r = roleOf(t.role);
    if (r?.kind !== "person") {
      say(`${at}: tells ${t.role}, who is no person in roles`);
      return;
    }
    if (r.many && !t.who) say(`${at}: ${t.role} is several people: say which one (\`who\`)`);
    told.add(t.role);
    const text = t.text.replace(
      /\$\{((?:[^{}"']|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')*)\}/g,
      (_, e) => `\${${it(lower(e, at))}}`,
    );
    return {
      fact: facts.get("notices")!,
      seats: seatsOf(t.role),
      value: {
        role: q(t.role),
        who: t.who ? `string(${it(lower(t.who, at))})` : '""',
        text: templateToCel(text),
      },
      ...(t.when ? { when: it(lower(t.when, at)) } : {}),
      ...(t.forEach ? { forEach: it(lower(t.forEach, at)) } : {}),
    };
  };
  const writers = new Map<string, Set<string>>();
  /** What a step or a door writes, each fact with those it tells by itself. */
  const entries = (
    shares: Shared[],
    by: string,
    at: string,
    change = (x: string) => x,
  ): Entry[] => {
    const out: Entry[] = [];
    if (shares.filter((x) => facts.get(x.fact)?.firstWins).length > 1)
      say(`${at}: writes two facts whose first writer wins: one step, one decision`);
    const first = (x: Shared) => Number(!!facts.get(x.fact)?.firstWins);
    for (const x of [...shares].sort((a, b) => first(b) - first(a))) {
      const f = facts.get(x.fact);
      if (!f || OWN.includes(f)) {
        say(`${at}: writes ${x.fact}, which is no fact of the model`);
        continue;
      }
      writers.set(f.name, (writers.get(f.name) ?? new Set()).add(by));
      if (f.per && !x.of)
        say(`${at}: writes ${f.name}, kept for each ${f.per}: say which (\`of\`)`);
      for (const k of Object.keys(f.fields))
        if (!(k in x.value) && f.fields[k].required !== false)
          say(
            `${at}: writes ${f.name} without ${k}: give it, or say \`"required": false\` in the fact`,
          );
      for (const k of Object.keys(x.value))
        if (!(k in f.fields)) say(`${at}: writes ${f.name}.${k}, which the fact does not have`);
      const value = Object.fromEntries(
        Object.entries(x.value).map(([k, v]) => [k, change(lower(v, at))]),
      );
      const when = x.when ? change(lower(x.when, at)) : undefined;
      const of = x.of ? change(lower(x.of, at)) : undefined;
      const each = x.forEach ? change(lower(x.forEach, at)) : undefined;
      out.push({ fact: f, value, of, when, forEach: each });
      for (const t of f.tells ?? []) {
        for (const y of [t.who, t.when, t.text, t.forEach]) if (y) checkIt(f, y, `facts.${f.name}`);
        const it = (y: string) =>
          outside(y, (part) =>
            part
              .replace(/(?<![\w.])it\.of\b/g, `(${of ?? '""'})`)
              .replace(/(?<![\w.])it\.(\w+)/g, (_, k) => `(${value[k] ?? '""'})`),
          );
        const n = notice(t, `facts.${f.name}`, it);
        if (!n) continue;
        if (each && n.forEach)
          say(`facts.${f.name}: written for each of a list, it cannot tell each of another`);
        out.push({
          ...n,
          ...(when ? { when: n.when ? `(${when}) && (${n.when})` : when } : {}),
          ...(each ? { forEach: each } : {}),
        });
      }
    }
    return out;
  };
  const entryCel = (e: Entry) =>
    `{${[
      `"fact": ${q(e.fact.name)}`,
      `"form": ${q(e.fact.form)}`,
      ...(e.fact.per && e.of ? [`"of": string(${e.of})`] : []),
      ...(e.fact.firstWins ? ['"first": true'] : []),
      ...(e.seats ? [`"seats": ${e.seats}`] : []),
      ...(e.when ? [`"when": ${e.when}`] : []),
      `"value": {${Object.entries(e.value)
        .map(([k, v]) => `${q(k)}: ${v}`)
        .join(", ")}}`,
    ].join(", ")}}`;
  const listCel = (es: Entry[]) => {
    const parts: string[] = [];
    let flat: string[] = [];
    for (const e of es) {
      if (!e.forEach) {
        flat.push(entryCel(e));
        continue;
      }
      if (flat.length) parts.push(`[${flat.join(", ")}]`);
      flat = [];
      parts.push(`(${e.forEach}).map(item, ${entryCel(e)})`);
    }
    if (flat.length) parts.push(`[${flat.join(", ")}]`);
    return parts.join(" + ") || "[]";
  };
  /** The step as a child that writes: its event once written, and another where somebody was first. */
  const writes = (p: Process, s: Step, es: Entry[], event: string, lost?: Step["lost"]) => {
    const mayLose = !!p.generated;
    needsSelf.add(p);
    const races = es.some((e) => e.fact.firstWins);
    if (races && !lost && !mayLose)
      say(
        `${p.name}/${s.id}: writes a fact whose first writer wins: say what happens when somebody was first (\`lost\`)`,
      );
    if (lost && !races)
      say(`${p.name}/${s.id}: \`lost\` never happens: no fact it writes has \`firstWins\``);
    s.kind = "spawn";
    s.own = true;
    s.spawn = {
      process: "Share",
      forEach: "[1]",
      itemKey: '"1"',
      parameters: {
        writes: listCel(es),
        by: `"${p.name}@" + ${selfOf(p)} + "/${s.id}#" + string(state.visit)`,
      },
      join: {
        event,
        description: s.eventDescription ?? "It is written: every storyline can see it.",
        ends: races && !mayLose ? ["written"] : ["written", "taken"],
      },
      ...(races && lost ? { missing: lost } : {}),
    };
    delete s.share;
    delete s.tell;
    delete s.lost;
    delete s.event;
    delete s.eventDescription;
  };

  // ---- ends that tell somebody ----
  for (const p of m.processes)
    for (const e of p.ends) {
      if (!e.tells?.length) continue;
      const tell = freshId(p, `Tell${pascal(e.event)}`);
      const wait = freshId(p, `Read${pascal(e.event)}`);
      for (const s of p.steps)
        for (const [ev, to] of Object.entries(s.next)) if (to === e.event) s.next[ev] = tell;
      for (const h of [...(p.reacts ?? []), ...(p.phases ?? []).flatMap((x) => x.reacts ?? [])])
        if (h.to === e.event) h.to = tell;
      for (const s of p.steps) for (const h of s.reacts ?? []) if (h.to === e.event) h.to = tell;
      for (const l of p.stops ?? []) if (l.next === e.event) l.next = tell;
      const toldEvent = camel(`told${pascal(e.event)}`);
      p.steps.push({
        id: tell,
        kind: "tell",
        description: `Tell everybody concerned how it ended: ${e.event}.`,
        outcome: `Everybody concerned is told: ${e.description}`,
        src: e.src,
        tell: e.tells,
        event: toldEvent,
        next: { [toldEvent]: p === root ? wait : e.event },
      } as Step);
      if (p !== root) continue;
      p.steps.push({
        id: wait,
        kind: "wait",
        own: true,
        description: `Leave those told time to read it, ${LAST_WORDS} at most.`,
        outcome: "Everybody told has read it, or had the time to.",
        src: "(engine) the run ends when its last words are read",
        wait: { after: LAST_WORDS, event: e.event, description: "The time to read it is over." },
        heard: [
          {
            event: e.event,
            description: "Everybody has read what they were told.",
            when: `${factCel(facts.get("notices")!)}.all(x, (x.role + "/" + string(x.seat) + "/" + string(x.slot)) in ${factCel(facts.get("read")!)} && ${factCel(facts.get("read")!)}[x.role + "/" + string(x.seat) + "/" + string(x.slot)].upto >= x.n)`,
          },
        ],
        next: { [e.event]: e.event },
      } as Step);
    }

  // ---- doors ----
  const doors: Process[] = (m.doors ?? []).map((d) => doorProcess(d));
  function doorProcess(d: Door): Process {
    const at = `doors.${d.id}`;
    const r = roleOf(d.role);
    if (r?.kind !== "person") say(`${at}: ${d.role} is no person in roles`);
    const many = !!r?.many;
    const fields = [
      ...(many
        ? [
            {
              name: "who",
              type: "string",
              description: `Which ${d.role} you are.`,
              example: d.who ?? "",
            },
          ]
        : []),
      ...d.fields.filter((f) => !(many && f.name === "who")),
    ];
    if (many && !d.who)
      say(`${at}: ${d.role} is several people: give one's name as \`who\`, for the tests`);
    const p: Process = {
      name: `Door${d.id}`,
      description: `Let ${d.role} speak at any time: ${d.about}`,
      outcome: "Whatever was said here is a fact all storylines can see.",
      parameters: [],
      generated: true,
      cells: fields.map((f) => ({
        name: f.name,
        kind: "var",
        schema: { type: f.type, ...(f.enum ? { enum: f.enum } : {}) },
        description: f.description,
        own: true,
      })),
      steps: [],
      ends: [{ event: "closed", description: "The door is closed.", src: d.src }],
      src: d.src,
    };
    if (d.from)
      p.steps.push({
        id: "Shut",
        kind: "wait",
        own: true,
        description: `Keep the door shut until it may open: ${conditions.get(d.from)?.says ?? d.from}`,
        outcome: "The door may open.",
        src: d.src,
        reacts: [{ on: d.from, event: "opened", description: "The door may open.", to: "Open" }],
        next: {},
      } as unknown as Step);
    const shares = d.shares.map((x) => structuredClone(x));
    const message = lowerText(d.message, at);
    p.steps.push(
      {
        id: "Open",
        kind: "form",
        own: true,
        open: true,
        role: d.role,
        description: `Take what ${d.role} wants to say.`,
        outcome: "What was said is known.",
        src: d.src,
        form: { kind: "questions", message, fields },
        answers: [
          {
            event: "spoke",
            description: d.about,
            set: Object.fromEntries(fields.map((f) => [f.name, `answer.${f.name}`])),
          },
        ],
        ...(d.until
          ? {
              reacts: [
                { on: d.until, event: "closed", description: "The door closes.", to: "closed" },
              ],
            }
          : {}),
        next: { spoke: "Pass" },
      } as unknown as Step,
      {
        id: "Pass",
        kind: "spawn",
        description: "Pass on what was said.",
        outcome: "What was said is a fact.",
        src: d.src,
        next: { passed: "Open" },
      } as Step,
    );
    const toVars = (x: string) =>
      outside(x, (y) => y.replace(/(?<![\w.])answer\.(\w+)/g, "vars.$1"));
    const es = entries(shares, d.id, at, toVars);
    for (const t of d.tells ?? []) {
      const n = notice(t, at, toVars);
      if (n) es.push(n);
    }
    writes(p, stepOf(p, "Pass")!, es, "passed", undefined);
    return p;
  }

  // ---- the steps that write and tell ----
  for (const p of m.processes)
    for (const s of p.steps) {
      const at = `${p.name}/${s.id}`;
      if (s.kind !== "share" && s.kind !== "tell") continue;
      const es = s.kind === "share" ? entries(s.share ?? [], p.name, at) : [];
      for (const t of s.tell ?? []) {
        const n = notice(t, at);
        if (n) es.push(n);
      }
      if (!es.length) say(`${at}: ${s.kind === "share" ? "writes no fact" : "tells nobody"}`);
      writes(p, s, es, s.event ?? (s.kind === "share" ? "shared" : "told"), s.lost);
    }

  // ---- facts in every other expression ----
  const CEL_FREE = new Set([
    "description",
    "outcome",
    "src",
    "goal",
    "message",
    "content",
    "text",
    "brief",
    "says",
  ]);
  for (const p of m.processes)
    for (const s of p.steps) {
      const at = `${p.name}/${s.id}`;
      if (s.kind === "spawn" && s.own) continue;
      for (const key of [
        "form",
        "answers",
        "outcomes",
        "branches",
        "spawn",
        "files",
        "set",
        "deadline",
        "failures",
      ] as const) {
        const x = (s as Json)[key];
        for (const { at: way, text } of texts(x)) {
          if (!text.includes("facts.")) continue;
          const last = way.at(-1)!;
          const out =
            last === "message" || last === "content" || last === "path"
              ? lowerText(text, at)
              : CEL_FREE.has(last)
                ? text
                : lower(text, at);
          let o = s as Json;
          for (const k of [key, ...way.slice(0, -1)]) o = o[k];
          o[way.length ? last : key] = out;
        }
      }
    }
  for (const p of [...m.processes, ...doors])
    for (const l of p.loops ?? [])
      for (const [k, v] of Object.entries(l.exhausted.set ?? {}))
        l.exhausted.set![k] = lower(v, `${p.name}.loops`);

  // ---- a particular person of a role ----
  for (const p of m.processes)
    for (const s of p.steps) {
      if (s.kind !== "form" || !s.form) continue;
      if (roleOf(s.role ?? "")?.many && !s.who)
        say(`${p.name}/${s.id}: ${s.role} is several people: say which one is asked (\`who\`)`);
      if (s.who) s.form.message = `For \${${lower(s.who, `${p.name}/${s.id}`)}}: ${s.form.message}`;
    }

  // ---- children that live alongside a phase ----
  const beside = new Set<string>();
  for (const p of m.processes)
    for (const ph of p.phases ?? []) {
      if (!ph.alongside?.length) continue;
      const at = `${p.name}/${ph.id}`;
      const parts: string[] = [];
      let most = 0;
      for (const [i, a] of ph.alongside.entries()) {
        const child = m.processes.find((x) => x.name === a.process);
        if (!child || child === root || child === p) {
          say(`${at}: ${a.process} cannot live alongside it: no other process of that name`);
          continue;
        }
        beside.add(a.process);
        const key = `${kebab(ph.id)}-${kebab(a.process)}${ph.alongside.filter((x) => x.process === a.process).length > 1 ? `-${i + 1}` : ""}`;
        const known = new Set((child.parameters ?? []).map((x) => x.name));
        for (const k of Object.keys(a.parameters ?? {}))
          if (!known.has(k)) say(`${at}: binds ${k}, which ${a.process} has no parameter for`);
        for (const x of child.parameters ?? [])
          if (x.default === undefined && !(x.name in (a.parameters ?? {})) && x.name !== "self")
            say(`${at}: ${a.process}'s parameter ${x.name} is not bound`);
        const params = Object.fromEntries(
          Object.entries(a.parameters ?? {}).map(([k, v]) => [k, lower(v, at)]),
        );
        const one = (k: string, ps: Record<string, string>) =>
          `{"process": ${q(a.process)}, "key": ${k}, "parameters": {${Object.entries(ps)
            .map(([x, v]) => `${q(x)}: ${v}`)
            .join(", ")}}}`;
        if (a.each) {
          const f = facts.get(a.each);
          if (f?.form !== "list") {
            say(`${at}: \`each\` names ${a.each}, which is no list fact`);
            continue;
          }
          const n = a.atMost ?? 8;
          most += n;
          // the entry is read in the child, where `params` and `vars` are the child's own: what is
          // the parent's is handed over at the start
          const all = Object.entries(a.parameters ?? {});
          const parents = (v: string) => /(?<![\w.])(params|vars)\./.test(unquoted(v));
          const own = (v: string) => /(?<![\w.])item\b/.test(unquoted(v));
          const given = all.filter(([, v]) => parents(v) && !own(v)).map(([k]) => k);
          for (const [k, v] of [...all.filter(([k]) => !given.includes(k)), ["when", a.when ?? ""]])
            if (parents(v))
              say(
                `${at}: ${a.process}'s ${k} reads the entry of ${a.each} together with a parameter or a variable of ${p.name}: bind that one to a parameter of its own and compare in ${a.process}`,
              );
          parts.push(
            `[${Array.from({ length: n }, (_, k) => k + 1).join(", ")}].map(item, ${one(`${q(`${key}-`)} + string(item)`, { nth: "item", ...Object.fromEntries(given.map((k) => [k, params[k]])) })})`,
          );
          sleeps(child, f, a.when, Object.fromEntries(all.filter(([k]) => !given.includes(k))), at);
        } else if (a.forEach) {
          most += a.atMost ?? 1;
          if (!a.itemKey) say(`${at}: alongside ${a.process}: forEach needs itemKey`);
          parts.push(
            `(${lower(a.forEach, at)}).map(item, ${one(`${q(`${key}-`)} + slug(string(${lower(a.itemKey ?? "item", at)}))`, params)})`,
          );
        } else {
          most += 1;
          parts.push(`[${one(q(key), params)}]`);
        }
      }
      if (most > MOST)
        say(
          `${at}: may start ${most} children at once, and ${MOST} is the most: give a smaller \`atMost\``,
        );
      const list = `start${ph.id}`;
      cell(p, {
        name: list,
        kind: "var",
        own: true,
        schema: { type: "array" },
        description: `The storylines that live alongside ${ph.id}.`,
      });
      const id = freshId(p, `Begin${ph.id}`);
      const event = camel(id);
      for (const s of p.steps)
        for (const [ev, to] of Object.entries(s.next))
          if (to === ph.id || to === entryStep(p, ph.id))
            if (!insidePhase(p, s.id, ph.id)) s.next[ev] = id;
      for (const h of [
        ...(p.reacts ?? []),
        ...(p.phases ?? []).flatMap((x) => (x === ph ? [] : (x.reacts ?? []))),
      ])
        if (h.to === ph.id) h.to = id;
      const up = (p.phases ?? []).find((x) => x.steps.includes(ph.id));
      if (up) up.steps.splice(up.steps.indexOf(ph.id), 0, id);
      const start = p.start ?? p.steps[0].id;
      if (start === ph.id || insidePhase(p, start, ph.id)) p.start = id;
      else p.start = start;
      p.steps.push({
        id,
        kind: "decision",
        own: true,
        description: `Say who lives alongside ${ph.id}.`,
        outcome: `${list}: the storylines to start are known.`,
        src: "(engine)",
        branches: [
          {
            event,
            description: "The storylines to start are known.",
            when: "true",
            set: { [list]: parts.join(" + ") || "[]" },
          },
        ],
        next: { [event]: ph.id },
      } as Step);
      const first = stepOf(p, entryStep(p, ph.id)!)!;
      first.reads = [...(first.reads ?? []), `${list}?`];
      ph.starts = list;
      ph.kept = true;
      p.handlers = [
        ...(p.handlers ?? []),
        {
          state: ph.id,
          spawns: [...new Set(ph.alongside.map((a) => a.process))],
          code: `/** Starts the storylines that live alongside ${ph.id}: each until the phase is left. */
export function ${ph.id}(ctx: StateContext) {
  for (const c of (ctx.variables.${list} ?? []) as Child[])
    ctx.spawn(\`\${c.key}-v\${ctx.visit}\`, { process: c.process, parameters: { ...c.parameters, self: c.key/*pass*/ } });
}
`,
        },
      ];
    }
  /** The child waits, asleep, for the entry of the list that is its own. */
  function sleeps(
    child: Process,
    f: Fact,
    when: string | undefined,
    params: Record<string, string>,
    at: string,
  ) {
    const id = "Asleep";
    if (stepOf(child, id)) {
      say(`${at}: ${child.name} already waits for the entries of a list: one list wakes a process`);
      return;
    }
    if (when) checkIt(f, when.replace(/(?<![\w.])item\b/g, "it"), at);
    const now = when ? `${factCel(f)}.filter(item, ${lower(when, at)})` : factCel(f);
    child.parameters ??= [];
    for (const x of child.parameters)
      if (x.default === undefined) {
        x.example ??= emptyFor(x.schema);
        x.default = emptyFor(x.schema);
      }
    child.parameters.push({
      name: "nth",
      schema: { type: "integer" },
      default: 0,
      description: `Which entry of ${f.name} it is about; 0 when it is told at its start.`,
    });
    const start = child.start ?? child.steps[0].id;
    const to = (child.phases ?? []).reduce((x, ph) => (ph.steps[0] === x ? ph.id : x), start);
    child.start = id;
    child.steps.push({
      id,
      kind: "wait",
      own: true,
      description: `Sleep until there is an entry of ${f.name} for it.`,
      outcome: "What this one is about is known.",
      src: "(engine)",
      heard: [
        { event: "awake", description: "It was told at its start.", when: "params.nth == 0" },
        {
          event: "awake",
          description: `Its entry of ${f.name} is there.`,
          when: `size(${now}) >= params.nth`,
          binds: Object.fromEntries(
            Object.entries(params).map(([k, v]) => [
              k,
              outside(lower(v, at), (y) =>
                y.replace(/(?<![\w.])item\b/g, `${now}[params.nth - 1]`),
              ),
            ]),
          ),
        },
      ],
      next: { awake: to },
    } as Step);
  }

  // ---- reactions ----
  for (const p of [...m.processes, ...doors]) {
    const scopes = [
      { steps: () => true, reacts: p.reacts ?? [], at: p.name },
      ...(p.phases ?? []).map((ph) => ({
        steps: (s: Step) => insidePhase(p, s.id, ph.id),
        reacts: ph.reacts ?? [],
        at: `${p.name}/${ph.id}`,
      })),
    ];
    for (const ph of p.phases ?? []) if (ph.reacts?.length) ph.kept = true;
    for (const s of p.steps) {
      const at = `${p.name}/${s.id}`;
      const rules: { r: Reaction; life: boolean; at: string }[] = (s.reacts ?? []).map((r) => ({
        r,
        life: false,
        at,
      }));
      if (rules.length && !["form", "spawn", "wait"].includes(s.kind))
        say(`${at}: only a step that waits (a form, children, a wait) can react`);
      if (!s.own && ["form", "spawn", "wait"].includes(s.kind))
        for (const x of [...scopes].reverse())
          if (x.steps(s))
            for (const r of x.reacts)
              if (!rules.some((y) => y.r.on === r.on) && !(s.ignores ?? []).includes(r.on))
                rules.push({ r, life: true, at: x.at });
      for (const c of s.ignores ?? [])
        if (!conditions.has(c)) say(`${at}: ignores ${c}, which is no condition`);
      if (!rules.length) continue;
      s.heard ??= [];
      for (const { r, life, at: where } of rules) {
        const h = heard(p, r, where, life);
        if (!h) continue;
        s.heard.push(h);
        if (s.next[r.event] !== undefined && s.next[r.event] !== r.to)
          say(
            `${at}: ${r.event} already leads to ${s.next[r.event]}: name the reaction to ${r.on} another way`,
          );
        s.next[r.event] = r.to;
      }
    }
  }

  // ---- a limit runs from the first asking ----
  for (const p of m.processes) limitOnce(p);

  // ---- the desks: one for each role told ----
  const desks = [...told].sort().filter((r) => roleOf(r)?.kind === "person");
  if (desks.some((r) => r !== lead?.id) && lead && !desks.includes(lead.id)) desks.push(lead.id);
  // The desk of a person starts their forms. A form stays open until it is read, whatever else they are told, so that a
  // late answer still arrives.
  const desk = (role: string): [Process, Process] => {
    const notices = factCel(facts.get("notices")!);
    const isLead = role === lead?.id;
    const many = seatsOf(role) > 1;
    const mine = `x.role == ${q(role)} && x.seat == params.seat && x.slot == params.slot`;
    const last = `size(${notices})`;
    const upto = (c: string) => `(has(vars.${c}) ? int(vars.${c}) : 0)`;
    const unread = `${notices}.filter(x, ${mine} && x.n > ${upto("readTo")})`;
    const name = `Desk${pascal(role)}`;
    // whom the one who leads may write to: everybody else who is told something
    const others = isLead ? desks.filter((r) => r !== role) : [];
    const several = others.filter((r) => seatsOf(r) > 1);
    const speaks = !isLead || others.length > 0;
    const known = (x: string) => `${notices}.exists(x, x.role == answer.to && x.who == ${x})`;
    // words on a notice decide nothing: what this role may do unasked has a form of its own
    const own = (m.doors ?? []).filter((d) => d.role === role).map((d) => d.about.trim());
    const hint = own.length
      ? `\n\nWhat you write here is only passed on as words. For these there is a form of its own, while it is open:\n- ${own.join("\n- ")}`
      : "";
    const form = `${name}Form`;
    const seat: Param = {
      name: "seat",
      schema: { type: "integer" },
      default: 1,
      description: `Which person of the role ${role}.`,
    };
    const top: Process = {
      name,
      generated: true,
      description: `Keep the forms of ${role}, on which they are told what concerns them.`,
      outcome: `${role} has been shown everything they were told.`,
      parameters: [seat],
      steps: [
        {
          id: "Stand",
          kind: "wait",
          own: true,
          description: "Stay as long as the run: the forms do the work.",
          outcome: "Never: it lives as long as the run.",
          src: "(engine)",
          heard: [{ event: "closed", description: "Never.", when: "false" }],
          next: { closed: "closed" },
        } as Step,
      ],
      ends: [
        { event: "closed", description: "Never: it lives as long as the run.", src: "(engine)" },
      ],
      handlers: [
        {
          state: name,
          spawns: [form],
          code: `/** Starts the forms of one person. */
export function ${name}(ctx: StateContext) {
  for (let slot = 1; slot <= ${FORMS}; slot++)
    ctx.spawn(\`form-\${slot}\`, { process: "${form}", parameters: { seat: ctx.variables.seat, slot, self: \`\${ctx.variables.self}/\${slot}\`/*pass*/ } });
}
`,
        },
      ],
    };
    const p: Process = {
      name: form,
      generated: true,
      description: `Tell ${role} what concerns them, and take what they answer.`,
      outcome: `${role} has been shown everything they were told.`,
      parameters: [
        seat,
        {
          name: "slot",
          schema: { type: "integer" },
          default: 1,
          description: "Which of their forms.",
        },
      ],
      cells: [
        {
          name: "shownTo",
          kind: "var",
          own: true,
          schema: { type: "integer" },
          description: "The last notice shown.",
        },
        {
          name: "shownBefore",
          kind: "var",
          own: true,
          schema: { type: "integer" },
          description: "The last notice shown before what is new now.",
        },
        {
          name: "readTo",
          kind: "var",
          own: true,
          schema: { type: "integer" },
          description: "The last notice read.",
        },
        {
          name: "reply",
          kind: "var",
          own: true,
          schema: { type: "string" },
          description: "What they answered.",
        },
        ...(others.length ? ["to", ...(several.length ? ["who"] : [])] : []).map(
          (x): Cell => ({
            name: x,
            kind: "var",
            own: true,
            schema: { type: "string" },
            description: x === "to" ? "The role they wrote to." : "Which person of that role.",
          }),
        ),
      ],
      steps: [
        {
          id: "Quiet",
          kind: "wait",
          own: true,
          description: `Wait until there is something to tell ${role}.`,
          outcome: "There is something to tell.",
          src: "(engine)",
          heard: [
            {
              event: "news",
              description: "There is something to tell.",
              when: `${notices}.exists(x, ${mine} && x.n > ${upto("readTo")})`,
              set: { shownBefore: upto("readTo"), shownTo: last },
            },
          ],
          next: { news: "Told" },
        } as Step,
        {
          id: "Told",
          kind: "form",
          own: true,
          role,
          description: `Tell ${role} what is new.`,
          outcome: `${role} has read it.`,
          src: "(engine)",
          form: {
            kind: "questions",
            message: `${many ? `For \${${unread}[0].who}: y` : "Y"}ou are told:\n- \${join(${unread}.filter(x, x.n > ${upto("shownBefore")}).map(x, x.text), "\\n- ")}\${${unread}.exists(x, x.n <= ${upto("shownBefore")}) ? "\\n\\nTold before, and not yet read:\\n- " + join(${unread}.filter(x, x.n <= ${upto("shownBefore")}).map(x, x.text), "\\n- ") : ""}${speaks ? `\n\nNothing has to be decided here. Write what you want to say to it, if anything${isLead ? ", and to whom" : ""}.` : ""}${hint}`,
            fields: isLead
              ? [
                  { name: "read", type: "boolean", description: "Read.", required: false },
                  ...(others.length
                    ? [
                        {
                          name: "reply",
                          type: "string",
                          description: "What you want to say, if anything.",
                          required: false,
                        },
                        {
                          name: "to",
                          type: "string",
                          enum: others,
                          description: "Whom you say it to.",
                          required: false,
                        },
                      ]
                    : []),
                  ...(several.length
                    ? [
                        {
                          name: "who",
                          type: "string",
                          description: `Which ${several.join(" or ")}, by the name in the notices.`,
                          required: false,
                        },
                      ]
                    : []),
                ]
              : [
                  {
                    name: "reply",
                    type: "string",
                    description: "Your answer, if you have one.",
                    required: false,
                  },
                ],
          },
          answers: [
            {
              event: "read",
              description: "It is read.",
              ...(others.length
                ? {
                    when: `!has(answer.reply) || trim(answer.reply) == "" || (has(answer.to) && ${
                      several.length
                        ? `(!(answer.to in [${several.map(q).join(", ")}]) || (has(answer.who) && ${known("answer.who")}))`
                        : "true"
                    })`,
                    message: `Say to whom your words go (\`to\`)${several.length ? `, and to which ${several.join(" or ")} (\`who\`), by the name in the notices` : ""}.`,
                  }
                : {}),
              set: {
                readTo: "vars.shownTo",
                reply: speaks ? "answer.reply" : '""',
                ...(others.length ? { to: "answer.to" } : {}),
                ...(several.length ? { who: "answer.who" } : {}),
              },
            },
            {
              event: "putAside",
              description: "It is put aside.",
              declined: true,
              set: { readTo: "vars.shownTo", reply: '""' },
            },
          ],
          // told at once in the form that is open: news of the same moment, or all their forms are unread
          heard: [
            {
              event: "more",
              description: "There is more to tell: all that is unread is shown together.",
              when: `${notices}.exists(x, ${mine} && x.n > ${upto("shownTo")})`,
              set: { shownBefore: upto("shownTo"), shownTo: last },
            },
          ],
          next: { more: "Told", read: "Note", putAside: "Note" },
        } as Step,
        {
          id: "Note",
          kind: "spawn",
          description: "Note how far they have read, and pass on what they answered.",
          outcome: "What they read and answered is known.",
          src: "(engine)",
          next: { noted: "Quiet" },
        } as Step,
      ],
      ends: [
        { event: "closed", description: "Never: it lives as long as the run.", src: "(engine)" },
      ],
    };
    const said = 'has(vars.reply) && trim(vars.reply) != ""';
    const who = many ? `${notices}.filter(x, ${mine})[0].who` : '""';
    const es: Entry[] = [
      {
        fact: facts.get("read")!,
        of: `${q(`${role}/`)} + string(params.seat) + "/" + string(params.slot)`,
        value: { upto: "vars.readTo" },
      },
    ];
    if (!isLead)
      es.push(
        { fact: facts.get("said")!, when: said, value: { role: q(role), who, text: "vars.reply" } },
        ...(lead
          ? [
              {
                fact: facts.get("notices")!,
                seats: 1,
                when: said,
                value: {
                  role: q(lead.id),
                  who: '""',
                  text: `${q(`${role}`)} + (${who} == "" ? "" : " (" + ${who} + ")") + " answers: " + vars.reply`,
                },
              },
            ]
          : []),
      );
    for (const r of others)
      es.push({
        fact: facts.get("notices")!,
        seats: seatsOf(r),
        when: `${said} && has(vars.to) && vars.to == ${q(r)}`,
        value: {
          role: q(r),
          who: seatsOf(r) > 1 ? '(has(vars.who) ? vars.who : "")' : '""',
          text: `${q(`${role} writes: `)} + (has(vars.reply) ? vars.reply : "")`,
        },
      });
    writes(p, stepOf(p, "Note")!, es, "noted", undefined);
    return [top, p];
  };
  const made = desks.map(desk);
  const side = [...made.map(([top]) => top), ...doors];
  const forms = made.map(([, form]) => form);
  const seats = desks.reduce((n, r) => n + seatsOf(r), 0) + doors.length;
  if (seats > MOST)
    say(
      `${root.name}: ${seats} desks and doors, and ${MOST} is the most: give a role a smaller \`many\`, or fewer doors`,
    );
  if (side.length)
    root.handlers = [
      ...(root.handlers ?? []),
      {
        state: root.name,
        spawns: side.map((p) => p.name),
        code: `/** Starts what stays open as long as the run: a desk for each role that is told something, and the doors. */
export function ${root.name}(ctx: StateContext) {
${desks
  .map((r) =>
    seatsOf(r) > 1
      ? `  for (let seat = 1; seat <= ${seatsOf(r)}; seat++)\n    ctx.spawn(\`desk-${kebab(pascal(r))}-\${seat}\`, { process: "Desk${pascal(r)}", parameters: { seat, self: \`${r}/\${seat}\`/*pass*/ } });`
      : `  ctx.spawn("desk-${kebab(pascal(r))}", { process: "Desk${pascal(r)}", parameters: { self: ${q(r)}/*pass*/ } });`,
  )
  .concat(
    doors.map(
      (p) =>
        `  ctx.spawn("${kebab(p.name)}", { process: "${p.name}", parameters: { self: ${q(p.name)}/*pass*/ } });`,
    ),
  )
  .join("\n")}
}
`,
      },
    ];
  m.processes.push(...side, ...forms, share([...facts.values()]));
  for (const p of [...side, ...forms]) beside.add(p.name);

  // ---- one that fails stops nobody else ----
  for (const p of m.processes) {
    if (!beside.has(p.name)) continue;
    const spread = (s: Step) => (p.stops ?? []).some((x) => !x.steps || x.steps.includes(s.id));
    for (const s of p.steps)
      for (const e of edgesOf(p, s)) {
        if (s.spawn?.process === "Share") continue;
        if (
          !["failed", "childFailed", "checkFailed", "timedOut"].includes(e.how) ||
          s.next[e.event]
        )
          continue;
        if (s.kind === "agent" && spread(s) && e.event !== "timedOut") continue;
        if (!endOf(p, "couldNotWork"))
          p.ends.push({
            event: "couldNotWork",
            description: `Something ${p.name} needs could not work.`,
            success: false,
            src: "(engine) one storyline that fails stops no other",
          });
        s.next[e.event] = "couldNotWork";
      }
  }
  // which one it is, for whoever writes a fact or must know its own
  for (const p of m.processes) {
    if (p === root || p.fixed || !(needsSelf.has(p) || beside.has(p.name))) continue;
    p.parameters ??= [];
    if (p.parameters.some((x) => x.name === "self"))
      say(`${p.name}: the parameter name self is the compiler's own`);
    else
      p.parameters.push({
        name: "self",
        schema: { type: "string" },
        default: "",
        description: "Which of its like it is.",
      } as Param);
    for (const q0 of m.processes)
      for (const s of q0.steps)
        if (s.spawn?.process === p.name && s.spawn.parameters?.self === undefined)
          s.spawn.parameters = {
            ...(s.spawn.parameters ?? {}),
            self: `${q0 === root ? "" : 'params.self + "/" + '}"${s.id}#" + string(state.visit) + "-" + string(${s.spawn.itemKey})`,
          };
  }
  // the start parameters of the run are known everywhere: whoever names one is given it
  const given = new Map(
    (root.parameters ?? []).filter((x) => x.name !== "self").map((x) => [x.name, x]),
  );
  const passed = new Map<Process, Set<string>>();
  for (let more = true; more; ) {
    more = false;
    for (const p of m.processes) {
      if (p === root || p.fixed) continue;
      const own = new Set((p.parameters ?? []).map((x) => x.name));
      for (const [, x] of JSON.stringify([p.steps, p.loops]).matchAll(/\bparams\.(\w+)/g)) {
        const prm = given.get(x);
        if (!prm || own.has(x)) continue;
        own.add(x);
        more = true;
        p.parameters ??= [];
        p.parameters.push({ ...prm, default: prm.default ?? emptyFor(prm.schema) });
        passed.set(p, (passed.get(p) ?? new Set()).add(x));
        for (const by of m.processes)
          for (const s of by.steps)
            if (s.spawn?.process === p.name)
              s.spawn.parameters = { ...(s.spawn.parameters ?? {}), [x]: `params.${x}` };
      }
    }
    // a parent hands on what its children alongside need, so it must know it too
    for (const p of m.processes)
      for (const h of p.handlers ?? [])
        for (const x of new Set(
          h.spawns.flatMap((n) => [...(passed.get(m.processes.find((y) => y.name === n)!) ?? [])]),
        )) {
          if (p === root || (p.parameters ?? []).some((y) => y.name === x)) continue;
          p.parameters = [
            ...(p.parameters ?? []),
            { ...given.get(x)!, default: given.get(x)!.default ?? emptyFor(given.get(x)!.schema) },
          ];
          passed.set(p, (passed.get(p) ?? new Set()).add(x));
          more = true;
          for (const by of m.processes)
            for (const s of by.steps)
              if (s.spawn?.process === p.name)
                s.spawn.parameters = { ...(s.spawn.parameters ?? {}), [x]: `params.${x}` };
        }
  }
  for (const p of m.processes)
    for (const h of p.handlers ?? []) {
      const all = new Set(
        h.spawns.flatMap((n) => [...(passed.get(m.processes.find((y) => y.name === n)!) ?? [])]),
      );
      // a desk or a door gets what it names itself; of several kinds of children, each takes what it declares
      h.code = h.code.replace(/^(.*)\/\*pass\*\/(.*)$/gm, (_, before, after) => {
        const name = /process: "(\w+)"/.exec(before)?.[1];
        const mine = name
          ? [...(passed.get(m.processes.find((y) => y.name === name)!) ?? [])]
          : [...all];
        if (!mine.length) return `${before}${after}`;
        return `${before}, ${mine.map((x) => `${x}: ctx.variables.${x}`).join(", ")}${after}`;
      });
    }
  m.weave = {
    writers: Object.fromEntries([...writers].map(([k, v]) => [k, [...v]])),
    lead: lead?.id,
    beside: [...beside],
  };
  return { model: m, problems };
}

/** Condition → process → `state:event`, for each state that reacts to it. */
function hearsOf(m: Model): Record<string, Record<string, string[]>> {
  const out: Record<string, Record<string, string[]>> = {};
  for (const p of m.processes)
    for (const s of p.steps)
      for (const h of s.heard ?? []) {
        if (!h.on) continue;
        out[h.on] ??= {};
        out[h.on][p.name] ??= [];
        out[h.on][p.name].push(`${s.id}:${h.event}`);
      }
  return out;
}

/** What the facts of a woven model leave open, by code: one line each, for the writer. */
export function wovenFindings(m: Model): string[] {
  if (!m.weave) return [];
  const out: string[] = [];
  const { writers, lead } = m.weave;
  const hears = hearsOf(m);
  const conditions = m.conditions ?? [];
  const mine = m.processes.filter((p) => !p.generated);
  const people = m.roles.filter((r) => r.kind === "person").map((r) => r.id);
  const asks = (c: Condition, f: Fact) =>
    c.fact === f.name || new RegExp(`\\bfacts\\.${f.name}\\b`).test(c.when ?? "");
  const file = (f: Fact) => `facts/${f.name}.json`;
  const reads = (p: Process, f: Fact) =>
    JSON.stringify([
      p.steps.map((s) => [
        s.form,
        s.answers,
        s.outcomes,
        s.branches,
        s.spawn,
        s.files,
        s.set,
        s.heard,
      ]),
      p.loops,
    ]).includes(file(f));
  const ofPhase = new Set(
    m.processes.flatMap((p) =>
      (p.phases ?? []).flatMap((x) => (x.alongside ?? []).map((a) => a.each)),
    ),
  );
  for (const f of m.facts ?? []) {
    const by = writers[f.name] ?? [];
    if (!by.length)
      out.push(
        `FACT    ${f.name}: nobody writes it: let a step (\`share\`) or a door write it, or drop it`,
      );
    const strange = by.filter((x) => !f.writtenBy.includes(x));
    const silent = f.writtenBy.filter((x) => !by.includes(x));
    if (by.length && (strange.length || silent.length))
      out.push(
        `FACT    ${f.name}: written by ${by.join(", ")}, and its \`writtenBy\` says ${f.writtenBy.join(", ")}`,
      );
    const used =
      conditions.some((c) => asks(c, f) && hears[c.id]) ||
      mine.some((p) => reads(p, f)) ||
      ofPhase.has(f.name);
    if (!used && !f.tells?.length)
      out.push(
        `FACT    ${f.name}: nobody reads it: which storyline must act on it, and who must be told?`,
      );
    for (const name of f.concerns) {
      const p = m.processes.find((x) => x.name === name);
      if (!p) continue;
      const cs = conditions.filter((c) => asks(c, f) && hears[c.id]?.[name]);
      if (!cs.length) {
        if (!reads(p, f))
          out.push(
            `HEAR    ${name}/${f.name}: ${f.name} concerns ${name}, and no state of ${name} reacts to it: give the process, a phase or a step a reaction`,
          );
        continue;
      }
      // a state that waits and does not hear it: the event would find no way out of there
      const hearing = new Set(cs.flatMap((c) => hears[c.id][name].map((x) => x.split(":")[0])));
      const deaf = p.steps.filter(
        (s) =>
          !s.own &&
          ["form", "spawn", "wait"].includes(s.kind) &&
          !hearing.has(s.id) &&
          !(s.ignores ?? []).some((c) => cs.some((x) => x.id === c)) &&
          // what is read on entry needs no reaction
          !JSON.stringify([s.form, s.branches]).includes(file(f)),
      );
      if (deaf.length)
        out.push(
          `HEAR    ${name}/${f.name}: ${deaf.map((s) => s.id).join(", ")} ${deaf.length > 1 ? "wait" : "waits"} and would not hear ${f.name}: let the process or phase react, or put the condition in the step's \`ignores\` where it makes no difference there`,
        );
    }
  }
  for (const c of conditions)
    if (!hears[c.id] && !(m.doors ?? []).some((d) => d.from === c.id || d.until === c.id))
      out.push(`FACT    ${c.id}: the condition is asked nowhere: react to it, or drop it`);
  // who is asked, told, or never heard of
  const asked = new Map<string, Set<string>>();
  for (const p of mine)
    for (const s of p.steps)
      if (s.kind === "form")
        for (const r of [s.role, ...(s.also ?? [])])
          if (r) asked.set(r, (asked.get(r) ?? new Set()).add(p.name));
  for (const d of m.doors ?? []) asked.set(d.role, (asked.get(d.role) ?? new Set()).add(d.id));
  const missing = (
    tells: Tell[] | undefined,
    untold: { roles: string[] } | undefined,
    but: string[],
  ) => {
    const there = new Set([...(tells ?? []).map((t) => t.role), ...(untold?.roles ?? []), ...but]);
    return people.filter((r) => !there.has(r));
  };
  for (const f of m.facts ?? []) {
    const by = [...(writers[f.name] ?? []), ...f.concerns].flatMap((p) =>
      [...asked].filter(([, ps]) => ps.has(p)).map(([r]) => r),
    );
    const left = missing(f.tells, f.untold, by);
    if (left.length)
      out.push(
        `TOLD    ${f.name}: once it is written, does it change anything for ${left.join(", ")}? Tell them (\`tells\`), or name them in \`untold\` with why not`,
      );
  }
  const root = m.processes[0];
  for (const e of root.ends) {
    const left = missing(e.tells, e.untold, []);
    if (left.length)
      out.push(
        `TOLD    ${root.name}/${e.event}: when it ends so, who tells ${left.join(", ")}? Give the end \`tells\`, or name them in \`untold\` with why not`,
      );
  }
  for (const p of mine)
    for (const s of p.steps)
      if (s.kind === "form" && !s.own && s.role !== lead && !s.deadline && !s.noLimit)
        out.push(
          `LIMIT   ${p.name}/${s.id}: ${s.role} may never answer: give the form a \`deadline\` and what happens then, or say in \`noLimit\` why the run may wait for ever`,
        );
  for (const p of mine)
    for (const s of p.steps) {
      if (s.kind !== "form" || s.own) continue;
      // asked again at once, as often as they say the same
      const waits = (id: string, seen = new Set<string>()): boolean => {
        const to = entryStep(p, id);
        if (to === s.id) return false;
        const x = to && !seen.has(to) ? stepOf(p, to) : undefined;
        if (!x) return true;
        if (!["decision", "write"].includes(x.kind) && x.spawn?.process !== "Share") return true;
        seen.add(x.id);
        return Object.values(x.next).every((y) => waits(y, seen));
      };
      const round = new Set<string>();
      for (const a of s.answers ?? []) {
        const to = s.next[a.event];
        if (!to || waits(to) || round.has(a.event)) continue;
        // what they say is kept: the next asking is another one
        if (Object.values(a.set ?? {}).some((v) => /\banswer\./.test(v))) continue;
        if ((p.loops ?? []).some((l) => l.step === s.id && l.event === a.event)) continue;
        round.add(a.event);
        out.push(
          `LIMIT   ${p.name}/${s.id}: ${a.event} leads straight back to the same question, so ${s.role} is asked again at once, for ever: let time pass first (a \`wait\` until the day they name, or for a while)${a.declined ? "" : ", or leave the answer out: a question that is not answered stays open"}`,
        );
      }
      // a plain no
      for (const f of s.form?.kind === "questions" ? (s.form.fields ?? []) : []) {
        if (f.type !== "boolean" || f.required === false) continue;
        const given = { [f.name]: false } as Record<string, unknown>;
        for (const y of s.form!.fields!)
          if (y.required !== false && y !== f) given[y.name] = undefined;
        const taken = (s.answers ?? []).some((a) => {
          if (a.declined) return false;
          if (!a.when) return true;
          if (typeof a.when === "string") return plainly(a.when, given) !== false;
          return Object.entries(a.when).every(
            ([k, v]) => k !== f.name || (Array.isArray(v) ? v : [v]).includes(false),
          );
        });
        if (!taken)
          out.push(
            `LIMIT   ${p.name}/${s.id}: a plain no (${f.name}: false, and nothing else) is no answer here, and ${s.role} is asked again and again: give it an event of its own, where the decline or the deadline leads, or name what must be said with it in \`require\``,
          );
      }
    }
  // everybody the source names, and what each has to do
  const places = new Set([
    ...m.processes.flatMap((p) => [
      p.name,
      ...p.steps.map((s) => `${p.name}/${s.id}`),
      ...(p.phases ?? []).map((x) => `${p.name}/${x.id}`),
    ]),
    ...(m.doors ?? []).map((d) => d.id),
    ...(m.facts ?? []).map((f) => f.name),
  ]);
  for (const r of people)
    if (!(m.duties ?? []).some((d) => d.role === r))
      out.push(
        `DUTY    ${r}: the model lists no duty of theirs: what must they do or may they expect, by the source, and which step does it?`,
      );
  for (const [i, d] of (m.duties ?? []).entries()) {
    if (!m.roles.some((r) => r.id === d.role)) out.push(`DUTY    ${i + 1}: ${d.role} is no role`);
    if (!d.step && !d.why)
      out.push(`DUTY    ${i + 1}: "${d.duty}" of ${d.role} has no step and no \`why\``);
    else if (d.step && !places.has(d.step))
      out.push(
        `DUTY    ${i + 1}: "${d.duty}" of ${d.role} is said to be in ${d.step}, which is no step, phase, process, door or fact`,
      );
  }
  return out;
}

/** The table of the shared facts, for MAPPING.md. */
export function factsTable(m: Model): string[] {
  if (!m.weave) return [];
  const { writers } = m.weave;
  const hears = hearsOf(m);
  const cellText = (x: string) => x.replace(/\|/g, "\\|").replace(/\n/g, " ");
  const L = [
    "",
    "## Shared facts",
    "",
    "| fact | written by | who reacts: state → its event | who is told |",
    "| --- | --- | --- | --- |",
  ];
  for (const f of m.facts ?? []) {
    const cs = (m.conditions ?? []).filter(
      (c) => c.fact === f.name || new RegExp(`\\bfacts\\.${f.name}\\b`).test(c.when ?? ""),
    );
    const who = cs.flatMap((c) =>
      Object.entries(hears[c.id] ?? {}).map(([p, xs]) => {
        const by = new Map<string, string[]>();
        for (const x of xs) {
          const [s, e] = x.split(":");
          by.set(e, [...(by.get(e) ?? []), s]);
        }
        return `${cellText(c.says)}: ${[...by].map(([e, ss]) => `\`${p}\` ${ss.map((s) => `\`${s}\``).join(", ")} → \`${e}\``).join("; ")}`;
      }),
    );
    L.push(
      `| \`${f.name}\` (${f.form}${f.firstWins ? ", the first writer wins" : ""}): ${cellText(f.description)} | ${(writers[f.name] ?? []).map((x) => `\`${x}\``).join(", ") || "-"} | ${who.join("<br>") || "-"} | ${[...new Set((f.tells ?? []).map((t) => t.role))].join(", ") || "-"} |`,
    );
  }
  if (m.duties?.length) {
    L.push("", "## Duties", "", "| role | duty | where |", "| --- | --- | --- |");
    for (const d of m.duties)
      L.push(
        `| ${d.role} | ${cellText(d.duty)} | ${d.step ? `\`${d.step}\`` : cellText(d.why ?? "")} |`,
      );
  }
  return L;
}

export { bare, ENGINE_EVENTS, type Phase };
