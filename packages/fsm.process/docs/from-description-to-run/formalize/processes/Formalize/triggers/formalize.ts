// Formalize's triggers: one per leaf, named as the state. Every agent stage is followed by its check, here, in code:
// a failed check sends the work back with facts.reason ("Check: …"), and the third failure ends the run on checkFailed.
import { observe } from "@statewalker/fsm.process/triggers";
import { planProblems, faultsByPhase, phasesOf } from "../lib/merge.ts";
import { eventProblems, chartProblems, roleNames, roleSubject, unquoted, TWO_FACTS, ENGINE_SENDERS, ENGINE_EVENTS } from "../lib/checks.ts";

type Request = { status: string; answer?: { value?: any; reason?: string } };
type Job = { status: string; outcome?: { status?: string; event?: string } };

const REVISE = "revise";
const CHECK_FAILED = "checkFailed";
const KINDS = ["entity", "step", "decision", "wait", "loop", "end", "actor", "artifact", "system", "rule", "context"];
// v1 final (tables only): a failing path is the chart's fault or the paths' own; there is no code stage.
const FAULTS = ["chart", "paths"];
const ROUTE_BY_FAULT: Record<string, string> = { chart: "toChart", paths: "toPaths" };
const REDO_BY_FAULT: Record<string, string[]> = { chart: [], paths: ["paths"] };

const text = (v: unknown): string => (typeof v === "string" ? v : v && typeof v === "object" && "content" in (v as any) ? String((v as any).content) : "");
const json = (v: unknown): any => {
  if (v && typeof v === "object" && !("content" in (v as any))) return v;
  const t = text(v).trim();
  if (!t) return undefined;
  try {
    return JSON.parse(t);
  } catch {
    return undefined;
  }
};
const norm = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim();
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const brief = (problems: string[]) => (problems.length > 8 ? [...problems.slice(0, 8), `and ${problems.length - 8} more`] : problems);

// v1 final (layered verification): check.sh's layer lines (layers.mjs). ROUTE <kind> <where>: <reason> (layer 1, the
// chart's routes) and RULE <kind> <leaf>: <case and reason> (layer 2, a table's rules). A rule whose event no generated
// case produces because it reads several inputs together asks for a hand case in processes/cases.json: that is the
// paths' work (Paths writes cases.json), every other line the design's (the phase's Detail, by the state it names).
// A REPLAY line (the walker and the engine disagreeing on a trace) is neither: it is reported, never sent back.
const LAYER_LINE = /^(ROUTE|RULE) +(\S.*)$/;
const NEEDS_CASE = /give a case in processes\/cases\.json/;
function layerFaults(output: string): { design: string[]; cases: string[] } {
  const design: string[] = [];
  const cases: string[] = [];
  for (const l of output.split("\n")) {
    const m = LAYER_LINE.exec(l);
    if (!m || /^ROUTE +REPLAY\b/.test(l)) continue;
    const line = l.replace(/ {2,}/g, " ");
    (NEEDS_CASE.test(l) ? cases : design).push(line);
  }
  return { design, cases };
}

// The bounded check every agent stage shares: one counter per checked state, reset when the state succeeds.
function bounded(problems: string[], tries: unknown, counter: string, ok: string) {
  if (!problems.length) return { event: ok, assign: { [counter]: 0 } };
  const n = Number(tries ?? 0) + 1;
  const reason = `Check: ${brief(problems).join("; ")}.`;
  return n >= 3 ? { event: CHECK_FAILED, facts: { reason } } : { event: REVISE, facts: { reason }, assign: { [counter]: n } };
}

// A join over this round's spawn keys: every key done; a child ended on its check's bound names itself and its reason.
function join(d: { get(k: string): unknown }, keys: unknown, ok: string) {
  if (!Array.isArray(keys) || !keys.length) return undefined;
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  if (!jobs.every((j) => j?.status === "done")) return undefined;
  const stopped = keys.filter((_, i) => jobs[i]?.outcome?.event === CHECK_FAILED);
  if (!stopped.length) return ok;
  const reason = stopped
    .map((k) => {
      const kind = String(k).replace(/-r\d+$/, ""); // paths-r<n>: Build's Paths child of round n
      return `${kind}: ${norm(text(d.get(`shared:/failures/${kind}.md`))) || "its check failed three times"}`;
    })
    .join("; ");
  return { event: CHECK_FAILED, facts: { reason: `Check: ${reason}` } };
}

// --- Intake, Number, Inventory

export const Intake = observe({ watch: ["file:/source.md"] }, (d) => {
  const t = d.get("file:/source.md");
  if (t === undefined) return undefined;
  return norm(t) ? "copied" : { event: "failed", facts: { reason: "source.md is empty: the source could not be read." } };
});

export const NumberLines = observe({ watch: ["file:/source.lines.md"] }, (d) => (d.get("file:/source.lines.md") !== undefined ? "numbered" : undefined));

function inventoryProblems(source: string, inv: any): string[] {
  const problems: string[] = [];
  if (!inv || typeof inv !== "object") return ["model/inventory.json is not a JSON object { items, lines }"];
  const items = list(inv.items);
  if (!items.length) problems.push("items is empty");
  const ids = new Set<string>();
  const src = norm(source);
  for (const it of items) {
    const id = String(it?.id ?? "");
    if (!id) { problems.push("an item has no id"); continue; }
    if (ids.has(id)) problems.push(`item id ${id} is used twice`);
    ids.add(id);
    if (!KINDS.includes(it.kind)) problems.push(`item ${id} has kind "${it.kind}", not one of ${KINDS.join(", ")}`);
    if (!norm(it.quote)) problems.push(`item ${id} has no quote`);
    else if (!src.includes(norm(it.quote))) problems.push(`item ${id}'s quote "${String(it.quote).slice(0, 60)}" does not occur in source.md`);
  }
  const lines = list(inv.lines);
  const byLine = new Map<number, any>();
  for (const l of lines) byLine.set(Number(l?.line), l);
  const covered = new Set<string>();
  source.split("\n").forEach((line, i) => {
    if (!line.trim()) return;
    const entry = byLine.get(i + 1);
    if (!entry) { problems.push(`line ${i + 1} is neither covered nor ignored`); return; }
    const its = list(entry.items);
    if (its.length) {
      for (const id of its) {
        if (!ids.has(String(id))) problems.push(`line ${i + 1} names item ${id}, which items does not list`);
        covered.add(String(id));
      }
    } else if (!norm(entry.ignored)) problems.push(`line ${i + 1} has no items and no reason for being ignored`);
  });
  for (const id of ids) if (!covered.has(id)) problems.push(`item ${id} is covered by no line`);
  for (const it of items) if (it?.kind === "entity" && !list(it.facts).some((f) => norm(f))) problems.push(`entity ${it.id} lists no observed facts`);
  // Process kinds: each process names its items; a lifecycle names the entity whose states it holds.
  const procs = inv.processes;
  if (!Array.isArray(procs) || !procs.length) problems.push("processes is empty: name each lifecycle and workflow");
  const byId = new Map(items.map((it) => [String(it?.id), it]));
  for (const p of list(procs)) {
    const name = norm(p?.name) || "(unnamed)";
    if (!["lifecycle", "workflow"].includes(p?.kind)) problems.push(`process ${name} has kind "${p?.kind}", not lifecycle or workflow`);
    const from = list(p?.from).map(String);
    if (!from.length) problems.push(`process ${name} names no items`);
    for (const id of from) if (!ids.has(id)) problems.push(`process ${name} names item ${id}, which items does not list`);
    if (p?.kind === "lifecycle" && byId.get(String(p?.entity))?.kind !== "entity") problems.push(`lifecycle ${name} names no entity item (entity: "${p?.entity ?? ""}")`);
  }
  return problems;
}

