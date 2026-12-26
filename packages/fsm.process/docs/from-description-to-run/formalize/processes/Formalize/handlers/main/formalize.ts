// Formalize's handlers. Handlers run on every visit and after a reload: set values, never increment; write only through ctx.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  enteredReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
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
  await ctx.files.write("source.lines.md", `${lines.map((l, i) => `${String(i + 1).padStart(width)}| ${l}`).join("\n")}\n`);
}

// The four analyses at once: one child per kind, under a key per kind and round (the state's visit).
export async function Analyse(ctx: Ctx) {
  const parameters = {
    sourceText: (await ctx.files.read("source.md")) ?? "",
    inventory: (await ctx.files.read("model/inventory.json")) ?? "{}",
    answers: (await ctx.files.read("model/answers.json")) ?? "[]",
    round: ctx.visit,
  };
  const keys: string[] = [];
  for (const [kind, process] of ANALYSES) {
    keys.push(`${kind}-r${ctx.visit}`);
    ctx.spawn(keys[keys.length - 1], { process, parameters });
  }
  ctx.variables.pending = keys;
}

// --- Gaps: merge, then detect what is missing. Every gap is a question with a stable id, so an answer drops it.

type Q = { id: string; about: string; question: string; options?: string[]; recommended?: string };

// The formalizer's own choice for a gap nobody answers (an expert's omission, a declined form).
const RECOMMENDED: Record<string, string> = {
  "no-role": "the role the step's own wording names",
  "idle-role": "the role takes no part in the run: drop it",
  "one-way": "otherwise the work ends at the source's non-success end",
  "no-condition": "the value and threshold the source's sentence names",
  unbounded: "at most three rounds, then the work ends as failed its check",
  "unreached-end": "the last state before it in the source's order leads there",
  "dead-end": "the state leads to the source's non-success end",
  unproduced: "a start parameter",
  "unowned-write": "the step whose sentence names the change takes it",
  "no-decline": "a decline ends the work at the source's non-success end",
  conflict: "the more specific rule wins",
};

function detectGaps(m: { cast: any; data: any; outside: any; states: any }): Q[] {
  const qs: Q[] = [];
  const states = list(m.states?.states);
  const ends = list(m.states?.ends).map((e) => String(e?.name));
  const roles = list(m.cast?.roles);
  const roleParts = (r: unknown) => String(r ?? "").split(/\s*\/\s*/).map((s) => s.trim().toLowerCase()).filter(Boolean);
  const stateRoles = new Set(states.flatMap((s) => roleParts(s.role)));
  const ids = new Set(states.map((s) => String(s.id)));
  for (const s of states) {
    if (["person", "agent", "wait", "rest", "perItem", "parallel"].includes(s.kind) && !roleParts(s.role).length)
      qs.push({ id: `gap:no-role:${s.id}`, about: s.id, question: `Who does "${s.description ?? s.id}"?` });
  }
  for (const r of roles) {
    if (r?.outOfRun || r?.starts) continue;
    if (!roleParts(r?.name).some((p) => stateRoles.has(p)))
      qs.push({ id: `gap:idle-role:${r?.name}`, about: String(r?.name), question: `What does ${r?.name} do in the run? No state names this role.` });
  }
  for (const s of states.filter((s) => s.kind === "decision")) {
    if (list(s.next).length < 2) qs.push({ id: `gap:one-way:${s.id}`, about: s.id, question: `What happens otherwise at "${s.description ?? s.id}"? It has fewer than two ways out.` });
    if (!String(s.reads ?? "").trim()) qs.push({ id: `gap:no-condition:${s.id}`, about: s.id, question: `What does "${s.description ?? s.id}" decide on: which value, which threshold?` });
  }
  for (const l of list(m.states?.loops)) {
    const bound = Number(l?.bound);
    if (!(Number.isInteger(bound) && bound > 0))
      qs.push({ id: `gap:unbounded:${l?.item ?? l?.from}`, about: String(l?.item ?? l?.from), question: `How many times may the work go back from ${l?.from} to ${l?.back}?` });
  }
  for (const e of ends) {
    if (!states.some((s) => list(s.next).some((n) => String(n?.to) === e)))
      qs.push({ id: `gap:unreached-end:${e}`, about: e, question: `Which step ends the work as "${e}"? No state leads there.` });
  }
  // a state with no way to an end
  const reach = new Set<string>(ends);
  for (let changed = true; changed; ) {
    changed = false;
    for (const s of states) if (!reach.has(String(s.id)) && list(s.next).some((n) => reach.has(String(n?.to)))) { reach.add(String(s.id)); changed = true; }
  }
  for (const s of states) if (!reach.has(String(s.id))) qs.push({ id: `gap:dead-end:${s.id}`, about: s.id, question: `How does the work end after "${s.description ?? s.id}"? No way leads from it to an end.` });
  const params = new Set(list(m.data?.parameters).map((p) => String(p?.name)));
  for (const x of [...list(m.data?.variables), ...list(m.data?.files)]) {
    const name = String(x?.name ?? x?.path ?? "");
    if (list(x?.usedBy).length && !list(x?.producedBy).length && !params.has(name))
      qs.push({ id: `gap:unproduced:${name}`, about: name, question: `Where does ${name} come from? A step uses it and none produces it.` });
  }
  for (const sys of list(m.outside?.systems))
    for (const a of list(sys?.actions)) {
      if (!a?.writes) continue;
      const step = String(a?.step ?? "");
      if (!states.some((s) => String(s.id) === step || list(s.from).map(String).includes(step)))
        qs.push({ id: `gap:unowned-write:${sys?.name}:${a?.name}`, about: String(sys?.name), question: `Which step does "${a?.name}" in ${sys?.name}? No state takes it.` });
    }
  for (const s of states.filter((s) => s.kind === "person"))
    if (!list(s.next).some((n) => /declin/i.test(String(n?.when ?? ""))))
      qs.push({ id: `gap:no-decline:${s.id}`, about: s.id, question: `What happens when the ${s.role ?? "person"} declines "${s.description ?? s.id}"?` });
  for (const c of list(m.states?.conflicts))
    qs.push({ id: `gap:conflict:${list(c?.items).join("+")}`, about: list(c?.items).join(", "), question: `Which rule wins: ${c?.note ?? list(c?.items).join(" or ")}?` });
  for (const q of qs) q.recommended ??= RECOMMENDED[q.id.split(":")[1] ?? ""];
  return qs.filter((q) => !ids.has(q.id)); // never a state's own id
}

