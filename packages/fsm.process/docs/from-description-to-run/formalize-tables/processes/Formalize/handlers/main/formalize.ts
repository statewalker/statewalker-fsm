// Formalize's handlers. Handlers run on every visit and after a reload: set values, never increment; write only through ctx.
// (v1.1, static verification: no stand-in player is copied any more; lib/player.json is gone.)
import {
  contextOf,
  excerpt,
  mergeLibrary,
  modelSlice,
  phasesNamed,
  phasesOf,
  seededDeclines,
  stageSeams,
} from "../../lib/merge.ts";
import {
  answersCheck,
  inventoryCheck,
  libraryCheck,
  mergeCheck,
  omissionsBrief,
  pathsResult,
  planCheck,
  readAnswers,
  reportCheck,
  reviewCheck,
  verifyCheck,
} from "../../lib/stage-checks.ts";

type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  enteredReason?: string;
  files: {
    read(p: string): Promise<string | undefined>;
    write(p: string, c: string): Promise<void>;
    exists(p: string): Promise<boolean>;
    remove(p: string): Promise<boolean>;
  };
  shared: {
    read(p: string): Promise<Shared | undefined>;
    write(p: string, c: string, o?: { version?: string }): Promise<string>;
  };
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

const parse = (t: string | undefined): any => {
  if (!t?.trim()) return undefined;
  try {
    return JSON.parse(t);
  } catch {
    return undefined;
  }
};
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const pretty = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;
const norm = (v: unknown) =>
  String(v ?? "")
    .replace(/\s+/g, " ")
    .trim();
const ANALYSES = [
  ["cast", "Cast"],
  ["data", "Data"],
  ["outside", "Outside"],
  ["states", "States"],
] as const;

export async function NumberLines(ctx: Ctx) {
  const lines = ((await ctx.files.read("source.md")) ?? "").split("\n");
  if (lines[lines.length - 1] === "") lines.pop();
  const width = String(lines.length).length;
  await ctx.files.write(
    "source.lines.md",
    `${lines.map((l, i) => `${String(i + 1).padStart(width)}| ${l}`).join("\n")}\n`,
  );
}

// --- What a child is given beyond its inputs. The engine shows each child's agent calls where it comes from (the
// Formalize process and the spawning state, each with its description and outcome), and the child's own process
// description says its part; a redo's last result and the reason it runs again are the one thing it cannot know:
// they go as the `previous` parameter.
type Previous = { result: unknown; reason: string };

// Which analyses an answer touches: a child's own question by its id's prefix (cast:, data:, outside:, states:); a
// gap (gap:<type>:<item>) by the item it names (a state, a role, a parameter, variable or file, a system, an inventory
// item by its kind), else by its type. An answer naming none of them touches all four.
const GAP_KINDS: Record<string, string> = {
  "no-role": "states",
  "idle-role": "cast",
  "one-way": "states",
  "no-condition": "states",
  unbounded: "states",
  "unreached-end": "states",
  "dead-end": "states",
  unproduced: "data",
  "unowned-write": "outside",
  "no-decline": "states",
  "decline-after-approval": "states",
  conflict: "states",
  departure: "states",
};
const ITEM_KINDS: Record<string, string> = { actor: "cast", system: "outside", artifact: "data" };
async function kindOfItem(ctx: Ctx, item: string): Promise<string | undefined> {
  const shared = async (kind: string) =>
    parse((await ctx.shared.read(`model/${kind}.json`))?.content) ?? {};
  const states = await shared("states");
  if (
    list(states.states).some((s) => String(s?.id) === item) ||
    list(states.ends).some((e) => String(e?.name) === item)
  )
    return "states";
  if (list((await shared("cast")).roles).some((r) => String(r?.name) === item)) return "cast";
  const data = await shared("data");
  if (
    [...list(data.parameters), ...list(data.variables), ...list(data.files)].some(
      (x) => String(x?.name ?? x?.path) === item,
    )
  )
    return "data";
  if (list((await shared("outside")).systems).some((x) => String(x?.name) === item))
    return "outside";
  const inv = parse(await ctx.files.read("model/inventory.json")) ?? {};
  const it = list(inv.items).find((i) => String(i?.id) === item);
  return it ? (ITEM_KINDS[it.kind] ?? "states") : undefined;
}
async function kindsTouched(ctx: Ctx, ids: string[]): Promise<Set<string>> {
  const kinds = new Set<string>();
  for (const id of ids) {
    const [prefix, type, ...rest] = id.split(":");
    if (ANALYSES.some(([k]) => k === prefix)) kinds.add(prefix);
    else if (prefix === "gap") {
      const kind =
        (await kindOfItem(ctx, rest.join(":"))) ??
        (await kindOfItem(ctx, rest[0] ?? "")) ??
        GAP_KINDS[type ?? ""];
      if (kind) kinds.add(kind);
      else return new Set(ANALYSES.map(([k]) => k));
    } else return new Set(ANALYSES.map(([k]) => k));
  }
  if (kinds.size) kinds.add("states"); // States reads the other parts: it runs again whenever another does
  return kinds;
}

// The four analyses at once: one child per kind, under a key per kind and round (the state's visit).
// On a later round only the kinds the new answers touch run again (States always with them), each given its own last
// result and the answers since; the other kinds keep their shared results. A redo of States runs States alone.
export async function Analyse(ctx: Ctx) {
  const answersText = (await ctx.files.read("model/answers.json")) ?? "[]";
  const parameters = {
    sourceText: (await ctx.files.read("source.md")) ?? "",
    inventory: (await ctx.files.read("model/inventory.json")) ?? "{}",
    answers: answersText,
    round: ctx.visit,
  };
  // Gaps sent States back (a role a step names, no state has it): only States runs again, given that reason.
  const redo = String(ctx.variables.statesRedo ?? "");
  const rounds = Number(ctx.variables.rounds ?? 0);
  const fresh = rounds
    ? list(parse(answersText))
        .filter((a) => a?.round === rounds)
        .map((a) => String(a?.id))
    : [];
  const reason =
    redo ||
    (fresh.length
      ? `The owner answered ${fresh.join(", ")} since round ${rounds}.`
      : `Round ${ctx.visit} runs again with no new answer.`);
  const rerun = redo
    ? new Set(["states"])
    : ctx.visit > 1 && fresh.length
      ? await kindsTouched(ctx, fresh)
      : new Set(ANALYSES.map(([k]) => k as string));
  const keys: string[] = [];
  for (const [kind, process] of ANALYSES) {
    if (!rerun.has(kind)) continue;
    const last = ctx.visit > 1 ? (await ctx.shared.read(`model/${kind}.json`))?.content : undefined;
    const previous = last !== undefined ? { result: parse(last) ?? last, reason } : undefined;
    keys.push(`${kind}-r${ctx.visit}`);
    ctx.spawn(keys[keys.length - 1], {
      process,
      parameters: { ...parameters, ...(previous ? { previous } : {}) },
    });
  }
  ctx.variables.pending = keys;
}

// --- Gaps: merge, then detect what is missing. Every gap is a question with a stable id, so an answer drops it.

type Q = {
  id: string;
  about: string;
  question: string;
  source?: string;
  options?: string[];
  default?: string;
  recommended?: string;
  merged?: string[];
};

// The formalizer's own choice for a gap nobody answers (an expert's omission, a declined form).
const RECOMMENDED: Record<string, string> = {
  "no-role": "the role the step's own wording names",
  "idle-role": "keep the role and add the step the source names for it",
  "one-way": "otherwise the work ends at the source's non-success end",
  "no-condition": "the value and threshold the source's sentence names",
  unbounded:
    "at most three rounds, then the work ends as failed its check (a loop no person can leave)",
  "unreached-end": "the last state before it in the source's order leads there",
  "dead-end": "the state leads to the source's non-success end",
  unproduced: "a start parameter",
  "unowned-write": "the step whose sentence names the change takes it",
  "no-decline": "a decline ends the work at the source's non-success end",
  "decline-after-approval":
    "keep the source's nearest end, the one the decline names (as States does for states:decline-after)",
  conflict: "the more specific rule wins",
  departure: "keep the library's reading, recorded as a departure in RESULT.md",
};