export const Inventory = observe({ watch: ["file:/source.md", "file:/model/inventory.json", "var:triesInventory"] }, (d) =>
  bounded(inventoryProblems(text(d.get("file:/source.md")), json(d.get("file:/model/inventory.json"))), d.get("var:triesInventory"), "triesInventory", "listed"),
);

// --- Analyse (join), Gaps, Answerer

export const Analyse = observe(
  { watch: ["job:*", "var:pending", "shared:/failures/cast.md", "shared:/failures/data.md", "shared:/failures/outside.md", "shared:/failures/states.md"] },
  (d) => join(d, d.get("var:pending"), "analysed"),
);

// Three analysis rounds at most (the first, then two more): a round of questions or a redo of States each takes one.
// A role a step names but no state has is States' omission: States runs again with the reason (redoStates), before
// any question is asked; when the rounds are spent with the omission still there, the stage's check failed.
const ANALYSE_ROUNDS = 3;
// Questions still open after the last analysis round are asked once more (askLast), never assumed unasked: their
// answers go straight into the model (Record), with no analysis round after them (fz2/s3, fz3/s1).
export const Gaps = observe({ watch: ["var:openQuestions", "var:omissions", "var:analyseRounds", "var:lastAsked"] }, (d) => {
  const open = Number(d.get("var:openQuestions") ?? 0);
  const omissions = list(d.get("var:omissions")).map(String);
  const round = Number(d.get("var:analyseRounds") ?? 1);
  if (omissions.length) {
    const reason = `Check: ${brief(omissions).join("; ")}.`;
    if (round < ANALYSE_ROUNDS) return { event: "redoStates", facts: { reason }, assign: { statesRedo: reason } };
    return { event: CHECK_FAILED, facts: { reason: `Check: states: ${brief(omissions).join("; ")}, after ${round} rounds.` } };
  }
  if (open > 0 && round < ANALYSE_ROUNDS) return "ask";
  if (open > 0 && d.get("var:lastAsked") !== true) return { event: "askLast", assign: { lastRound: true } };
  return "settled";
});

export const Answerer = observe({ watch: ["var:answerer"] }, (d) => (d.get("var:answerer") === "person" ? "byPerson" : "byAgent"));

// --- Owner (agent), OwnerForm (person), Record

function ownerProblems(questions: any, answers: any): string[] {
  const qs = list(questions?.questions);
  const given = list(answers?.answers);
  if (!answers || !Array.isArray(answers.answers)) return ["model/round-answers.json is not { answers: [{ id, answer, reason? }] }"];
  const problems: string[] = [];
  const known = new Set(qs.map((q) => String(q.id)));
  for (const a of given) {
    if (!known.has(String(a?.id))) problems.push(`answer ${a?.id} names no open question`);
    if (!norm(a?.answer)) problems.push(`answer ${a?.id} is empty`);
    else if (/^assume\b/i.test(norm(a.answer)) && !norm(a.reason)) problems.push(`answer ${a?.id} assumes without a reason`);
  }
  for (const q of qs) if (!given.some((a) => String(a?.id) === String(q.id))) problems.push(`question ${q.id} has no answer`);
  return problems;
}

export const Owner = observe({ watch: ["file:/model/questions.json", "file:/model/round-answers.json", "var:triesOwner"] }, (d) =>
  bounded(ownerProblems(json(d.get("file:/model/questions.json")), json(d.get("file:/model/round-answers.json"))), d.get("var:triesOwner"), "triesOwner", "answered"),
);

export const OwnerForm = observe({ watch: ["form:answers", "file:/model/questions.json"] }, (d) => {
  const r = d.get("form:answers") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { ownerDeclined: true, note: "" } }; // no answers: assume for all
  if (r?.status !== "answered") return undefined;
  const known = new Set(list(json(d.get("file:/model/questions.json"))?.questions).map((q) => String(q.id)));
  const raw = String(r.answer?.value?.answers ?? "");
  let given: { id: string; answer: string; kind: string }[] = [];
  const parsed = json(raw);
  if (Array.isArray(parsed)) {
    given = parsed
      .filter((a) => known.has(String(a?.id)) && norm(a?.answer))
      .map((a) => ({ id: String(a.id), answer: norm(a.answer), kind: a?.kind === "fact" ? "fact" : "assume" }));
  } else {
    // Lines "<id>: <answer>" too; ids hold colons themselves (gap:no-role:X): the longest open id a line starts with.
    const ids = [...known].sort((x, y) => y.length - x.length);
    given = raw
      .split("\n")
      .map((l) => l.trim())
      .flatMap((l) => {
        const id = ids.find((i) => l.startsWith(`${i}:`));
        const answer = id ? l.slice(id.length + 1).trim() : "";
        return id && answer ? [{ id, answer, kind: /^assume\b/i.test(answer) ? "assume" : "fact" }] : [];
      });
  }
  if (!given.length) return { event: "unusable", assign: { note: "No answer named an open question: give a JSON list of { id, answer, kind } with the ids below." } };
  return { event: "answered", assign: { formAnswers: given, note: "", ownerDeclined: false } };
});

// A round of answers runs every analysis again: no redo of States alone is pending.
export const Record = observe({ watch: ["var:rounds", "var:lastRound", "var:lastAsked"] }, (d) => {
  if (d.get("var:rounds") === undefined) return undefined;
  if (d.get("var:lastRound") === true) return d.get("var:lastAsked") === true ? { event: "recordedLast", assign: { statesRedo: "", lastRound: false } } : undefined;
  return { event: "recorded", assign: { statesRedo: "" } };
});

// --- Events: one fact per event (the skill's event lint, ported from scripts/mapping.mjs), senders, ways out, ends.
// --- the events' lint and the validator's check: lib/checks.ts (the Detail child's check shares them).

// --- Chart, Build (join), Assemble