export async function Gaps(ctx: Ctx) {
  const shared = async (kind: string) => parse((await ctx.shared.read(`model/${kind}.json`))?.content) ?? {};
  const inventory = parse(await ctx.files.read("model/inventory.json")) ?? {};
  const answers = list(parse(await ctx.files.read("model/answers.json")));
  const model: Record<string, any> = { inventory };
  for (const [kind] of ANALYSES) {
    model[kind] = await shared(kind);
    await ctx.files.write(`model/${kind}.json`, pretty(model[kind]));
  }
  model.answers = answers;
  const answered = new Set(answers.map((a) => String(a?.id)));
  const asked: Q[] = [];
  for (const [kind] of ANALYSES)
    for (const q of list(model[kind]?.questions)) if (q?.id && q?.question) asked.push({ ...q, id: String(q.id), about: String(q.about ?? kind) });
  const all = [...asked, ...detectGaps(model as any)];
  const open: Q[] = [];
  for (const q of all) if (!answered.has(q.id) && !open.some((o) => o.id === q.id)) open.push(q);
  model.questions = open;
  await ctx.files.write("model/model.json", pretty(model));
  await ctx.files.write("model/questions.json", pretty({ questions: open }));
  ctx.variables.openQuestions = open.length;
}

// The owner's form shows every open question, by id; a re-ask shows the trigger's note first.
export async function OwnerForm(ctx: Ctx) {
  const qs = list(parse(await ctx.files.read("model/questions.json"))?.questions);
  const model = parse(await ctx.files.read("model/model.json")) ?? {};
  const items = list(model.inventory?.items);
  // The source's words for what a question is about: an item, a state's items, a role's or a system's items.
  const quoteOf = (about: string): string => {
    const ids = [about];
    for (const x of [...list(model.states?.states), ...list(model.cast?.roles), ...list(model.outside?.systems)])
      if (String(x?.id ?? x?.name) === about) ids.push(...list(x?.from).map(String));
    const quotes = items.filter((it) => ids.includes(String(it?.id))).map((it) => `"${it.quote}"`);
    return quotes.join(" … ") || "(the source says nothing of it)";
  };
  const blocks = qs.map((q) =>
    [
      `- id: ${q.id}`,
      `  about: ${q.about}`,
      `  source: ${quoteOf(String(q.about))}`,
      `  question: ${q.question}`,
      ...(list(q.options).length ? [`  options: ${list(q.options).join(" / ")}`] : []),
      `  if unanswered: assume ${q.recommended ?? list(q.options)[0] ?? "the formalizer's own reading of the source"}`,
    ].join("\n"),
  );
  const intro = ctx.variables.note ? `${ctx.variables.note}\n\n` : "";
  const shape = '{ "answers": "[{\\"id\\": \\"<id>\\", \\"answer\\": \\"<answer>\\", \\"kind\\": \\"fact\\"}]" }';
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
export async function Record(ctx: Ctx) {
  const person = ctx.variables.answerer === "person";
  const open = list(parse(await ctx.files.read("model/questions.json"))?.questions);
  const kindOf = (a: any) => (a?.kind === "fact" || a?.kind === "assume" ? a.kind : /^assume\b/i.test(String(a?.answer ?? "")) ? "assume" : "fact");
  let added: any[];
  if (person) {
    const given = ctx.variables.ownerDeclined ? [] : list(ctx.variables.formAnswers);
    added = open.map((q) => {
      const a = given.find((g) => String(g?.id) === String(q.id));
      if (a) return { id: String(q.id), answer: String(a.answer), kind: kindOf(a), round: ctx.visit, by: "expert" };
      const choice = q.recommended ?? list(q.options)[0] ?? "the formalizer's own reading of the source";
      return { id: String(q.id), answer: `assume: ${choice}`, kind: "assume", reason: ctx.variables.ownerDeclined ? "the expert declined the form" : "the expert gave no answer", round: ctx.visit, by: "expert" };
    });
  } else {
    added = list(parse(await ctx.files.read("model/round-answers.json"))?.answers).map((a) => ({
      id: String(a.id), answer: String(a.answer), kind: kindOf(a), ...(a.reason ? { reason: String(a.reason) } : {}), round: ctx.visit, by: "owner agent",
    }));
  }
  const old = list(parse(await ctx.files.read("model/answers.json"))).filter((a) => a?.round !== ctx.visit); // a reload re-runs the visit
  await ctx.files.write("model/answers.json", pretty([...old, ...added]));
  ctx.variables.rounds = ctx.visit;
}

// The Code and Paths children at once (only those Verify sent back to): each gets the files it works from as a map.
export async function Build(ctx: Ctx) {
  const redo: string[] = list(ctx.variables.redo).length ? ctx.variables.redo : ["code", "paths"];
  const files: Record<string, string> = {};
  const add = async (p: string) => {
    const t = await ctx.files.read(p);
    if (t !== undefined) files[p] = t;
  };
  for (const p of ["source.md", "model/model.json", "model/events.json", "out/logs/check/summary.txt"]) await add(p);
  for (const n of list(ctx.variables.processes)) {
    await add(`out/processes/${n}/process.fsm.json`);
    await add(`out/processes/${n}/process.json`);
  }
  for (const p of [...list(ctx.variables.codeFiles), ...list(ctx.variables.pathFiles)]) await add(String(p));
  const reason = ctx.previousReason ?? ctx.enteredReason ?? "";
  const keys: string[] = [];
  for (const kind of redo) {
    keys.push(`${kind}-r${ctx.visit}`);
    ctx.spawn(keys[keys.length - 1], {
      process: kind === "code" ? "Code" : "Paths",
      parameters: { files, reason, fsmCli: ctx.variables.fsmCli, skillDir: ctx.variables.skillDir, round: ctx.visit },
    });
  }
  ctx.variables.buildPending = keys;
}

// The children's files into out/: only paths under out/ are taken.
export async function Assemble(ctx: Ctx) {
  const names: Record<string, string[]> = {};
  for (const kind of ["code", "paths"]) {
    const files = parse((await ctx.shared.read(`build/${kind}.json`))?.content)?.files ?? {};
    names[kind] = [];
    for (const [p, t] of Object.entries(files)) {
      if (!/^out\/(?!\.home\/|logs\/check\/)/.test(p) || p.includes("..")) continue;
      await ctx.files.write(p, String(t));
      names[kind].push(p);
    }
  }
  ctx.variables.codeFiles = names.code;
  ctx.variables.pathFiles = names.paths;
}