// A loop needs no bound when a person can leave it (a person's state in it with a way out of it) or an answer says
// it has no limit: the same rule as States' check.
const NO_LIMIT =
  /\b(no (round )?limit|unlimited|no bound|unbounded|as often as|as many times as|any number of)\b/i;
function needsBound(loop: any, states: any[], answers: any[]): boolean {
  const inLoop = [String(loop?.from), String(loop?.back)];
  if (
    states.some(
      (s) =>
        inLoop.includes(String(s?.id)) &&
        s?.kind === "person" &&
        list(s?.next).some((n) => !inLoop.includes(String(n?.to))),
    )
  )
    return false;
  const item = String(loop?.item ?? "");
  const named = (id: string) =>
    id === String(loop?.noLimit ?? "") ||
    (item !== "" && new RegExp(`(^|[^A-Za-z0-9])${item}([^A-Za-z0-9]|$)`).test(id));
  return !answers.some((a) => named(String(a?.id ?? "")) && NO_LIMIT.test(String(a?.answer ?? "")));
}

// A role no state has, which a step, decision or wait item names (in its text or quote, or through the role's own
// from): States left it out, so it goes back to States rather than to the owner. One reason per role.
function omittedRoles(m: { cast: any; states: any; inventory?: any }): string[] {
  const states = list(m.states?.states);
  const roleParts = (r: unknown) =>
    String(r ?? "")
      .split(/\s*\/\s*/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
  const stateRoles = new Set(states.flatMap((s) => roleParts(s.role)));
  const acts = list(m.inventory?.items).filter((i) =>
    ["step", "decision", "wait"].includes(i?.kind),
  );
  const reasons: string[] = [];
  for (const r of list(m.cast?.roles)) {
    if (r?.outOfRun || r?.starts) continue;
    const parts = roleParts(r?.name);
    if (parts.some((p) => stateRoles.has(p))) continue;
    const from = list(r?.from).map(String);
    const words = (t: unknown) =>
      parts.some((p) =>
        new RegExp(`\\b${p.replace(/[^a-z0-9 ]/g, ".")}\\b`, "i").test(String(t ?? "")),
      );
    const item = acts.find(
      (i) => from.includes(String(i?.id)) || words(i?.text) || words(i?.quote),
    );
    if (item)
      reasons.push(
        `role ${r.name} is named by item ${item.id} ("${item.quote ?? item.text}") but no state has it`,
      );
  }
  return reasons;
}

function detectGaps(m: {
  cast: any;
  data: any;
  outside: any;
  states: any;
  inventory?: any;
  answers?: any;
}): Q[] {
  const qs: Q[] = [];
  const states = list(m.states?.states);
  const ends = list(m.states?.ends).map((e) => String(e?.name));
  const roles = list(m.cast?.roles);
  const roleParts = (r: unknown) =>
    String(r ?? "")
      .split(/\s*\/\s*/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
  const stateRoles = new Set(states.flatMap((s) => roleParts(s.role)));
  const ids = new Set(states.map((s) => String(s.id)));
  for (const s of states) {
    if (
      ["person", "agent", "wait", "rest", "perItem", "parallel"].includes(s.kind) &&
      !roleParts(s.role).length
    )
      qs.push({
        id: `gap:no-role:${s.id}`,
        about: s.id,
        question: `Who does "${s.description ?? s.id}"?`,
      });
  }
  const omitted = omittedRoles(m).join("\n");
  for (const r of roles) {
    if (r?.outOfRun || r?.starts) continue;
    if (omitted.includes(`role ${r?.name} is named`)) continue; // States' omission: sent back, not asked
    if (!roleParts(r?.name).some((p) => stateRoles.has(p)))
      qs.push({
        id: `gap:idle-role:${r?.name}`,
        about: String(r?.name),
        question: `What does ${r?.name} do in the run? No state names this role.`,
      });
  }
  for (const s of states.filter((s) => s.kind === "decision")) {
    if (list(s.next).length < 2)
      qs.push({
        id: `gap:one-way:${s.id}`,
        about: s.id,
        question: `What happens otherwise at "${s.description ?? s.id}"? It has fewer than two ways out.`,
      });
    if (!String(s.reads ?? "").trim())
      qs.push({
        id: `gap:no-condition:${s.id}`,
        about: s.id,
        question: `What does "${s.description ?? s.id}" decide on: which value, which threshold?`,
      });
  }
  for (const l of list(m.states?.loops)) {
    const bound = Number(l?.bound);
    if (
      needsBound(l, states, list(m.answers)) &&
      !(l?.bound !== null && Number.isInteger(bound) && bound > 0)
    )
      qs.push({
        id: `gap:unbounded:${l?.item ?? l?.from}`,
        about: String(l?.item ?? l?.from),
        question: `How many times may the work go back from ${l?.from} to ${l?.back}?`,
      });
  }
  for (const e of ends) {
    if (!states.some((s) => list(s.next).some((n) => String(n?.to) === e)))
      qs.push({
        id: `gap:unreached-end:${e}`,
        about: e,
        question: `Which step ends the work as "${e}"? No state leads there.`,
      });
  }
  // a state with no way to an end
  const reach = new Set<string>(ends);
  for (let changed = true; changed; ) {
    changed = false;
    for (const s of states)
      if (!reach.has(String(s.id)) && list(s.next).some((n) => reach.has(String(n?.to)))) {
        reach.add(String(s.id));
        changed = true;
      }
  }
  for (const s of states)
    if (!reach.has(String(s.id)))
      qs.push({
        id: `gap:dead-end:${s.id}`,
        about: s.id,
        question: `How does the work end after "${s.description ?? s.id}"? No way leads from it to an end.`,
      });
  const params = new Set(list(m.data?.parameters).map((p) => String(p?.name)));
  for (const x of [...list(m.data?.variables), ...list(m.data?.files)]) {
    const name = String(x?.name ?? x?.path ?? "");
    if (list(x?.usedBy).length && !list(x?.producedBy).length && !params.has(name))
      qs.push({
        id: `gap:unproduced:${name}`,
        about: name,
        question: `Where does ${name} come from? A step uses it and none produces it.`,
      });
  }
  for (const sys of list(m.outside?.systems))
    for (const a of list(sys?.actions)) {
      if (!a?.writes) continue;
      const step = String(a?.step ?? "");
      if (!states.some((s) => String(s.id) === step || list(s.from).map(String).includes(step)))
        qs.push({
          id: `gap:unowned-write:${sys?.name}:${a?.name}`,
          about: String(sys?.name),
          question: `Which step does "${a?.name}" in ${sys?.name}? No state takes it.`,
        });
    }
  for (const s of states.filter((s) => s.kind === "person"))
    if (!list(s.next).some((n) => /declin/i.test(String(n?.when ?? ""))))
      qs.push({
        id: `gap:no-decline:${s.id}`,
        about: s.id,
        question: `What happens when the ${s.role ?? "person"} declines "${s.description ?? s.id}"?`,
      });
  // A decline whose end contradicts the route so far (fz3/s1 finding 3, fz4/s1 finding 6): the last person's step
  // before a success end (an order placed after every approval) declined into the end an earlier person's refusal
  // leads to ("rejected"). Ask which end it is, rather than choose silently.
  const nextOf = (id: string) =>
    list(states.find((x) => String(x.id) === id)?.next).map((n) => String(n?.to));
  const reaches = (from: string, to: string) => {
    const seen = new Set<string>();
    const todo = [from];
    while (todo.length) {
      const at = todo.pop() as string;
      if (at === to) return true;
      if (seen.has(at)) continue;
      seen.add(at);
      todo.push(...nextOf(at));
    }
    return false;
  };
  for (const s of states.filter((s) => s.kind === "person")) {
    const decline = list(s.next).find((n) => /declin/i.test(String(n?.when ?? "")));
    const end = String(decline?.to ?? "");
    if (!ends.includes(end)) continue;
    const others = list(s.next)
      .filter((n) => n !== decline)
      .map((n) => String(n?.to));
    if (!others.length || !others.every((t) => ends.includes(t) && t !== end)) continue;
    const before = states.filter(
      (p) =>
        p !== s &&
        p.kind === "person" &&
        list(p.next).some((n) => String(n?.to) === end) &&
        list(p.next).some((n) => String(n?.to) !== end && reaches(String(n?.to), String(s.id))),
    );
    // A refusal (a way to the end that is not the decline) names the end better than a decline does.
    const earlier =
      before.find((p) =>
        list(p.next).some((n) => String(n?.to) === end && !/declin/i.test(String(n?.when ?? ""))),
      ) ?? before[0];
    // v1 final (fz8/s1): States asked it already (states:decline-after:<State>, ListStates.md), asked or answered: one question.
    const asked = [...list(m.states?.questions), ...list((m as any).answers)].some(
      (q) => String(q?.id) === `states:decline-after:${s.id}`,
    );
    if (earlier && !asked)
      qs.push({
        id: `gap:decline-after-approval:${s.id}`,
        about: String(s.id),
        question: `A decline at "${s.description ?? s.id}" ends the work as ${end}, the end of ${earlier.id}'s refusal, though ${earlier.id} and every step after it let the work through. Is that ${end}, or another end (the work stopped after its approvals)?`,
        options: [end, "another end: stopped after approval"],
      });
  }
  for (const c of list(m.states?.conflicts))
    qs.push({
      id: `gap:conflict:${list(c?.items).join("+")}`,
      about: list(c?.items).join(", "),
      question: `Which rule wins: ${c?.note ?? list(c?.items).join(" or ")}?`,
    });
  for (const q of qs) q.recommended ??= RECOMMENDED[q.id.split(":")[1] ?? ""];
  return qs.filter((q) => !ids.has(q.id)); // never a state's own id
}

// --- Duplicates: a question another stage already asked (a child, or Gaps' own detection) is
// merged into the first one asked. Two questions are one when they come from different stages,
// concern a common item (an about naming a state, role or system stands for its items) and share a
// role named in both, or at least two subject words, and their options agree (the same choices, or
// one of them gives none). fz8 (small fixes, fz6/s3: "what if the maintainer stops answering" merged
// into "who is grilled"): the main actor (the role that starts the run, or one named in more than
// half the questions) is no shared role, and its name is no subject word. The kept question lists
// the others in merged (with their options in mergedOptions); Record gives a merged id the answer
// only when the merged question has no options or the answer names one of them, else it stays open.
// A conflict (gap:conflict:*) asks which of two sentences wins: it is never merged into another
// stage's question, nor another into it (fz2/s3: an override's brief merged into who writes it).
const CONFLICT = /^gap:conflict:/;
const STOP = new Set(
  "what which who whom whose when where why how does did done the and for with that this these those has have had are was were from into onto than then there their them they its not nor but any all each every some one two may can could should would will shall happens happen otherwise else step steps state states work run source say says said only also both other".split(
    " ",
  ),
);
const stem = (w: string) => w.replace(/(ing|ed|es|s)$/, (m) => (w.length - m.length >= 3 ? "" : m));
function subjectOf(q: Q, m: Record<string, any>, main: Set<string> = new Set()) {
  const named = [...list(m.states?.states), ...list(m.cast?.roles), ...list(m.outside?.systems)];
  const about = String(q.about ?? "");
  const tokens = named.some((x) => String(x?.id ?? x?.name) === about)
    ? [about]
    : about.split(/[\s,+]+/).filter(Boolean);
  const items = new Set<string>();
  for (const t of tokens) {
    items.add(t);
    for (const x of named)
      if (String(x?.id ?? x?.name) === t) for (const f of list(x?.from)) items.add(String(f));
  }
  const text = String(q.question ?? "").toLowerCase();
  const spaced = ` ${text.replace(/[^a-z0-9]+/g, " ")} `;
  const roles = new Set(
    list(m.cast?.roles)
      .flatMap((r) => String(r?.name ?? "").split(/\s*\/\s*/))
      .map((r) => r.trim().toLowerCase())
      .filter((r) => r && spaced.includes(` ${r} `) && !main.has(r)),
  );
  const mainWords = new Set(
    [...main]
      .flatMap((r) => r.split(/[^a-z0-9]+/))
      .filter(Boolean)
      .map(stem),
  );
  const words = new Set(
    (text.match(/[a-z]+/g) ?? [])
      .filter((w) => w.length >= 3 && !STOP.has(w))
      .map(stem)
      .filter((w) => !mainWords.has(w)),
  );
  return { items, roles, words };
}
const shares = (a: Set<string>, b: Set<string>) => [...a].filter((x) => b.has(x)).length;
// The main actor: the role that starts the run, and any role named in more than half of at least three questions.
function mainActors(qs: Q[], m: Record<string, any>): Set<string> {
  const names = (r: any) =>
    String(r?.name ?? "")
      .split(/\s*\/\s*/)
      .map((x) => x.trim().toLowerCase())
      .filter(Boolean);
  const main = new Set<string>(
    list(m.cast?.roles)
      .filter((r) => r?.starts === true)
      .flatMap(names),
  );
  if (qs.length >= 3)
    for (const n of list(m.cast?.roles).flatMap(names)) {
      const named = qs.filter((q) =>
        ` ${String(q.question ?? "")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, " ")} `.includes(` ${n} `),
      ).length;
      if (named * 2 > qs.length) main.add(n);
    }
  return main;
}
const optionKey = (o: unknown) =>
  String(o ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const optionsAgree = (a: Q, b: Q) => {
  const x = list(a.options).map(optionKey).sort(),
    y = list(b.options).map(optionKey).sort();
  return !x.length || !y.length || (x.length === y.length && x.every((o, i) => o === y[i]));
};
// An answer names an option when the option's words appear in it (an "assume: <option>" too).
const namesOption = (answer: unknown, options: unknown[]) => {
  const a = ` ${optionKey(answer)} `;
  return options.map(optionKey).some((o) => o && a.includes(` ${o} `));
};
function dedupe(qs: (Q & { stage: string })[], m: Record<string, any>) {
  const kept: (Q & {
    stage: string;
    merged?: string[];
    mergedOptions?: Record<string, string[]>;
  })[] = [];
  const main = mainActors(qs, m);
  const subjects = new Map<string, ReturnType<typeof subjectOf>>();
  const sub = (q: Q) =>
    subjects.get(q.id) ?? (subjects.set(q.id, subjectOf(q, m, main)), subjects.get(q.id)!);
  for (const q of qs) {
    if (kept.some((k) => k.id === q.id || list(k.merged).includes(q.id))) continue;
    const a = sub(q);
    const same = kept.find((k) => {
      if (k.stage === q.stage) return false;
      if (CONFLICT.test(k.id) || CONFLICT.test(q.id)) return false;
      if (!optionsAgree(k, q)) return false;
      const b = sub(k);
      return (
        shares(a.items, b.items) > 0 &&
        (shares(a.roles, b.roles) > 0 || shares(a.words, b.words) >= 2)
      );
    });
    if (same) {
      same.merged = [...list(same.merged), q.id];
      if (list(q.options).length)
        same.mergedOptions = { ...(same.mergedOptions ?? {}), [q.id]: list(q.options).map(String) };
    } else kept.push({ ...q });
  }
  return kept;
}

export async function Gaps(ctx: Ctx) {
  const shared = async (kind: string) =>
    parse((await ctx.shared.read(`model/${kind}.json`))?.content) ?? {};
  const inventory = parse(await ctx.files.read("model/inventory.json")) ?? {};
  const answers = list(parse(await ctx.files.read("model/answers.json")));
  const model: Record<string, any> = { inventory };
  for (const [kind] of ANALYSES) {
    model[kind] = await shared(kind);
    await ctx.files.write(`model/${kind}.json`, pretty(model[kind]));
  }
  model.answers = answers;
  const answered = new Set(answers.map((a) => String(a?.id)));
  const asked: (Q & { stage: string })[] = [];
  for (const [kind] of ANALYSES)
    for (const q of list(model[kind]?.questions))
      if (q?.id && q?.question)
        asked.push({
          ...q,
          id: String(q.id),
          about: String(q.about ?? kind),
          ...(q.default !== undefined && q.recommended === undefined
            ? { recommended: String(q.default) }
            : {}),
          stage: kind,
        });
  // v1 final (tables only): a departure the library records (what the source says that the tables cannot express) and
  // that changes the source's routes is the owner's question, asked once Validate found it (Model entered at Gaps).
  const departures = list(parse(await ctx.files.read("out/logs/residue.json"))?.states)
    .filter((r) => r?.kind === "departure" && r?.routes === true)
    .map((r) => ({
      id: `gap:departure:${r.process}/${r.state}`,
      about: String(r.state),
      question: `The library cannot express this as the source says it, at ${r.state}: ${norm(r.reason)} Is the library's reading right, or how should the route go?`,
      options: ["keep the library's reading", "change the route as the answer says"],
      recommended: RECOMMENDED.departure,
      stage: "gaps",
    }));
  const all = [
    ...asked,
    ...detectGaps(model as any).map((q) => ({ ...q, stage: "gaps" })),
    ...departures,
  ];
  // Only unanswered questions are merged: a merged id an answer did not close (it named none of its options) is
  // asked on its own, or merged with another open one, next round.
  const open: Q[] = [];
  for (const { stage: _stage, ...q } of dedupe(
    all.filter((q) => !answered.has(q.id)),
    model,
  ))
    open.push(q);
  model.questions = open;
  await ctx.files.write("model/model.json", pretty(model));
  await ctx.files.write("model/questions.json", pretty({ questions: open }));
  ctx.variables.openQuestions = open.length;
  ctx.variables.omissions = omittedRoles(model as any); // States' own omissions: the table sends States back
  ctx.variables.omissionsBrief = omissionsBrief(ctx.variables.omissions);
  ctx.variables.analyseRounds = ctx.visit; // the analysis rounds so far, question rounds and States' redos alike
}

// The owner's form shows every open question, by id; a re-ask shows the trigger's note first.
export async function OwnerForm(ctx: Ctx) {
  const qs = list(parse(await ctx.files.read("model/questions.json"))?.questions);
  const model = parse(await ctx.files.read("model/model.json")) ?? {};
  const items = list(model.inventory?.items);
  // The source's words for what a question is about: an item, a state's items, a role's or a system's items.
  const quoteOf = (about: string): string => {
    const ids = [about];
    for (const x of [
      ...list(model.states?.states),
      ...list(model.cast?.roles),
      ...list(model.outside?.systems),
    ])
      if (String(x?.id ?? x?.name) === about) ids.push(...list(x?.from).map(String));
    const quotes = items.filter((it) => ids.includes(String(it?.id))).map((it) => `"${it.quote}"`);
    return quotes.join(" … ") || "(the source says nothing of it)";
  };
  const blocks = qs.map((q) =>
    [
      `- id: ${q.id}`,
      `  about: ${q.about}`,
      `  source: ${q.source && quoteOf(String(q.about)).startsWith("(") ? `"${q.source}"` : quoteOf(String(q.about))}`,
      `  question: ${q.question}`,
      ...(list(q.merged).length ? [`  also asked as: ${list(q.merged).join(", ")}`] : []),
      ...(list(q.options).length ? [`  options: ${list(q.options).join(" / ")}`] : []),
      `  if unanswered: assume ${q.recommended ?? list(q.options)[0] ?? "the formalizer's own reading of the source"}`,
    ].join("\n"),
  );
  const intro = ctx.variables.note ? `${ctx.variables.note}\n\n` : "";
  const shape =
    '{ "answers": "[{\\"id\\": \\"<id>\\", \\"answer\\": \\"<answer>\\", \\"kind\\": \\"fact\\"}]" }';
  ctx.form("answers", {
    message: [
      `${intro}${qs.length} open question(s) about the process being formalized.`,
      `Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.`,
      `Example value: ${shape}`,
      "",
      ...blocks,
    ].join("\n"),
  });
}

// One round's answers appended to model/answers.json; rounds counts the rounds (the state's visit: set, never raised).
// v1.1: the question's recommended choice (the source's own reading) beside its answer, so the Validate lint tells a
// stricter answer of states:condition:<State> from the source's reading.
const recommendedOf = (q: any) => {
  const r = q?.recommended ?? list(q?.options)[0];
  return r === undefined ? {} : { recommended: String(r) };
};
export async function Record(ctx: Ctx) {
  const person = ctx.variables.answerer === "person";
  const open = list(parse(await ctx.files.read("model/questions.json"))?.questions);
  const kindOf = (a: any) =>
    a?.kind === "fact" || a?.kind === "assume"
      ? a.kind
      : /^assume\b/i.test(String(a?.answer ?? ""))
        ? "assume"
        : "fact";
  let added: any[];
  if (person) {
    const given = ctx.variables.ownerDeclined ? [] : list(ctx.variables.formAnswers);
    added = open.map((q) => {
      const a = given.find((g) => String(g?.id) === String(q.id));
      if (a)
        return {
          id: String(q.id),
          question: String(q.question ?? ""),
          answer: String(a.answer),
          kind: kindOf(a),
          ...recommendedOf(q),
          round: ctx.visit,
          by: "expert",
        };
      const choice =
        q.recommended ?? list(q.options)[0] ?? "the formalizer's own reading of the source";
      return {
        id: String(q.id),
        question: String(q.question ?? ""),
        answer: `assume: ${choice}`,
        kind: "assume",
        reason: ctx.variables.ownerDeclined
          ? "the expert declined the form"
          : "the expert gave no answer",
        round: ctx.visit,
        by: "expert",
      };
    });
  } else {
    added = list(parse(await ctx.files.read("model/round-answers.json"))?.answers).map((a) => ({
      id: String(a.id),
      question: String(open.find((q) => String(q.id) === String(a.id))?.question ?? ""),
      answer: String(a.answer),
      kind: kindOf(a),
      ...recommendedOf(open.find((q) => String(q.id) === String(a.id))),
      ...(a.reason ? { reason: String(a.reason) } : {}),
      round: ctx.visit,
      by: "owner agent",
    }));
  }
  // A merged question's answer is also the answer of each question merged into it, when that question has no
  // options or the answer names one of them; otherwise it stays open and is asked next round (fz6/s3).
  for (const a of [...added]) {
    const q = open.find((o) => String(o.id) === a.id);
    for (const id of list(q?.merged)) {
      if (added.some((x) => x.id === String(id))) continue;
      const options = list(q?.mergedOptions?.[String(id)]);
      if (options.length && !namesOption(a.answer, options)) continue;
      added.push({ ...a, id: String(id), mergedWith: a.id });
    }
  }
  const old = list(parse(await ctx.files.read("model/answers.json"))).filter(
    (a) => a?.round !== ctx.visit,
  ); // a reload re-runs the visit
  const all = [...old, ...added];
  await ctx.files.write("model/answers.json", pretty(all));
  ctx.variables.rounds = ctx.visit;
  // The last round (new questions of the third analysis round): no analysis runs again, so the answers go into the
  // model Events and Chart read, and no question stays open.
  if (ctx.variables.lastRound === true) {
    const model = parse(await ctx.files.read("model/model.json")) ?? {};
    await ctx.files.write("model/model.json", pretty({ ...model, answers: all, questions: [] }));
    ctx.variables.lastAsked = true;
  }
}

// A rule's computed reads of shared data or files (`shared["s/" + id]`, `files[vars.path]`, `x in shared`): the engine
// cannot watch such a key, so they belong in a spawn or a write (entry), never in a rule's when, set or reason.
const LITERAL_INDEX = /^\s*"(?:[^"\\]|\\.)*"\s*$/;
function computedIndexes(expr: string): string[] {
  const out: string[] = [];
  for (const m of expr.matchAll(/\b(shared|files)\s*\[/g)) {
    let depth = 1;
    let i = (m.index ?? 0) + m[0].length;
    const from = i;
    for (; i < expr.length && depth; i++) {
      if (expr[i] === '"') {
        for (i++; i < expr.length && expr[i] !== '"'; i++) if (expr[i] === "\\") i++;
        continue;
      }
      if (expr[i] === "[") depth++;
      if (expr[i] === "]") depth--;
    }
    const index = expr.slice(from, i - 1);
    if (!LITERAL_INDEX.test(index)) out.push(`${m[1]}[${index}]`);
  }
  for (const m of expr.matchAll(/(\S)\s+in\s+shared\b/g)) if (m[1] !== '"') out.push(`… in shared`);
  return out;
}
function computedReadsOf(rule: any): string[] {
  const exprs = [
    ["when", rule?.when],
    ["reason", rule?.reason],
    ...Object.entries(rule?.set ?? {}).map(([k, v]) => [`set.${k}`, v]),
  ];
  return exprs.flatMap(([where, e]) =>
    typeof e === "string" ? computedIndexes(e).map((c) => `${where}: ${c}`) : [],
  );
}

// The leaves of a chart that can precede each leaf: the transitions of every composite, a composite target entered at
// its entry leaves, an exit ("") leaving to what follows the composite, followed transitively.
function leavesBefore(chart: any): Map<string, Set<string>> {
  const next = new Map<string, Set<string>>();
  const add = (a: string, b: string) => (next.get(a) ?? next.set(a, new Set()).get(a)!).add(b);
  const entries = (st: any): string[] => {
    const kids = list(st?.states);
    if (!kids.length) return [String(st?.key)];
    const first = list(st?.transitions)
      .filter((t: any) => t?.[0] === "")
      .map((t: any) => kids.find((k: any) => k?.key === t?.[2]))
      .filter(Boolean);
    return (first.length ? first : kids.slice(0, 1)).flatMap(entries);
  };
  const leavesOf = (st: any): string[] =>
    list(st?.states).length ? list(st.states).flatMap(leavesOf) : [String(st?.key)];
  const walk = (st: any, after: string[]) => {
    const kids = list(st?.states);
    for (const k of kids) {
      const outs = list(st?.transitions).filter((t: any) => t?.[0] === k?.key);
      const targets = outs.flatMap((t: any) =>
        t?.[2] === "" ? after : entries(kids.find((x: any) => x?.key === t?.[2]) ?? {}),
      );
      for (const from of leavesOf(k)) for (const to of targets) add(from, to);
      if (list(k?.states).length) walk(k, targets);
    }
  };
  walk(chart, []);
  const before = new Map<string, Set<string>>();
  for (const from of next.keys()) {
    const seen = new Set<string>();
    const todo = [...(next.get(from) ?? [])];
    while (todo.length) {
      const x = todo.pop()!;
      if (seen.has(x)) continue;
      seen.add(x);
      todo.push(...(next.get(x) ?? []));
    }
    for (const x of seen)
      if (x !== from) (before.get(x) ?? before.set(x, new Set()).get(x)!).add(from);
  }
  return before;
}

// The variables an agent prompt reads (fz6, hierarchy): every backticked name in a sentence naming `read_data`, and
// every `vars.<name>`. ChartTexts keeps those that are the instance's variables and not the state's own outputs; the
// trigger refuses one that neither the state nor an ancestor declares as an input (the prompt would show no value).
function promptReads(text: string): string[] {
  const out = new Set<string>();
  for (const sentence of text.split(/(?<=[.!?:])\s+|\n\s*\n/))
    if (/`read_data`/.test(sentence))
      for (const m of sentence.matchAll(/`([A-Za-z_][A-Za-z0-9_]*)`/g)) out.add(m[1]);
  for (const m of text.matchAll(/\bvars\.([A-Za-z_][A-Za-z0-9_]*)/g)) out.add(m[1]);
  for (const tool of ["read_data", "Read", "Write", "Bash", "Skill", "Edit"]) out.delete(tool);
  return [...out];
}

// --- fz8 (top-down): Slice cuts each phase's part for its Detail child; Merge assembles the fragments (lib/merge.ts).

// The phases to detail this round: those a send-back names (detailRedo, with each one's reason), else those a later
// stage's reason names by their states (a chart fault, a Verify send-back), else every phase. Each item carries the
// files its child works from: the plan, its context, its source lines, its slice of the model with the seeded
// declines, and on a redo its last fragment (shared phases/<id>.json), so it edits what it wrote.
export async function Slice(ctx: Ctx) {
  const plan = parse(await ctx.files.read("model/plan.json"));
  const model = parse(await ctx.files.read("model/model.json"));
  const lines = (await ctx.files.read("source.lines.md")) ?? "";
  const phases = phasesOf(plan);
  const ids = phases.map((p) => p.id);
  const redo = list(ctx.variables.detailRedo)
    .map(String)
    .filter((id) => ids.includes(id));
  const reasons: Record<string, string> = ctx.variables.detailReasons ?? {};
  const later = norm(ctx.enteredReason ?? ctx.previousReason);
  const named = redo.length
    ? redo
    : later
      ? phasesNamed(later, ctx.variables.stateToPhase ?? {}).filter((id) => ids.includes(id))
      : [];
  const fresh = !(await ctx.shared.read(`phases/${ids[0]}.json`));
  const chosen = new Set(fresh || !named.length ? ids : named);
  const items: any[] = [];
  for (const p of phases) {
    const slice = modelSlice(model, plan, p.id);
    const files: Record<string, string> = {
      "plan.json": pretty(plan),
      "context.json": pretty(contextOf(plan, p.id)),
      "source.md": phases.length === 1 ? lines : excerpt(lines, list(p.sourceLines)),
      "model/model.json": pretty(slice),
    };
    const seeds = seededDeclines(slice);
    if (seeds.length) files["events.seed.json"] = pretty({ events: seeds });
    const last = parse((await ctx.shared.read(`phases/${p.id}.json`))?.content);
    // Under previous/: the child writes its fragment afresh (a first visit must change each required output).
    if (chosen.has(p.id) && last?.files)
      for (const [path, text] of Object.entries(last.files))
        files[`previous/${path}`] = String(text);
    // v1.1 (v1/s2: rounds 3 and 4 of Detail got the first send-back's residue reason, not the Paths or Verify
    // diagnosis): a phase's own reason only from this round's send-back (detailRedo), else the later stage's.
    const own = redo.length ? reasons[p.id] : undefined;
    items.push({
      id: p.id,
      redo: chosen.has(p.id),
      reason: chosen.has(p.id) ? String(own ?? later ?? "") : "",
      files,
    });
  }
  ctx.variables.phaseItems = items;
  ctx.variables.detailRedo = [];
  ctx.variables.detailReasons = {};
}

// The library from the plan and every phase's last fragment: the charts, manifests and prompts under out/processes
// (stale process folders removed), model/events.json and out/logs/residue.json from the phases' rows, the seams and
// each state's phase in out/logs/merge.json, the charts' texts in out/logs/chart-texts.json.
export async function Merge(ctx: Ctx) {
  const plan = parse(await ctx.files.read("model/plan.json"));
  const model = parse(await ctx.files.read("model/model.json"));
  const fragments: Record<string, any> = {};
  for (const p of phasesOf(plan))
    fragments[p.id] = parse((await ctx.shared.read(`phases/${p.id}.json`))?.content);
  const before = list(ctx.variables.processes).map(String);
  const merged = mergeLibrary(plan, fragments, model);
  for (const s of stageSeams(plan, fragments)) merged.seams.push(s);
  for (const [path, text] of Object.entries(merged.files)) await ctx.files.write(path, text);
  await removeStale(ctx, before, merged.processes);
  ctx.variables.processes = merged.processes;
  // The items' files were the children's; keep the list lean for the rest of the run (and every agent shown it).
  ctx.variables.phaseItems = list(ctx.variables.phaseItems).map(
    ({ files: _files, ...rest }: any) => rest,
  );
  ctx.variables.stateToPhase = merged.stateToPhase;
  // v1.1: the advisory checks each phase contests (its fragment's contested.json), for Validate's triage.
  const contested = Object.entries(fragments).flatMap(([id, f]) =>
    list(parse(f?.files?.["contested.json"])?.contested).map((c: any) => ({
      phase: id,
      check: norm(c?.check),
      reason: norm(c?.reason),
    })),
  );
  if (contested.length || (await ctx.files.read("out/logs/contested.json")) !== undefined)
    await ctx.files.write("out/logs/contested.json", pretty({ contested }));
  await ctx.files.write(
    "out/logs/merge.json",
    pretty({
      seams: merged.seams,
      stateToPhase: merged.stateToPhase,
      notes: merged.notes,
      declaredCells: merged.declaredCells ?? [],
      phases: phasesOf(plan).map((p) => ({ id: p.id, round: fragments[p.id]?.round ?? null })),
    }),
  );
  await chartTexts(ctx);
  // v1.1 (static verification): the library's digest, which Verify compares two send-backs by.
  ctx.variables.libraryDigest = await libraryDigest(ctx, []);
  ctx.variables.mergeCheck = mergeCheck(
    await view(ctx, ["out/logs/merge.json", "model/plan.json"]),
  );
}

// The texts and tables of the charts for the chart's check (ChartTexts' trigger cannot read a file at a computed path):
// every state key, every leaf's event texts and every state's outcome, the parameters with a default, and per leaf
// what the table check needs (its table, agent block, outputs, rounds, spawns, asks, prompt), per process of processes;
// and out/logs/residue.json as read. Report reads it too: the charts' keys without the charts.
async function chartTexts(ctx: Ctx) {
  const states: { proc: string; state: string }[] = [];
  const events: { proc: string; state: string; event: string; text: string }[] = [];
  const outcomes: { proc: string; state: string; text: string }[] = [];
  const parameters: { proc: string; name: string; default: unknown }[] = [];
  const leaves: any[] = [];
  const composites: {
    proc: string;
    state: string;
    top: boolean;
    description: boolean;
    outcome: boolean;
    outputs?: boolean;
    children?: number;
    exits?: string[];
    uncontracted?: string[];
  }[] = [];
  // fz7 (tiers): every state whose agent block pins a vendor's model (agent.model); the lint refuses them all.
  const models: { proc: string; state: string; model: string }[] = [];
  const unreadable: string[] = [];
  // fz8 (fz6/s5: a child's agents saw descriptions, not the subject): what each spawn gives its child, and per process
  // its parameters (required ones) and its root's declared inputs.
  const spawned: { proc: string; state: string; process: string; given: string[] }[] = [];
  const procs: {
    proc: string;
    params: string[];
    required: string[];
    rootInputs: string[];
    exports: boolean;
  }[] = [];
  // For the set-unread lint: every rule's set target, and per process what reads variables (each piece an
  // expression or text, a set's own value marked with its target so a counter's self-read does not count).
  const sets: { proc: string; state: string; event: string; target: string }[] = [];
  const reads: { proc: string; text: string; of?: string }[] = [];
  for (const proc of list(ctx.variables.processes).map(String)) {
    const chart = parse(await ctx.files.read(`out/processes/${proc}/process.fsm.json`));
    if (!chart) {
      unreadable.push(`out/processes/${proc}/process.fsm.json`);
      continue;
    }
    const found: any[] = [];
    const read = (t: unknown, of?: string) => {
      if (t !== undefined && t !== null && String(t).trim())
        reads.push({
          proc,
          text: typeof t === "string" ? t : JSON.stringify(t),
          ...(of ? { of } : {}),
        });
    };
    const walk = (
      st: any,
      top: boolean,
      inherited: string[] = [],
      above: { tier?: string; effort?: string } = {},
    ) => {
      states.push({ proc, state: String(st?.key) });
      const declared = [
        ...inherited,
        ...list(st?.inputs?.variables).map((v: any) => String(v?.name)),
      ];
      // fz7 (tiers): the tier and effort that apply, the nearest agent block setting each winning (the engine's rule).
      const own = st?.agent && typeof st.agent === "object" ? st.agent : {};
      if (own.model !== undefined)
        models.push({ proc, state: String(st?.key), model: String(own.model) });
      const applies = {
        ...above,
        ...(own.tier !== undefined ? { tier: String(own.tier) } : {}),
        ...(own.effort !== undefined ? { effort: String(own.effort) } : {}),
      };
      // fz6 (hierarchy): a composite (the root too) says what its states do together and what they leave true.
      if (top || list(st?.states).length)
        composites.push({
          proc,
          state: String(st?.key),
          top,
          description: !!norm(st?.description),
          outcome: !!norm(st?.outcome),
          outputs: list(st?.outputs?.variables).length + list(st?.outputs?.files).length > 0,
          children: list(st?.states).length,
        });
      if (st?.spawn)
        spawned.push({
          proc,
          state: String(st?.key),
          process: String(st.spawn.process ?? ""),
          given: Object.keys(st.spawn.parameters ?? {}),
        });
      for (const v of [...list(st?.inputs?.variables), ...list(st?.outputs?.variables)])
        known.add(String(v?.name));
      for (const r of Array.isArray(st?.events) ? st.events : [])
        for (const t of Object.keys(r?.set ?? {})) known.add(t);
      if (st?.spawn?.into) known.add(String(st.spawn.into));
      if (st?.outcome) outcomes.push({ proc, state: String(st.key), text: String(st.outcome) });
      read(st?.outcome);
      for (const v of list(st?.inputs?.variables)) read(`vars.${v?.name}`); // an input (an agent's prompt input, a handler's)
      // fz8 (small fixes, fz7/s1): a variable the root or a composite declares in its outputs is read by whoever
      // uses that region's result (the run's caller, a later phase), so a set of it is no unread set. A leaf's own
      // outputs say only what it writes, and do not count.
      if (top || list(st?.states).length)
        for (const v of list(st?.outputs?.variables)) read(`vars.${v?.name}`);
      for (const r of Array.isArray(st?.events) ? st.events : []) {
        read(r?.when);
        read(r?.reason);
        for (const [target, expr] of Object.entries(r?.set ?? {})) {
          sets.push({ proc, state: String(st.key), event: String(r?.event ?? ""), target });
          read(expr, target);
        }
      }
      for (const ask of Object.values(st?.asks ?? {}) as any[]) {
        read(ask?.message);
        for (const f of Object.values(ask?.schema?.properties ?? {}) as any[]) read(f?.description);
        for (const e of Object.values(ask?.defaults ?? {})) read(e);
      }
      for (const w of list(st?.write)) for (const k of ["path", "content", "when"]) read(w?.[k]);
      if (st?.spawn)
        for (const e of [
          st.spawn.forEach,
          st.spawn.key,
          st.spawn.skipIf,
          ...Object.values(st.spawn.parameters ?? {}),
        ])
          read(e);
      // An events table is a list of rules (the event's text: its first rule's description); else a map { event: text }.
      if (Array.isArray(st?.events)) {
        const seen = new Set<string>();
        for (const r of st.events) {
          const event = String(r?.event ?? "");
          if (!event || seen.has(event)) continue;
          seen.add(event);
          const text = st.events.find(
            (x: any) => x?.event === event && x?.description,
          )?.description;
          events.push({ proc, state: String(st.key), event, text: String(text ?? "") });
        }
      } else
        for (const [event, v] of Object.entries(st?.events ?? {}))
          events.push({
            proc,
            state: String(st.key),
            event,
            text: typeof v === "string" ? v : String((v as any)?.description ?? ""),
          });
      const children = list(st?.states);
      if (!top && !children.length)
        found.push({
          proc,
          state: String(st?.key),
          table: Array.isArray(st?.events)
            ? st.events.map((r: any) => ({
                event: r?.event,
                when: r?.when,
                description: r?.description,
                ...(r?.message ? { message: String(r.message) } : {}),
                computed: computedReadsOf(r),
              }))
            : null,
          agent: !!st?.agent,
          ...(st?.agent ? { tier: applies.tier ?? null, effort: applies.effort ?? null } : {}),
          outputs: list(st?.outputs?.variables).map((v: any) => ({
            name: String(v?.name),
            schema: v?.schema !== undefined,
            required: v?.required !== false,
          })),
          fileOutputs: list(st?.outputs?.files).map((f: any) => ({
            path: String(f?.path),
            required: f?.required !== false,
          })),
          rounds: st?.rounds ?? null,
          spawns: list(st?.spawns).map(String),
          spawn: !!st?.spawn,
          writes: list(st?.write).length,
          asks: Object.keys(st?.asks ?? {}),
          // fz7: the form fields its defaults pre-fill from a variable as it stands (`vars.<name>`), for the lint of a
          // rule comparing the answer with what the form showed (an invented "must differ").
          prefilled: Object.entries(st?.asks ?? {}).flatMap(([ask, a]: [string, any]) =>
            Object.entries(a?.defaults ?? {}).flatMap(([field, expr]) => {
              const m = /^\s*vars\.([A-Za-z_][A-Za-z0-9_]*)\s*$/.exec(String(expr));
              return m ? [{ ask, field, var: m[1] }] : [];
            }),
          ),
          inputs: declared, // its own input variables and those its ancestors declare (the prompt shows them all)
          ownOutputs: list(st?.outputs?.variables).map((v: any) => String(v?.name)),
        });
      children.forEach((c) => walk(c, false, declared, applies));
    };
    const known = new Set<string>(); // the instance's variables: the parameters, and every variable the chart declares or sets
    const manifest = parse(await ctx.files.read(`out/processes/${proc}/process.json`));
    for (const name of Object.keys(manifest?.parameters?.properties ?? {})) known.add(name);
    walk(chart, true);
    procs.push({
      proc,
      params: Object.keys(manifest?.parameters?.properties ?? {}),
      required: list(manifest?.parameters?.required).map(String),
      rootInputs: list(chart?.inputs?.variables).map((v: any) => String(v?.name)),
      exports: list(manifest?.exports?.shared).length > 0,
    });
    // v1.1 (v1/s2: PageBackup required event, which PageOnCall before it had set): the leaves that can come before
    // each leaf on some route (its incoming routes), for the required-output lint.
    const before = leavesBefore(chart);
    for (const leaf of found) leaf.before = [...(before.get(String(leaf.state)) ?? [])];
    for (const leaf of found) {
      if (leaf.agent) {
        const text = await ctx.files.read(`out/processes/${proc}/prompts/${leaf.state}.md`);
        leaf.prompt = text !== undefined;
        leaf.reads =
          text === undefined
            ? []
            : promptReads(text).filter((n) => known.has(n) && !leaf.ownOutputs.includes(n));
      }
      leaves.push(leaf);
    }
    for (const [name, schema] of Object.entries(manifest?.parameters?.properties ?? {}))
      if ((schema as any)?.default !== undefined)
        parameters.push({ proc, name, default: (schema as any).default });
  }
  const residueText = await ctx.files.read("out/logs/residue.json");
  const residue = residueText === undefined ? null : (parse(residueText) ?? { unreadable: true });
  await ctx.files.write(
    "out/logs/chart-texts.json",
    pretty({
      states,
      events,
      outcomes,
      parameters,
      leaves,
      composites,
      models,
      sets,
      reads,
      spawned,
      procs,
      residue,
      unreadable,
    }),
  );
}

// The files a build child works from, as a map: the source, the model, the charts (and their prompts), the residue,
// and what earlier rounds wrote (no out/logs/ file but the residue: a child writes its logs afresh).
// v1.1 (static verification): the hand cases' writer gets the source, the model, the charts, the static check's
// output and the hand cases so far; no stand-in player, no paths.
async function buildFiles(ctx: Ctx) {
  const files: Record<string, string> = {};
  const add = async (p: string) => {
    const t = await ctx.files.read(p);
    if (t !== undefined) files[p] = t;
  };
  for (const p of [
    "source.md",
    "model/model.json",
    "out/logs/check/static.txt",
    "out/processes/cases.json",
  ])
    await add(p);
  for (const n of list(ctx.variables.processes)) {
    await add(`out/processes/${n}/process.fsm.json`);
    await add(`out/processes/${n}/process.json`);
  }
  return files;
}
// v1.1 (static verification, the owner's rule: with deterministic transitions, reachability and triggers are proved
// from the definitions, with no agent-written end-to-end path): Build runs only when Verify finds a rule the static
// check could not prove (a cross-field rule), and starts the Paths child as the writer of its hand cases.
export async function Build(ctx: Ctx) {
  const reason = ctx.previousReason ?? ctx.enteredReason ?? "";
  const key = `paths-r${ctx.visit}`;
  ctx.spawn(key, {
    process: "Paths",
    // keepDir, a host folder the writer mirrors its file into as it works, so a timeout keeps it (Salvage copies it
    // back); writeDeadline, the caller's deadline for the writer (the path paths-timeout).
    parameters: {
      files: await buildFiles(ctx),
      reason,
      fsmCli: ctx.variables.fsmCli,
      skillDir: ctx.variables.skillDir,
      round: ctx.visit,
      keepDir: `${String(ctx.variables.target ?? ".").replace(/\/+$/, "")}/.formalize/${key}`,
      ...(typeof ctx.variables.pathsDeadline === "number"
        ? { writeDeadline: ctx.variables.pathsDeadline }
        : {}),
    },
  });
  ctx.variables.buildPending = [key];
}

async function removeStale(ctx: Ctx, before: string[], now: string[]) {
  const kept = new Set(now);
  for (const p of before)
    if (!kept.has(p) && /^out\/(?!logs\/)/.test(p) && !p.includes("..")) await ctx.files.remove(p);
}
// What Verify compares two send-backs by: the library and its hand cases as out/ holds them (charts, manifests,
// prompts, cases.json). The same send-back over the same library twice means the stage sent back changed nothing:
// Verify ends the run unverified rather than spend another round on it.
async function libraryDigest(ctx: Ctx, files: string[]): Promise<string> {
  const names = [
    ...new Set([
      ...files,
      "out/processes/cases.json",
      ...list(ctx.variables.processes).flatMap((n) => [
        `out/processes/${n}/process.fsm.json`,
        `out/processes/${n}/process.json`,
      ]),
    ]),
  ].sort();
  let h = 0x811c9dc5;
  for (const p of names)
    for (const c of `${p}\n${(await ctx.files.read(p)) ?? ""}\n`)
      h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, "0");
}
// The hand cases into out/ (the writer publishes out/processes/cases.json alone).
export async function Assemble(ctx: Ctx) {
  const written: string[] = [];
  const files = parse((await ctx.shared.read("build/paths.json"))?.content)?.files ?? {};
  for (const [p, t] of Object.entries(files)) {
    if (p !== "out/processes/cases.json") continue;
    await ctx.files.write(p, String(t));
    written.push(p);
  }
  ctx.variables.pathFiles = [
    ...new Set([...list(ctx.variables.pathFiles).map(String), ...written]),
  ];
  ctx.variables.libraryDigest = await libraryDigest(ctx, written);
}

// Check ran out of time (its 30-minute timeout, or the caller's checkDeadline): the summary so far is kept, its first
// line naming the timeout, so Report exports the work and RESULT.md says why it is unverified.
export async function CheckTimedOut(ctx: Ctx) {
  const reason = String(ctx.enteredReason ?? ctx.previousReason ?? "the check ran out of time");
  const line = `CHECK TIMED OUT (${reason})`;
  const summary = (await ctx.files.read("out/logs/check/summary.txt")) ?? "";
  await ctx.files.write("out/logs/check/summary.txt", `${line}\n${summary}`);
  ctx.variables.checkTimedOut = reason;
  ctx.variables.verified = false;
}

// What the library holds and what its paths take, for Report: table leaves and rules and the uses of the table
// features (${} in form texts, spawn, write) per process, and the state:event pairs of every passing path's trace
// (written by the check beside each path's log, kept as Verify's outputs). A passing path with no trace is named in
// untraced: the coverage would be wrong, so the trigger fails the run (fz4/s1 finding 1: an empty coverage.json).
// v1.1 (fz8/s3: WritePaths timed out and the run ended with nothing exported): a stage that fails (a check bound, a
// child's failure, a timeout, an agent failure) no longer ends the run. Its state records the failure as CheckTimedOut
// records the check's timeout: the summary's first line names it, stageFailures lists it for RESULT.md, verified is
// false, and the run goes on to Measure and Report, which export the work so far unverified. (Intake, Inventory and
// Model end the run as before: no library exists yet to export.)
async function stageFailed(ctx: Ctx, stage: string) {
  const reason =
    norm(ctx.enteredReason ?? ctx.previousReason ?? "") ||
    "no reason given (a timeout or an engine failure)";
  const line = `STAGE FAILED (${stage}: ${reason.slice(0, 600)})`;
  const summary = (await ctx.files.read("out/logs/check/summary.txt")) ?? "";
  await ctx.files.write("out/logs/check/summary.txt", `${line}\n${summary}`);
  // The files Report reads that a stage failing before them never wrote, written empty (no library, no coverage).
  const empty: Record<string, unknown> = {
    "model/events.json": { events: [] },
    "out/logs/chart-texts.json": { events: [], leaves: [], parameters: [] },
    "out/logs/residue.json": { states: [] },
  };
  if (stage === "Measure")
    Object.assign(empty, {
      "out/logs/coverage.json": {
        static: null,
        line: "",
        smoke: "",
        paths: "",
        errors: 0,
        warnings: 0,
        events: 0,
        agentStates: [],
      },
      "out/logs/size.json": { processes: {}, tableLeaves: 0, rules: 0 },
    });
  for (const [p, v] of Object.entries(empty))
    if ((await ctx.files.read(p)) === undefined) await ctx.files.write(p, pretty(v));
  ctx.variables.stageFailures = [
    ...list(ctx.variables.stageFailures),
    { stage, reason: reason.slice(0, 600) },
  ];
  ctx.variables.verified = false;
}
export const DrawFailed = (ctx: Ctx) => stageFailed(ctx, "Draw");
export const BuildFailed = (ctx: Ctx) => stageFailed(ctx, "Build");
export const ProveFailed = (ctx: Ctx) => stageFailed(ctx, "Prove");
export const MeasureFailed = (ctx: Ctx) => stageFailed(ctx, "Measure");
export async function Measure(ctx: Ctx) {
  const size: Record<string, any> = {};
  const declared = new Set<string>();
  const agents: string[] = [];
  for (const n of list(ctx.variables.processes).map(String)) {
    // v1 final (tables only): no code lines to count; a leaf without a table is counted (the validator refuses it).
    const s = {
      tableLeaves: 0,
      untabledLeaves: 0,
      rules: 0,
      interpolations: 0,
      spawns: 0,
      writes: 0,
      byTier: {} as Record<string, number>,
      byEffort: {} as Record<string, number>,
    };
    const chart = parse(await ctx.files.read(`out/processes/${n}/process.fsm.json`));
    // fz7 (tiers): the agent states by the tier and the effort that apply (nearest agent block; "none" when unset).
    const walk = (st: any, top: boolean, above: { tier?: string; effort?: string } = {}) => {
      const children = list(st?.states);
      const own = st?.agent && typeof st.agent === "object" ? st.agent : {};
      const applies = {
        ...above,
        ...(own.tier !== undefined ? { tier: String(own.tier) } : {}),
        ...(own.effort !== undefined ? { effort: String(own.effort) } : {}),
      };
      if (!top && !children.length) {
        if (Array.isArray(st?.events)) {
          s.tableLeaves++;
          s.rules += st.events.length;
        } else s.untabledLeaves++;
        // ${} in an ask's message and its fields' descriptions ($${ is a literal); a spawn; each write entry.
        for (const ask of Object.values(st?.asks ?? {}) as any[]) {
          const texts = [
            ask?.message,
            ...Object.values(ask?.schema?.properties ?? {}).map((f: any) => f?.description),
          ];
          for (const t of texts)
            s.interpolations += (String(t ?? "").match(/(?<!\$)\$\{/g) ?? []).length;
        }
        if (st?.spawn) s.spawns++;
        s.writes += list(st?.write).length;
        if (st?.agent) {
          agents.push(`${n}/${st.key}`);
          const tier = own.model !== undefined ? "model" : (applies.tier ?? "none");
          s.byTier[tier] = (s.byTier[tier] ?? 0) + 1;
          s.byEffort[applies.effort ?? "none"] = (s.byEffort[applies.effort ?? "none"] ?? 0) + 1;
        }
        const evs = Array.isArray(st?.events)
          ? st.events.map((r: any) => r?.event)
          : Object.keys(st?.events ?? {});
        for (const e of evs) declared.add(`${n}/${st.key}:${e}`);
      }
      children.forEach((c) => walk(c, false, applies));
    };
    if (chart) walk(chart, true);
    size[n] = s;
  }
  const sum = (k: string) => Object.values(size).reduce((n: number, s: any) => n + s[k], 0);
  await ctx.files.write(
    "out/logs/size.json",
    pretty({
      processes: size,
      tableLeaves: sum("tableLeaves"),
      rules: sum("rules"),
      interpolations: sum("interpolations"),
      spawns: sum("spawns"),
      writes: sum("writes"),
    }),
  );
  // v1.1 (static verification): what the static check proved (its counts and findings, static.json) and the smoke
  // path's line; no path trace any more.
  const summary = (await ctx.files.read("out/logs/check/summary.txt")) ?? "";
  const line = /^static: .*$/m.exec(summary)?.[0] ?? "";
  const count = (re: RegExp) => Number(re.exec(line)?.[1] ?? 0);
  await ctx.files.write(
    "out/logs/coverage.json",
    pretty({
      static: line
        ? {
            reached: /(\d+\/\d+) states reached/.exec(line)?.[1] ?? "",
            ends: count(/(\d+) ends witnessed/),
            cases: count(/(\d+) cases/),
            reads: count(/(\d+) reads checked/),
          }
        : null,
      line,
      smoke: /^smoke: .*$/m.exec(summary)?.[0] ?? "",
      // v1.2: check.sh --static --paths' line (the generated paths, one per reachable end, branch and person loop).
      paths: /^paths: .*$/m.exec(summary)?.[0] ?? "",
      errors: count(/(\d+) error\(s\)/),
      warnings: count(/(\d+) warning\(s\)/),
      events: [...declared].length,
      agentStates: agents,
    }),
  );
  ctx.variables.measured = true;
}

// --- The check leaves: each reads what its check needs and leaves the facts its table decides on.

/** The check's view of the data: the files and shared files named, read once, and the variables. */
async function view(ctx: Ctx, files: string[], shared: string[] = []) {
  const got = new Map<string, string | undefined>();
  for (const p of files) got.set(`file:/${p}`, await ctx.files.read(p));
  for (const p of shared) got.set(`shared:/${p}`, (await ctx.shared.read(p))?.content);
  return { get: (k: string) => (k.startsWith("var:") ? ctx.variables[k.slice(4)] : got.get(k)) };
}
export async function CheckInventory(ctx: Ctx) {
  ctx.variables.inventoryCheck = inventoryCheck(
    await view(ctx, ["source.md", "model/inventory.json"]),
  );
}
export async function CheckAnswers(ctx: Ctx) {
  ctx.variables.answersCheck = answersCheck(
    await view(ctx, ["model/questions.json", "model/round-answers.json"]),
  );
}
// The owner's form answer (OwnerForm's table keeps it as formRaw), read against the open questions.
export async function ReadAnswers(ctx: Ctx) {
  ctx.variables.formRead = readAnswers(
    String(ctx.variables.formRaw ?? ""),
    await ctx.files.read("model/questions.json"),
  );
}
export async function CheckPlan(ctx: Ctx) {
  ctx.variables.planCheck = planCheck(await view(ctx, ["model/plan.json", "model/model.json"]));
}
// The merged library's check; the advisory problems it records go to advisories at once (every event keeps them).
const LIBRARY_FILES = [
  "out/logs/validate.txt",
  "out/logs/layers.txt",
  "out/logs/residue.json",
  "out/logs/chart-texts.json",
  "out/logs/contested.json",
  "model/model.json",
  "model/events.json",
  "model/plan.json",
  "model/answers.json",
];
export async function CheckLibrary(ctx: Ctx) {
  const { advisories, ...facts } = libraryCheck(await view(ctx, LIBRARY_FILES));
  if (advisories) ctx.variables.advisories = advisories;
  ctx.variables.libraryCheck = facts;
}
export async function CheckReview(ctx: Ctx) {
  ctx.variables.reviewCheck = reviewCheck(
    await view(ctx, ["model/gap-review.json", "model/plan.json"]),
  );
}
export async function ReadPaths(ctx: Ctx) {
  ctx.variables.pathsResult = pathsResult(await view(ctx, [], ["build/paths.json"]));
}
// Verify: the final check's summary read; what stays unproved goes to advisories when nothing is sent back.
export async function Verify(ctx: Ctx) {
  const { advisories, ...facts } = verifyCheck(await view(ctx, ["out/logs/check/summary.txt"]));
  if (advisories) ctx.variables.advisories = advisories;
  ctx.variables.verifyCheck = facts;
}
const REPORT_FILES = [
  "out/MAPPING.md",
  "out/RESULT.md",
  "out/logs/mapping.txt",
  "out/logs/check/summary.txt",
  "model/model.json",
  "model/answers.json",
];
export async function CheckReport(ctx: Ctx) {
  ctx.variables.reportCheck = reportCheck(await view(ctx, REPORT_FILES));
}