// The event-text lints of the skill's scripts/mapping.mjs, ported (a trigger cannot spawn the script): one fact per
// event; an event sent by (check), (decision), (handler), (join) or (clock) not worded as a role's act; an engine
// failure with no domain wording. Added: an event or outcome text names a parameter, never its default value ("above
// 1000 euros" while financeThreshold defaults to 1000 is false once a caller passes 500).
const escapeRe = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function defaultSpellings(v: unknown): string[] {
  if (typeof v === "number" && Number.isFinite(v) && Math.abs(v) >= 10) {
    const plain = String(v);
    const grouped = plain.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return [...new Set([plain, grouped, grouped.replace(/,/g, " "), grouped.replace(/,/g, ".")])];
  }
  // A string default only when it holds a digit ("30 days", "v2.1"): words ("main", "agent") read as plain prose.
  if (typeof v === "string" && norm(v).length >= 2 && /\d/.test(v)) return [norm(v)];
  return [];
}
function namesDefault(t: string, param: { name: string; default: unknown }): string | undefined {
  if (new RegExp(`\\b${escapeRe(param.name)}\\b`).test(t)) return undefined; // the parameter is named: its value may stand beside it
  return defaultSpellings(param.default).find((v) => new RegExp(`(^|[^A-Za-z0-9.,])${escapeRe(v)}(?![A-Za-z0-9]|[.,]\\d)`, "i").test(t));
}
// The tables as Formalize writes them (v1 final: tables only, no code): every leaf a table; a spawning leaf declares
// its spawn in the chart; an agent leaf has an event output, typed outputs (a schema each: E1 type-checks the rules
// against them), rounds for its send-backs, and its prompt. What the source says that the tables cannot express is a
// departure in out/logs/residue.json ({ process, state, kind: "departure", reason, routes }), never a leaf left to code:
// RESULT.md lists it, and one that changes the source's routes (routes: true) is asked in Gaps first.
const RESIDUE_KINDS = ["departure"];
// What the tables do since the engine's eba767fa: ${} in form texts and defaults (a form showing the run's data), spawn
// (a fan-out, joined in the rules), write (a composed file; a child's result handed back with shared: true). A
// departure must name something beyond them: a computation no CEL expression gives, a call outside the run, a rule
// over data the run does not hold.
const TABLE_FEATURE = /\b(spawn|child|children|fan.?out|join|compos|form|message|default|show|display|write|hand|shared|result)/i;
const BEYOND_TABLES =
  /\b(hash|checksum|digest|crypt|sign(s|ing|ature)|uuid|random|date arithmetic|time arithmetic|time zone|business day|working day|calendar arithmetic|outside system|external|service|api|http|network|request to|call(s|ing)? (an?|the) |host file|shell|command|binary|image|pdf|zip|archive|no state of the run (reads|holds)|across (the whole|every|all))/i;
function departureProblem(key: string, reason: string): string | undefined {
  if (BEYOND_TABLES.test(reason) || !TABLE_FEATURE.test(reason)) return undefined;
  return `out/logs/residue.json: ${key} is a departure, but its reason ("${reason.slice(0, 120)}") names something the tables do: a form showing the run's data is \${} in its message and defaults, a fan-out is spawn with its join in the rules, a composed file or a child's result is write (shared: true); write it in the table and drop the departure`;
}
// The first comparison in `when` of a pre-filled field with its variable (`forms.<ask>.value.<field> != vars.<var>`, either
// side, `==` too), as "forms.<ask>.value.<field> with vars.<var>".
function inventedCondition(when: string, prefilled: any[]): string | undefined {
  for (const f of prefilled) {
    const form = `forms\\.${f.ask}\\.value\\.${f.field}\\b`;
    const v = `vars\\.${f.var}\\b`;
    if (new RegExp(`${form}\\s*[!=]=\\s*${v}|${v}\\s*[!=]=\\s*${form}`).test(when)) return `forms.${f.ask}.value.${f.field} with vars.${f.var}`;
  }
  return undefined;
}
function tableProblems(texts: any): string[] {
  const problems: string[] = [];
  const residue = texts?.residue;
  if (!residue || residue.unreadable) return ["out/logs/residue.json is missing or not JSON: { \"states\": [{ process, state, kind, reason }] }"];
  const leaves = list(texts.leaves);
  const byKey = new Map(leaves.map((l) => [`${l.proc}/${l.state}`, l]));
  const owed = new Map(list(residue.states).map((r) => [`${r?.process}/${r?.state}`, r]));
  for (const [key, r] of owed) {
    const leaf = byKey.get(key);
    if (!leaf) problems.push(`out/logs/residue.json names ${key}, which is no leaf of the charts`);
    if (!RESIDUE_KINDS.includes(String(r?.kind)))
      problems.push(`out/logs/residue.json: ${key} has kind "${r?.kind}": the library is tables only, with no code (no rule, built, code or standin kind); express the behaviour in the leaf's table (\${}, defaults, spawn, write, rounds, the re-ask), or record what the tables cannot say as kind "departure" with its reason, and "routes": true when it changes the source's routes`);
    if (norm(r?.reason).length < 12) problems.push(`out/logs/residue.json: ${key} gives no reason the tables cannot express it`);
    if (r?.routes !== undefined && typeof r.routes !== "boolean") problems.push(`out/logs/residue.json: ${key}'s routes is not true or false`);
    // Any kind: a reason that is a form showing the run's data is ${} and defaults (fz4 s3: the whole residue).
    if (/\bforms?\b[^.;]{0,60}\b(shows?|showing|displays?|presents?|lists?)\b[^.;]{0,40}\b(run|request|data|draft|item|variables?|answers?|values?|reason|comment)/i.test(norm(r?.reason)))
      problems.push(`out/logs/residue.json: ${key} gives as its reason that a form shows the run's data: that is \${} in the form's message and fields' descriptions with defaults, and a re-asked form's last comment a variable its send-back rule sets (\${vars.<x>}); write the table and drop the entry`);
    else if (norm(r?.reason).length >= 12) {
      const p = departureProblem(key, norm(r?.reason));
      if (p) problems.push(p);
    }
  }
  // A required output another state of the chart also writes (an output of its own, or a rule's set): on the first
  // visit the engine fails it when the agent leaves the earlier value (fz5/s3: "declared outputs did not change").
  const writers = new Map<string, Set<string>>();
  const wrote = (proc: string, name: string, state: string) => {
    const k = `${proc}/${name}`;
    if (!writers.has(k)) writers.set(k, new Set());
    writers.get(k)!.add(state);
  };
  for (const l of leaves) {
    for (const o of list(l.outputs)) wrote(l.proc, String(o.name), String(l.state));
    for (const f of list(l.fileOutputs)) wrote(l.proc, `file:${f.path}`, String(l.state));
  }
  for (const st of list(texts?.sets)) wrote(String(st?.proc), String(st?.target), String(st?.state));
  for (const leaf of leaves) {
    if (!leaf.agent) continue;
    const req = [...list(leaf.outputs).filter((o: any) => o.required && o.name !== "event").map((o: any) => String(o.name)), ...list(leaf.fileOutputs).filter((f: any) => f.required).map((f: any) => `file:${f.path}`)];
    for (const name of req) {
      const others = [...(writers.get(`${leaf.proc}/${name}`) ?? [])].filter((s) => s !== leaf.state);
      if (others.length)
        problems.push(`processes/${leaf.proc}/process.fsm.json: ${leaf.state} requires output ${name.replace(/^file:/, "")}, which ${others.join(", ")} also writes: on a route through it the agent may keep that value and the visit fails ("declared outputs did not change"); make it "required": false and check its value in the rule`);
    }
  }
  for (const leaf of leaves) {
    const key = `${leaf.proc}/${leaf.state}`;
    const where = `processes/${leaf.proc}/process.fsm.json: ${leaf.state}`;
    if (!leaf.table) problems.push(`${where} has no events table: every leaf has one (the library has no code); what the source says that a table cannot express is a departure in out/logs/residue.json, the leaf keeping its table`);
    if (list(leaf.spawns).length && !leaf.spawn) problems.push(`${where} lists spawns but declares no spawn: give it a spawn (forEach, key, process, parameters) and join its children in the rules`);
    // A computed shared or files path in a rule: the engine cannot watch it (validate's E1 for shared, fz5/s5 finding 1).
    for (const [i, rule] of list(leaf.table).entries())
      for (const c of list(rule?.computed))
        problems.push(`${where}.events[${i}] (${rule?.event}) reads ${c} by a computed path, which a rule cannot watch: compose it with a write (or pass it in a spawn) on entry and test the written file, or join on children`);
    // A form leaf's guard on a field's value: the engine asks the form again when no rule holds, and shows the
    // message of the first rule testing it, so that rule says what a good answer is (no catch-all rule needed).
    if (!leaf.agent && list(leaf.asks).length)
      for (const [i, rule] of list(leaf.table).entries()) {
        const when = String(rule?.when ?? "");
        if (/\bforms\.\w+\.value\b/.test(when) && /trim\(|size\(|!=\s*""|[<>]=?|matches\(|startsWith\(|endsWith\(|contains/.test(when) && !rule?.message)
          problems.push(`${where}.events[${i}] (${rule?.event}) tests a field's value with no message: the engine asks the form again when no rule holds and shows that message, so say what a good answer is ("Give a reason that is not blank.")`);
      }
    // fz7 (fz6/s1: "resubmitted" held only when the edit differed from what was sent back, which the source never
    // says): a rule comparing a form's answer with the variable its defaults pre-fill the field from.
    for (const [i, rule] of list(leaf.table).entries()) {
      const p = inventedCondition(String(rule?.when ?? ""), list(leaf.prefilled));
      if (p) problems.push(`${where}.events[${i}] (${rule?.event}) compares ${p}, which the form's defaults pre-fill: a rule may not require the person to change what they were shown unless the source says so; drop the comparison (a stricter reading is a Gaps question)`);
    }
    if (!leaf.agent || !leaf.table) continue;
    if (!list(leaf.outputs).some((o: any) => o.name === "event")) problems.push(`${where}: an agent state declares an output event, so the agent names its event and the rules check the evidence`);
    const untyped = list(leaf.outputs).filter((o: any) => !o.schema && o.name !== "event").map((o: any) => o.name); // event: the engine makes it the enum of the table's events
    if (untyped.length) problems.push(`${where}: outputs ${untyped.join(", ")} have no schema: give each a JSON Schema so the validator type-checks the rules`);
    if (!leaf.rounds) problems.push(`${where}: an agent table needs rounds ({ max, onExhausted }) for its send-backs`);
    if (!leaf.prompt) problems.push(`${where}: no prompts/${leaf.state}.md: Detail writes every agent state's prompt`);
  }
  return problems;
}
// A set only what something later reads: a rule, a form text or default, a write, a spawn, a state's inputs (an agent's
// prompt input) or an outcome (fz4/s1 finding 5: verdicts set and never read). A set's own value does not count.
function unreadSets(texts: any): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const st of list(texts?.sets)) {
    const key = `${st?.proc}/${st?.target}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const name = escapeRe(String(st?.target ?? ""));
    const expr = new RegExp(`\\bvars\\.${name}\\b|vars\\[\\\\?"${name}\\\\?"\\]`);
    const word = new RegExp(`(^|[^A-Za-z0-9_.])${name}([^A-Za-z0-9_]|$)`);
    const pieces = list(texts?.reads).filter((r) => r?.proc === st?.proc && r?.of !== st?.target).map((r) => String(r?.text ?? ""));
    if (!pieces.some((t) => expr.test(t) || word.test(t)))
      problems.push(
        `processes/${st.proc}/process.fsm.json: ${st.state}.${st.event} sets ${st.target}, which no rule, form text, write, spawn, prompt input or outcome reads: drop the set, or name the state or outcome that reads it`,
      );
  }
  return problems;
}
// fz6 (hierarchy): a composite (the root too) has a description and an outcome, which the engine shows every agent
// call inside it; an agent prompt reads only variables it or an ancestor declares as inputs, whose values it then shows.
function hierarchyProblems(texts: any): string[] {
  const problems: string[] = [];
  for (const c of list(texts?.composites)) {
    const missing = [c?.description ? "" : "description", c?.outcome ? "" : "outcome"].filter(Boolean);
    if (missing.length)
      problems.push(`processes/${c.proc}/process.fsm.json: ${c.top ? "the root" : "composite"} ${c.state} has no ${missing.join(" and no ")}: say what its states do together and what they leave true (every agent call inside it is shown both)`);
    // fz8 (fz6/s5: the root declared no outputs): a composite, the root of the library too, declares what its leaves
    // produce for later states or for the caller (a spawned child's root hands its result back by shared data instead).
    // v1 final (fz7/s3, fz8/s5 evaluations): a spawned child's root declares its result too, as outputs or as the
    // shared paths its manifest exports (what its parent reads back).
    const child = list(texts?.spawned).some((s) => s?.process === c.proc);
    const exports = list(texts?.procs).find((p) => p?.proc === c.proc)?.exports === true;
    if (c.outputs === false && !(c.top && child && exports))
      problems.push(`processes/${c.proc}/process.fsm.json: ${c.top ? "the root" : "composite"} ${c.state} declares no outputs: declare as outputs what its leaves write for ${c.top ? (child ? "the parent (or the shared paths it writes in process.json's exports)" : "the caller (the result files and variables)") : "later states"}, "required": false for what an exit leaves unwritten`);
    // a composite of one state groups nothing: the state alone, at its parent's level
    if (!c.top && Number(c?.children ?? 0) === 1)
      problems.push(`processes/${c.proc}/process.fsm.json: composite ${c.state} holds one state: put that state in its parent's place (group only states that share cells)`);
  }
  // fz8 (fz6/s5): a spawned child's root declares every parameter as an input (its agents are shown the values), and
  // the spawn gives each required one.
  for (const s of list(texts?.spawned)) {
    const child = list(texts?.procs).find((p) => p?.proc === s?.process);
    if (!child) continue;
    const undeclared = list(child.params).filter((n) => !list(child.rootInputs).includes(n));
    if (undeclared.length)
      problems.push(`processes/${child.proc}/process.fsm.json: the root of ${child.proc}, which ${s.proc}/${s.state} spawns, does not declare ${undeclared.map((n: string) => `\`${n}\``).join(", ")} as inputs: declare every parameter in the root's inputs.variables, so each agent call inside it is shown its value`);
    const missing = list(child.required).filter((n) => !list(s.given).includes(n));
    if (missing.length) problems.push(`processes/${s.proc}/process.fsm.json: ${s.state}'s spawn gives ${child.proc} no ${missing.join(", ")}, which its manifest requires: pass what the child's agents need in the spawn's parameters`);
  }
  for (const leaf of list(texts?.leaves)) {
    if (!leaf?.agent) continue;
    const declared = new Set(list(leaf.inputs).map(String));
    const undeclared = list(leaf.reads).map(String).filter((n) => !declared.has(n));
    if (undeclared.length)
      problems.push(`processes/${leaf.proc}/prompts/${leaf.state}.md reads ${undeclared.map((n) => `\`${n}\``).join(", ")}, which neither ${leaf.state} nor a state above it declares as an input: declare it in the inputs of ${leaf.state}, or of the composite whose states all need it (the prompt then shows its value)`);
  }
  return problems;
}
// fz7 (tiers): every agent state asks for a kind of model and an effort, its own or inherited from a composite or
// the root, never a vendor's model (agent.model), so a host maps the tiers to the models it has.
const TIERS = ["edge", "small", "normal", "big"];
const EFFORTS = ["low", "medium", "high"];
function tierProblems(texts: any): string[] {
  const problems: string[] = [];
  for (const m of list(texts?.models))
    problems.push(`processes/${m.proc}/process.fsm.json: ${m.state} sets agent.model "${m.model}": name a tier (agent.tier: ${TIERS.join(", ")}) and an effort (agent.effort: ${EFFORTS.join(", ")}) instead, never a vendor's model`);
  for (const leaf of list(texts?.leaves)) {
    if (!leaf?.agent) continue;
    const missing = [TIERS.includes(String(leaf.tier)) ? "" : "agent.tier", EFFORTS.includes(String(leaf.effort)) ? "" : "agent.effort"].filter(Boolean);
    if (missing.length)
      problems.push(`processes/${leaf.proc}/process.fsm.json: agent state ${leaf.state} has no ${missing.join(" and no ")}, its own or inherited: set the commonest tier and effort on the root (or a composite) and override where a leaf's work differs (small, low: extraction, copying, checks with clear rules; normal, medium: writing, judging against rules; big, high: design, modelling, code across files)`);
  }
  return problems;
}
function chartTextProblems(texts: any, model: any, events: any): string[] {
  if (!texts || !Array.isArray(texts.events)) return ["out/logs/chart-texts.json is missing: the charts could not be read"];
  const problems: string[] = list(texts.unreadable).map((u) => `cannot read ${u}: write valid JSON`);
  problems.push(...tableProblems(texts));
  problems.push(...unreadSets(texts));
  problems.push(...hierarchyProblems(texts));
  problems.push(...tierProblems(texts));
  const names = roleNames(list(model?.cast?.roles));
  const senderOf = new Map(list(events?.events).map((e) => [`${e?.state}.${e?.event}`, String(e?.sender ?? "")]));
  const params = [
    ...list(texts.parameters),
    ...list(model?.data?.parameters).filter((p) => p?.default !== undefined).map((p) => ({ name: String(p.name), default: p.default })),
  ].filter((p) => p?.name);
  for (const ev of list(texts.events)) {
    const where = `processes/${ev.proc}/process.fsm.json: ${ev.state}.${ev.event}`;
    const t = String(ev.text ?? "");
    const m = unquoted(t).match(TWO_FACTS);
    if (m) problems.push(`${where} "${t}" joins two facts ("${m[0]}"): one event per fact, or the fact they share`);
    const sender = senderOf.get(`${ev.state}.${ev.event}`);
    if (sender && ENGINE_SENDERS.includes(sender) && roleSubject(t, names)) problems.push(`${where} "${t}": sent by ${sender}, so its subject is not a role ("The check found …")`);
    if (ENGINE_EVENTS.includes(String(ev.event)) && roleSubject(t, names)) problems.push(`${where} "${t}": an engine failure carries no domain wording`);
  }
  for (const x of [...list(texts.events).map((e) => ({ ...e, what: `${e.state}.${e.event}` })), ...list(texts.outcomes).map((o) => ({ ...o, what: `${o.state}'s outcome` }))])
    for (const p of params) {
      const v = namesDefault(String(x.text ?? ""), p);
      if (v) problems.push(`processes/${x.proc}/process.fsm.json: ${x.what} "${String(x.text).slice(0, 120)}" names ${v}, the default of parameter ${p.name}: name the parameter, not its value`);
    }
  return problems;
}

// After the texts pass: a new chart goes to both build children; a fix of texts only (Verify found nothing but lint
// lines) keeps the code and the paths and goes back to Verify.
// --- fz8 (top-down): Plan, Slice, Detail (a table: the spawn and its join), Merge, Validate, GapReview.

export const Plan = observe({ watch: ["file:/model/plan.json", "file:/model/model.json", "var:triesPlan"] }, (d) =>
  bounded(planProblems(json(d.get("file:/model/plan.json")), json(d.get("file:/model/model.json"))), d.get("var:triesPlan"), "triesPlan", "planned"),
);
export const Slice = observe({ watch: ["var:phaseItems"] }, (d) => (Array.isArray(d.get("var:phaseItems")) && list(d.get("var:phaseItems")).length ? "sliced" : undefined));

// One counter for the design's rounds (triesDesign): a seam fault, a validator or lint fault, each sends the phases
// at fault back to Detail with their reasons; the third is checkFailed. A fault naming no phase goes to every phase.
function sendBack(problems: string[], phases: string[], stateToPhase: Record<string, string>, tries: unknown, source: string) {
  const byPhase = faultsByPhase(problems, stateToPhase, phases);
  const n = Number(tries ?? 0) + 1;
  const reason = `${source}: ${brief(problems).join("; ")}.`;
  if (n >= 3) return { event: CHECK_FAILED, facts: { reason } };
  const detailReasons = Object.fromEntries(Object.entries(byPhase).map(([id, ps]) => [id, `${source}: ${brief(ps).join("; ")}.`]));
  return { event: "sendBack", facts: { reason }, assign: { triesDesign: n, detailRedo: Object.keys(byPhase), detailReasons } };
}
export const Merge = observe({ watch: ["file:/out/logs/merge.json", "file:/model/plan.json", "var:triesDesign"] }, (d) => {
  const merge = json(d.get("file:/out/logs/merge.json"));
  if (!merge) return undefined;
  const seams = list(merge.seams);
  if (!seams.length) return "merged";
  const phases = phasesOf(json(d.get("file:/model/plan.json"))).map((p) => p.id);
  const byPhase: Record<string, string[]> = {};
  for (const s of seams) (byPhase[phases.includes(String(s?.phase)) ? String(s.phase) : "*"] ??= []).push(`${s.kind} in ${s.phase}: ${s.detail}`);
  // Each seam goes to its own phase: the problems are worded with the phase, so faultsByPhase keeps them there.
  const problems = Object.entries(byPhase).flatMap(([, ps]) => ps);
  const owner: Record<string, string> = Object.fromEntries(phases.map((p) => [p, p]));
  return sendBack(problems, phases, owner, d.get("var:triesDesign"), "Merge");
});

// The library's check, after the merge: the validator's output (clean: every leaf has its table), the charts' texts
// and tables (ChartTexts' lint), and the whole model's events; faults go to the phases whose states they name. Once
// clean, a departure that changes the source's routes (routes: true) and has no answer yet goes to Gaps, once each.
const departureId = (r: any) => `gap:departure:${r?.process}/${r?.state}`;
export const Validate = observe(
  {
    watch: ["file:/out/logs/validate.txt", "file:/out/logs/layers.txt", "file:/out/logs/residue.json", "file:/out/logs/chart-texts.json", "file:/model/model.json", "file:/model/events.json", "file:/model/plan.json", "file:/model/answers.json", "var:processes", "var:stateToPhase", "var:triesDesign", "var:triesValidate", "var:textOnly", "var:gapRounds", "var:departuresAsked"],
  },
  (d) => {
    const validate = text(d.get("file:/out/logs/validate.txt"));
    if (!validate.trim()) return bounded(["out/logs/validate.txt is empty: run the validator on out/processes into it"], d.get("var:triesValidate"), "triesValidate", "valid");
    // v1 final (layered verification): layers 1 and 2 on the merged library, once the validator passes (the layers
    // need a chart the engine normalizes).
    const layers = text(d.get("file:/out/logs/layers.txt"));
    const valid = /^valid:/m.test(validate) && !/^(error|warning)/m.test(validate);
    if (valid && !/^routes: /m.test(layers)) return bounded(["out/logs/layers.txt holds no routes: line: run the layers (check.sh --routes --cases --paths-needed out) into it"], d.get("var:triesValidate"), "triesValidate", "valid");
    const residue = json(d.get("file:/out/logs/residue.json"));
    const problems = [
      ...chartProblems(validate, d.get("var:processes"), residue),
      ...chartTextProblems(json(d.get("file:/out/logs/chart-texts.json")), json(d.get("file:/model/model.json")), json(d.get("file:/model/events.json"))),
      ...eventProblems(json(d.get("file:/model/model.json")), json(d.get("file:/model/events.json")), (json(d.get("file:/out/logs/chart-texts.json"))?.states ?? []).map((s: any) => String(s?.state))),
      ...(valid ? layerFaults(layers).design.map((l) => `layers: ${l}`) : []),
    ];
    const phases = phasesOf(json(d.get("file:/model/plan.json"))).map((p) => p.id);
    if (problems.length) return sendBack(problems, phases, (d.get("var:stateToPhase") as any) ?? {}, d.get("var:triesDesign"), "Check");
    const answered = new Set(list(json(d.get("file:/model/answers.json"))).map((a) => String(a?.id)));
    const asked = list(d.get("var:departuresAsked")).map(String);
    const open = list(residue?.states).filter((r) => r?.kind === "departure" && r?.routes === true).map(departureId).filter((id) => !answered.has(id) && !asked.includes(id));
    if (open.length)
      return { event: "departures", facts: { reason: `Check: departures that change the source's routes go to the owner first: ${open.join(", ")}.` }, assign: { departuresAsked: [...asked, ...open], triesValidate: 0, triesDesign: 0 } };
    if (d.get("var:textOnly") === true) return { event: "kept", assign: { textOnly: false, triesDesign: 0, triesValidate: 0 } };
    if (Number(d.get("var:gapRounds") ?? 0) >= 1) return { event: "checked", assign: { redo: [], triesDesign: 0, triesValidate: 0 } }; // a new library: the paths again where it changed
    // v1 final (fz8/s1: the review found nothing and cost ~$0.36 with its Plan): one workflow in one phase with no
    // seams has no interaction between phases to miss, so the library goes to Make without a gap review.
    const plan = json(d.get("file:/model/plan.json"));
    if (list(plan?.workflows).length <= 1 && phases.length === 1 && !list(plan?.seams).length)
      return { event: "single", assign: { gapRounds: 1, redo: [], triesValidate: 0, triesDesign: 0 } };
    return { event: "valid", assign: { triesValidate: 0 } };
  },
);

// The gap review's work list: one list per phase of the plan; a non-empty one sends those phases back once.
function gapProblems(review: any, phases: string[]): string[] {
  if (!review || typeof review !== "object") return ["model/gap-review.json is missing or not JSON"];
  const problems: string[] = [];
  const lists = review.phases;
  if (!lists || typeof lists !== "object" || Array.isArray(lists)) return ['model/gap-review.json has no "phases": { "<phase>": [ … ] }'];
  for (const id of phases) if (!Array.isArray(lists[id])) problems.push(`model/gap-review.json gives phase ${id} no list ([] when it has nothing to do)`);
  for (const id of Object.keys(lists)) if (!phases.includes(id)) problems.push(`model/gap-review.json names ${id}, not a phase of the plan`);
  for (const [id, items] of Object.entries(lists)) for (const it of list(items)) if (!norm((it as any)?.what)) problems.push(`model/gap-review.json: an item of ${id} has no what`);
  return problems;
}
export const GapReview = observe({ watch: ["file:/model/gap-review.json", "file:/model/plan.json", "var:gapRounds", "var:triesGap"] }, (d) => {
  const review = json(d.get("file:/model/gap-review.json"));
  const phases = phasesOf(json(d.get("file:/model/plan.json"))).map((p) => p.id);
  const r = bounded(gapProblems(review, phases), d.get("var:triesGap"), "triesGap", "reviewed");
  if (r.event !== "reviewed") return r;
  const work = Object.entries(review.phases as Record<string, any[]>).filter(([, items]) => list(items).length);
  if (work.length && Number(d.get("var:gapRounds") ?? 0) < 1) {
    const detailReasons = Object.fromEntries(work.map(([id, items]) => [id, `Gap review: ${list(items).map((it) => `${norm(it?.kind)}: ${norm(it?.what)}${list(it?.lines).length ? ` (lines ${JSON.stringify(it.lines)})` : ""}`).join("; ")}.`]));
    const reason = `Gap review: work for ${work.map(([id]) => id).join(", ")}.`;
    return { event: "sendBack", facts: { reason }, assign: { gapRounds: 1, triesGap: 0, detailRedo: work.map(([id]) => id), detailReasons } };
  }
  return { event: "reviewed", assign: { gapRounds: 1, triesGap: 0, triesDesign: 0, redo: [] } };
});

// A round with no Paths child (the chart changed no route, ask or rule) goes on at once.
const joinOrSkip = (d: { get(k: string): unknown }, keys: unknown, ok: string, none: string) =>
  Array.isArray(keys) && !keys.length ? none : join(d, keys, ok);
// The paths' child's join: a chart fault it found and proved goes to Draw with its reason and fix, before Verify
// (fz5/s3 finding 1), at most twice in a run; after that the paths go on to Verify as they are.
function pathsJoin(d: { get(k: string): unknown }, keys: unknown) {
  const r = joinOrSkip(d, keys, "built", "built");
  if (r !== "built" || !list(keys).some((k) => String(k).startsWith("paths-"))) return r;
  const fault = json(d.get("shared:/build/paths.json"))?.chartFault;
  const n = Number(d.get("var:chartFaults") ?? 0);
  if (!fault || !norm(fault.reason) || n >= 2) return r;
  const paths = list(fault.paths).map(String).join(", ");
  const reason = `Paths found a chart fault${paths ? ` (failing: ${paths})` : ""}: ${norm(fault.reason)}${norm(fault.fix) ? ` Fix it proved: ${norm(fault.fix)}` : ""}`;
  return { event: "chartFault", facts: { reason }, assign: { chartFaults: n + 1 } };
}
export const Build = observe(
  { watch: ["job:*", "var:buildPending", "var:chartFaults", "shared:/failures/paths.md", "shared:/build/paths.json"] },
  (d) => pathsJoin(d, d.get("var:buildPending")),
);
export const Assemble = observe({ watch: ["var:libraryDigest"] }, (d) => (d.get("var:libraryDigest") !== undefined ? "assembled" : undefined));
// A passing path with no trace fails the run: its coverage would read as untaken (fz4/s1 finding 1).
export const Measure = observe({ watch: ["var:measured", "var:untraced"] }, (d) => {
  if (d.get("var:measured") !== true) return undefined;
  const untraced = list(d.get("var:untraced")).map(String);
  if (!untraced.length) return "measured";
  return { event: "failed", facts: { reason: `Check: passing paths with no trace in out/logs/check/: ${untraced.join(", ")}. Verify keeps the check's out/logs/check/<path>.trace.json as its outputs.` } };
});

// --- Verify, Report, Outcome

const PATH_LINE = /^(PASS|FAIL|REFUSED|NOT ENDED|AMBIGUOUS|VALIDATE FAILED|BUILD FAILED)\b/;

/** The summary's verdict: passing path lines, the others, and lint lines (MAPPING.md's own wait for Report, which writes it). */
function summaryOf(summary: string) {
  const lines = summary.split("\n").filter((l) => l.trim());
  const pass = lines.filter((l) => /^PASS\b/.test(l));
  const bad = lines.filter((l) => PATH_LINE.test(l) && !/^PASS\b/.test(l));
  const lint = lines.filter((l) => !PATH_LINE.test(l) && !/^\s/.test(l) && !/^validate: ok/.test(l) && !/^MAPPING\.md/.test(l) && !/^(error|warning) /.test(l) && !/^(routes|cases): /.test(l) && !/^ROUTE +REPLAY\b/.test(l));
  return { pass, bad, lint };
}

// A send-back out of Prove (to the chart's design or to the paths), counted in verifyRounds: the third round ends the
// run unverified, and so does the same send-back as the last one over the same library (the stage sent back changed
// nothing, and another round would repeat it).
function proveSendBack(d: any, fault: string, lines: string[], reason: string, extra: Record<string, unknown> = {}) {
  const rounds = Number(d.get("var:verifyRounds") ?? 0) + 1;
  const send = { fault, lines: [...lines].sort(), digest: String(d.get("var:libraryDigest") ?? "") };
  const last = d.get("var:lastSendBack") as any;
  if (last && last.fault === send.fault && last.digest === send.digest && JSON.stringify(last.lines) === JSON.stringify(send.lines))
    return { event: "roundsOut", facts: { reason: `Check: the same send-back to ${send.fault} again, with nothing changed in the library since the last one: unverified. ${reason}` }, assign: { verified: false, verifyRounds: rounds, triesVerify: 0 } };
  if (rounds >= 3) return { event: "roundsOut", facts: { reason }, assign: { verified: false, verifyRounds: rounds, triesVerify: 0 } };
  return { event: ROUTE_BY_FAULT[fault], facts: { reason }, assign: { verifyRounds: rounds, redo: REDO_BY_FAULT[fault], triesVerify: 0, lastSendBack: send, ...extra } };
}

// The check ran once this round in its own state (fz6: no agent waits on it, Verify only reads its summary).
// v1 final (layered verification): check.sh runs layers 1 and 2 before any path and stops on a finding (LAYERS
// FAILED). Those lines need no judgement: a route or rule fault goes to the design (Draw: the phase whose state the
// line names, with the leaf and the case), a hand case missing from processes/cases.json to the paths (Make). No
// agent reads them; Verify judges only the paths' own lines.
export const Check = observe(
  { watch: ["file:/out/logs/check/summary.txt", "file:/out/logs/check/exit.txt", "var:triesCheck", "var:verifyRounds", "var:libraryDigest", "var:lastSendBack"] },
  (d) => {
    const summary = text(d.get("file:/out/logs/check/summary.txt"));
    const r = bounded(
      [
        ...(summary.trim() ? [] : ["out/logs/check/summary.txt is missing: copy out/logs/check/run.txt there when the check stopped early"]),
        ...(text(d.get("file:/out/logs/check/exit.txt")).trim() ? [] : ["out/logs/check/exit.txt is missing: write the check's exit status"]),
      ],
      d.get("var:triesCheck"),
      "triesCheck",
      "checked",
    );
    if (r.event !== "checked" || !/^LAYERS FAILED/m.test(summary)) return r;
    const { design, cases } = layerFaults(summary);
    if (design.length)
      return proveSendBack(d, "chart", design, `Check (layers): ${brief(design).join("; ")}. A route or rule fault of the chart, found without a run: change the states these lines name so that the case named holds as the source says.`, { triesCheck: 0 });
    if (cases.length)
      return proveSendBack(d, "paths", cases, `Check (layers): ${brief(cases).join("; ")}. Write in out/processes/cases.json a case for each rule named, with the inputs that make it hold and the event it sends.`, { triesCheck: 0 });
    return r;
  },
);
// v1 final: the check ran out of time (fz7c/s1: 65 minutes, no export). The handler kept what it had; Report exports it.
export const CheckTimedOut = observe({ watch: ["var:checkTimedOut"] }, (d) => (d.get("var:checkTimedOut") !== undefined ? "outOfTime" : undefined));

// The state each NOT ENDED line stopped in: check.sh's "waits on nothing: <state>", else the root line of inspect's
// lines below it, else the form it waits on.
function stoppedStates(summary: string): { line: string; state: string }[] {
  const lines = summary.split("\n");
  const out: { line: string; state: string }[] = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (!/^NOT ENDED\b/.test(l)) continue;
    let state = /waits on nothing: ([^;)]+)/.exec(l)?.[1]?.trim() ?? "";
    for (let j = i + 1; !state && j < lines.length && /^\s/.test(lines[j]); j++) state = /^\s+root: (\S+)/.exec(lines[j])?.[1] ?? "";
    if (!state) state = /form (\S+) \(/.exec(l)?.[1] ?? "";
    out.push({ line: l, state });
  }
  return out;
}
// A verdict that finds nothing wrong while paths fail sends the work back unchanged (fz7c/s1): refused.
const NO_DEFECT = /\b(no (defect|fault|error|bug|problem)s? (was |were )?(found|seen)|nothing (is )?wrong|found nothing|looks (correct|fine|right)|as (it is|they are)|unchanged)\b/i;
export const Verify = observe(
  { watch: ["file:/out/logs/check/summary.txt", "file:/model/verify.json", "var:verifyRounds", "var:triesVerify", "var:libraryDigest", "var:lastSendBack"] },
  (d) => {
    const summary = text(d.get("file:/out/logs/check/summary.txt"));
    const { pass, bad, lint } = summaryOf(summary);
    if (pass.length && !bad.length && !lint.length) return { event: "verified", assign: { verified: true, triesVerify: 0 } };
    // Every path passed and only description lines remain: Chart rewords in place; the paths are kept.
    if (pass.length && !bad.length) {
      const rounds = Number(d.get("var:verifyRounds") ?? 0) + 1;
      const reason = `Check: texts only, every path passed: ${lint.slice(0, 4).join("; ")}. Change only the texts these lines name (events, outcomes, descriptions): no key, transition or data, so the paths are kept.`;
      if (rounds >= 3) return { event: "roundsOut", facts: { reason }, assign: { verified: false, verifyRounds: rounds, triesVerify: 0 } };
      return { event: "toChart", facts: { reason }, assign: { verifyRounds: rounds, textOnly: true, triesVerify: 0 } };
    }
    const verdict = json(d.get("file:/model/verify.json"));
    const problems: string[] = [];
    if (!verdict || !FAULTS.includes(verdict.fault))
      problems.push(`the summary has failing lines (${[...bad, ...lint].slice(0, 3).join(" | ") || "no path line at all"}), so model/verify.json's fault must be one of ${FAULTS.join(", ")}, not "${verdict?.fault}"`);
    if (verdict && NO_DEFECT.test(norm(verdict.reason)))
      problems.push(`model/verify.json's reason ("${norm(verdict.reason).slice(0, 100)}") finds nothing wrong while paths fail: name what is wrong and the change that fixes it, read from the failing paths' logs (out/logs/check/<path>.txt) and inspect's lines in the summary`);
    // Every path stopped, all in one state: the chart's structure (a leaf whose form never opens, a leaf with no
    // table or a rule that never holds), never the paths alone.
    const stopped = stoppedStates(summary);
    const states = [...new Set(stopped.map((s) => s.state))];
    const structural = !pass.length && bad.length > 0 && stopped.length === bad.length && states.length === 1 && states[0] !== "";
    if (structural && verdict?.fault !== "chart")
      problems.push(`every path is NOT ENDED in the same state, ${states[0]}: a likely structural fault of the chart (forms not opening, a leaf without its table, a rule that never holds), so the fault is chart, with the fix for ${states[0]}, not "${verdict?.fault}"`);
    if (problems.length) return bounded(problems, d.get("var:triesVerify"), "triesVerify", "verified");
    const structuralNote = structural ? ` Every path is NOT ENDED in ${states[0]}: a likely structural fault (forms not opening, a leaf without its table, a rule that never holds).` : "";
    const reason = `Check: ${[...bad, ...lint].slice(0, 4).join("; ") || "no path ran"}.${structuralNote} ${norm(verdict.reason)}`.trim();
    // Counted, and refused when it repeats the last one over the same library (proveSendBack). v1 final (layered
    // verification): what layers 1 and 2 prove never reaches here (Check routes their lines); these are path faults.
    return proveSendBack(d, String(verdict.fault), [...bad, ...lint], reason);
  },
);

function reportProblems(mapping: string, result: string, lint: string, summary: string, model: any, answers: any, exportedTo: unknown, target: unknown): string[] {
  const problems: string[] = [];
  // The exported summary is current: the check's MAPPING.md lines (written before MAPPING.md existed) replaced by the lint's.
  const stale = summary.split("\n").filter((l) => /^MAPPING\.md/.test(l) && !/^MAPPING\.md: ok/.test(l));
  if (stale.length) problems.push(`out/logs/check/summary.txt still holds the check's MAPPING.md lines ("${stale[0].slice(0, 80)}"): replace them with out/logs/mapping.txt's`);
  else if (!/^MAPPING\.md: ok/m.test(summary)) problems.push("out/logs/check/summary.txt does not hold the lint's MAPPING.md: ok");
  if (/^MAPPING\.md(: missing| lacks)/m.test(result)) problems.push("RESULT.md quotes the summary from before MAPPING.md: quote the current out/logs/check/summary.txt");
  if (!mapping.trim()) problems.push("out/MAPPING.md is empty");
  if (!result.trim()) problems.push("out/RESULT.md is empty");
  // v1 final (data scopes): the processes' interactions, read off the definitions (cli sequence), as a Mermaid diagram.
  else if (!/^## Sequence/m.test(result) || !/```mermaid\s*\n(%%[^\n]*\n)?sequenceDiagram/.test(result)) problems.push("RESULT.md has no ## Sequence section holding `node <fsmCli> sequence out/processes` in a ```mermaid block");
  for (const e of list(model?.states?.ends)) if (!mapping.includes(`\`${e?.name}\``)) problems.push(`MAPPING.md does not name the end \`${e?.name}\``);
  for (const l of list(model?.states?.loops)) {
    const named = [l?.from, l?.back].every((s) => new RegExp(`\\b${String(s).replace(/[^A-Za-z0-9_]/g, "")}\\b`).test(mapping));
    if (!named) problems.push(`MAPPING.md does not name the loop from ${l?.from} back to ${l?.back}`);
  }
  for (const a of list(answers)) if (!result.includes(String(a?.id))) problems.push(`RESULT.md does not list the question ${a?.id} with its answer, kind and who answered`);
  // fz8 (small fixes, fz7/s1): a merged duplicate is listed once, in its kept question's row, never as a row of its own.
  for (const a of list(answers))
    if (a?.mergedWith && result.split("\n").some((l) => l.replace(/`/g, "").startsWith(`| ${a.id} |`)))
      problems.push(`RESULT.md lists ${a.id} as a row of its own: it was merged with ${a.mergedWith}, so name it in that row's id cell (\`${a.mergedWith} (also ${a.id})\`)`);
  if (!/MAPPING\.md: ok/.test(lint)) problems.push(`out/logs/mapping.txt does not hold "MAPPING.md: ok": ${norm(lint).slice(0, 200) || "empty"}`);
  if (norm(exportedTo).replace(/\/+$/, "") !== norm(target).replace(/\/+$/, "")) problems.push(`exportedTo is "${norm(exportedTo)}", not the target`);
  return problems;
}

export const Report = observe(
  {
    watch: ["file:/out/MAPPING.md", "file:/out/RESULT.md", "file:/out/logs/mapping.txt", "file:/out/logs/check/summary.txt", "file:/model/model.json", "file:/model/answers.json", "var:exportedTo", "var:target", "var:triesReport"],
  },
  (d) =>
    bounded(
      reportProblems(
        text(d.get("file:/out/MAPPING.md")),
        text(d.get("file:/out/RESULT.md")),
        text(d.get("file:/out/logs/mapping.txt")),
        text(d.get("file:/out/logs/check/summary.txt")),
        json(d.get("file:/model/model.json")),
        json(d.get("file:/model/answers.json")),
        d.get("var:exportedTo"),
        d.get("var:target"),
      ),
      d.get("var:triesReport"),
      "triesReport",
      "reported",
    ),
);

export const Outcome = observe({ watch: ["var:verified"] }, (d) => (d.get("var:verified") === true ? "formalized" : "unverified"));
