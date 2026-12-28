// Formalize's triggers: one per leaf, named as the state. Every agent stage is followed by its check, here, in code:
// a failed check sends the work back with facts.reason ("Check: …"), and the third failure ends the run on checkFailed.
import { observe } from "@statewalker/fsm.process/triggers";
import {
  agentEventProblems,
  chartProblems,
  DATA_SCOPE,
  ENGINE_EVENTS,
  ENGINE_SENDERS,
  eventProblems,
  roleNames,
  roleSubject,
  TWO_FACTS,
  unquoted,
} from "../lib/checks.ts";
import { faultsByPhase, phasesOf, planProblems } from "../lib/merge.ts";

type Request = { status: string; answer?: { value?: any; reason?: string } };
type Job = { status: string; outcome?: { status?: string; event?: string } };

const REVISE = "revise";
const CHECK_FAILED = "checkFailed";
const KINDS = [
  "entity",
  "step",
  "decision",
  "wait",
  "loop",
  "end",
  "actor",
  "artifact",
  "system",
  "rule",
  "context",
];
// v1.1 (static verification): a finding is the chart's (Detail) or a hand case's (Paths); there is no code stage.
const ROUTE_BY_FAULT: Record<string, string> = { chart: "toChart", paths: "toPaths" };
const REDO_BY_FAULT: Record<string, string[]> = { chart: [], paths: ["paths"] };

const text = (v: unknown): string =>
  typeof v === "string"
    ? v
    : v && typeof v === "object" && "content" in (v as any)
      ? String((v as any).content)
      : "";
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
const norm = (s: unknown) =>
  String(s ?? "")
    .replace(/\s+/g, " ")
    .trim();
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const brief = (problems: string[]) =>
  problems.length > 8 ? [...problems.slice(0, 8), `and ${problems.length - 8} more`] : problems;

// v1.1 (static verification): check.sh --static's finding lines (static.mjs): `ERROR <layer> <kind> <where>: <reason>`
// or `warn  …`, layer VALID (validate --strict), REACH (reachability with witnesses), RULE (triggers), DATA (data flow
// along routes). An error is the design's (the Detail of the phase owning the state it names); a rule the check could
// not prove because it reads several inputs together (NO CASE naming processes/cases.json, or unproved) is the hand
// cases' writer's (Paths writes cases.json). Warnings send nothing back.
const STATIC_LINE = /^(ERROR|warn)\s+(VALID|REACH|RULE|DATA)\s+(\S.*)$/;
const NEEDS_CASE =
  /^(ERROR|warn)\s+RULE\s+NO CASE\s.*(give a case in processes\/cases\.json|unproved)/;
// v1.2: a data-scope warning the strict validator makes an error (`ERROR VALID D5 (strict)`) is advisory (scope).
const SCOPE_STRICT = /^ERROR\s+VALID\s+[DX]\d+ \(strict\)/;
function layerFaults(
  output: string,
  withValid = true,
): { design: string[]; cases: string[]; warnings: string[]; scope: string[] } {
  const design: string[] = [];
  const cases: string[] = [];
  const warnings: string[] = [];
  const scope: string[] = [];
  for (const l of output.split("\n")) {
    const m = STATIC_LINE.exec(l);
    if (!m) continue;
    const line = l.replace(/\s{2,}/g, " ").trim();
    if (SCOPE_STRICT.test(l)) scope.push(line);
    else if (NEEDS_CASE.test(l)) cases.push(line);
    else if (m[1] === "ERROR" && (withValid || m[2] !== "VALID")) design.push(line);
    else if (m[1] !== "ERROR") warnings.push(line);
  }
  return { design, cases, warnings, scope };
}

// The bounded check every agent stage shares: one counter per checked state, reset when the state succeeds.
function bounded(problems: string[], tries: unknown, counter: string, ok: string) {
  if (!problems.length) return { event: ok, assign: { [counter]: 0 } };
  const n = Number(tries ?? 0) + 1;
  const reason = `Check: ${brief(problems).join("; ")}.`;
  return n >= 3
    ? { event: CHECK_FAILED, facts: { reason } }
    : { event: REVISE, facts: { reason }, assign: { [counter]: n } };
}

// v1.1 (ANALYSIS.md §3, first improvement): a check that is not certain (a lint, a heuristic) is advisory: its
// problem starts with "advisory: ". The stage contests one with a reason (Detail's contested.json, merged into
// out/logs/contested.json: [{ check, reason }], check a part of the problem's text); a contested advisory problem, or one still standing at the stage's bound with no certain problem beside it,
// no longer sends the work back: it is recorded in advisories, which Verify sees and RESULT.md lists. Validator errors,
// unparseable files and missing outputs stay hard refusals.
const ADVISORY = "advisory: ";
const advisory = (p: string) => `${ADVISORY}${p}`;
function triage(problems: string[], contested: unknown, atBound: boolean, stage: string) {
  const contests = list(contested).filter(
    (c: any) => norm(c?.check).length >= 12 && norm(c?.reason).length >= 12,
  );
  const keep: string[] = [];
  const recorded: { stage: string; check: string; reason: string }[] = [];
  for (const p of problems) {
    if (!p.startsWith(ADVISORY)) {
      keep.push(p);
      continue;
    }
    const c = contests.find((c: any) => norm(p).includes(norm(c.check)));
    if (c)
      recorded.push({
        stage,
        check: p.slice(ADVISORY.length, 400),
        reason: `contested: ${norm((c as any).reason).slice(0, 300)}`,
      });
    else keep.push(p);
  }
  if (atBound && keep.length && keep.every((p) => p.startsWith(ADVISORY))) {
    for (const p of keep)
      recorded.push({
        stage,
        check: p.slice(ADVISORY.length, 400),
        reason: "still standing at the stage's bound: left to Verify",
      });
    keep.length = 0;
  }
  return { keep, recorded };
}
/** A trigger's result with the advisory problems it recorded added to advisories (deduplicated by check). */
function noting(
  result: any,
  recorded: { stage: string; check: string; reason: string }[],
  before: unknown,
) {
  if (!recorded.length || !result) return result;
  const old = list(before);
  const all = [...old, ...recorded.filter((r) => !old.some((o: any) => o?.check === r.check))];
  return typeof result === "string"
    ? { event: result, assign: { advisories: all } }
    : { ...result, assign: { ...(result.assign ?? {}), advisories: all } };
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
  return norm(t)
    ? "copied"
    : { event: "failed", facts: { reason: "source.md is empty: the source could not be read." } };
});

export const NumberLines = observe({ watch: ["file:/source.lines.md"] }, (d) =>
  d.get("file:/source.lines.md") !== undefined ? "numbered" : undefined,
);

function inventoryProblems(source: string, inv: any): string[] {
  const problems: string[] = [];
  if (!inv || typeof inv !== "object")
    return ["model/inventory.json is not a JSON object { items, lines }"];
  const items = list(inv.items);
  if (!items.length) problems.push("items is empty");
  const ids = new Set<string>();
  const src = norm(source);
  for (const it of items) {
    const id = String(it?.id ?? "");
    if (!id) {
      problems.push("an item has no id");
      continue;
    }
    if (ids.has(id)) problems.push(`item id ${id} is used twice`);
    ids.add(id);
    if (!KINDS.includes(it.kind))
      problems.push(`item ${id} has kind "${it.kind}", not one of ${KINDS.join(", ")}`);
    if (!norm(it.quote)) problems.push(`item ${id} has no quote`);
    else if (!src.includes(norm(it.quote)))
      problems.push(
        `item ${id}'s quote "${String(it.quote).slice(0, 60)}" does not occur in source.md`,
      );
  }
  const lines = list(inv.lines);
  const byLine = new Map<number, any>();
  for (const l of lines) byLine.set(Number(l?.line), l);
  const covered = new Set<string>();
  source.split("\n").forEach((line, i) => {
    if (!line.trim()) return;
    const entry = byLine.get(i + 1);
    if (!entry) {
      problems.push(`line ${i + 1} is neither covered nor ignored`);
      return;
    }
    const its = list(entry.items);
    if (its.length) {
      for (const id of its) {
        if (!ids.has(String(id)))
          problems.push(`line ${i + 1} names item ${id}, which items does not list`);
        covered.add(String(id));
      }
    } else if (!norm(entry.ignored))
      problems.push(`line ${i + 1} has no items and no reason for being ignored`);
  });
  for (const id of ids) if (!covered.has(id)) problems.push(`item ${id} is covered by no line`);
  for (const it of items)
    if (it?.kind === "entity" && !list(it.facts).some((f) => norm(f)))
      problems.push(`entity ${it.id} lists no observed facts`);
  // Process kinds: each process names its items; a lifecycle names the entity whose states it holds.
  const procs = inv.processes;
  if (!Array.isArray(procs) || !procs.length)
    problems.push("processes is empty: name each lifecycle and workflow");
  const byId = new Map(items.map((it) => [String(it?.id), it]));
  for (const p of list(procs)) {
    const name = norm(p?.name) || "(unnamed)";
    if (!["lifecycle", "workflow"].includes(p?.kind))
      problems.push(`process ${name} has kind "${p?.kind}", not lifecycle or workflow`);
    const from = list(p?.from).map(String);
    if (!from.length) problems.push(`process ${name} names no items`);
    for (const id of from)
      if (!ids.has(id))
        problems.push(`process ${name} names item ${id}, which items does not list`);
    if (p?.kind === "lifecycle" && byId.get(String(p?.entity))?.kind !== "entity")
      problems.push(`lifecycle ${name} names no entity item (entity: "${p?.entity ?? ""}")`);
  }
  return problems;
}

export const Inventory = observe(
  { watch: ["file:/source.md", "file:/model/inventory.json", "var:triesInventory"] },
  (d) =>
    bounded(
      inventoryProblems(text(d.get("file:/source.md")), json(d.get("file:/model/inventory.json"))),
      d.get("var:triesInventory"),
      "triesInventory",
      "listed",
    ),
);

// --- Analyse (join), Gaps, Answerer

export const Analyse = observe(
  {
    watch: [
      "job:*",
      "var:pending",
      "shared:/failures/cast.md",
      "shared:/failures/data.md",
      "shared:/failures/outside.md",
      "shared:/failures/states.md",
    ],
  },
  (d) => join(d, d.get("var:pending"), "analysed"),
);

// Three analysis rounds at most (the first, then two more): a round of questions or a redo of States each takes one.
// A role a step names but no state has is States' omission: States runs again with the reason (redoStates), before
// any question is asked; when the rounds are spent with the omission still there, the stage's check failed.
const ANALYSE_ROUNDS = 3;
// Questions still open after the last analysis round are asked once more (askLast), never assumed unasked: their
// answers go straight into the model (Record), with no analysis round after them (fz2/s3, fz3/s1).
export const Gaps = observe(
  { watch: ["var:openQuestions", "var:omissions", "var:analyseRounds", "var:lastAsked"] },
  (d) => {
    const open = Number(d.get("var:openQuestions") ?? 0);
    const omissions = list(d.get("var:omissions")).map(String);
    const round = Number(d.get("var:analyseRounds") ?? 1);
    if (omissions.length) {
      const reason = `Check: ${brief(omissions).join("; ")}.`;
      if (round < ANALYSE_ROUNDS)
        return { event: "redoStates", facts: { reason }, assign: { statesRedo: reason } };
      return {
        event: CHECK_FAILED,
        facts: { reason: `Check: states: ${brief(omissions).join("; ")}, after ${round} rounds.` },
      };
    }
    if (open > 0 && round < ANALYSE_ROUNDS) return "ask";
    if (open > 0 && d.get("var:lastAsked") !== true)
      return { event: "askLast", assign: { lastRound: true } };
    return "settled";
  },
);

export const Answerer = observe({ watch: ["var:answerer"] }, (d) =>
  d.get("var:answerer") === "person" ? "byPerson" : "byAgent",
);

// --- Owner (agent), OwnerForm (person), Record

function ownerProblems(questions: any, answers: any): string[] {
  const qs = list(questions?.questions);
  const given = list(answers?.answers);
  if (!answers || !Array.isArray(answers.answers))
    return ["model/round-answers.json is not { answers: [{ id, answer, reason? }] }"];
  const problems: string[] = [];
  const known = new Set(qs.map((q) => String(q.id)));
  for (const a of given) {
    if (!known.has(String(a?.id))) problems.push(`answer ${a?.id} names no open question`);
    if (!norm(a?.answer)) problems.push(`answer ${a?.id} is empty`);
    else if (/^assume\b/i.test(norm(a.answer)) && !norm(a.reason))
      problems.push(`answer ${a?.id} assumes without a reason`);
  }
  for (const q of qs)
    if (!given.some((a) => String(a?.id) === String(q.id)))
      problems.push(`question ${q.id} has no answer`);
  return problems;
}

export const Owner = observe(
  { watch: ["file:/model/questions.json", "file:/model/round-answers.json", "var:triesOwner"] },
  (d) =>
    bounded(
      ownerProblems(
        json(d.get("file:/model/questions.json")),
        json(d.get("file:/model/round-answers.json")),
      ),
      d.get("var:triesOwner"),
      "triesOwner",
      "answered",
    ),
);

export const OwnerForm = observe({ watch: ["form:answers", "file:/model/questions.json"] }, (d) => {
  const r = d.get("form:answers") as Request | undefined;
  if (r?.status === "declined")
    return { event: "declined", assign: { ownerDeclined: true, note: "" } }; // no answers: assume for all
  if (r?.status !== "answered") return undefined;
  const known = new Set(
    list(json(d.get("file:/model/questions.json"))?.questions).map((q) => String(q.id)),
  );
  const raw = String(r.answer?.value?.answers ?? "");
  let given: { id: string; answer: string; kind: string }[] = [];
  const parsed = json(raw);
  if (Array.isArray(parsed)) {
    given = parsed
      .filter((a) => known.has(String(a?.id)) && norm(a?.answer))
      .map((a) => ({
        id: String(a.id),
        answer: norm(a.answer),
        kind: a?.kind === "fact" ? "fact" : "assume",
      }));
  } else {
    // Lines "<id>: <answer>" too; ids hold colons themselves (gap:no-role:X): the longest open id a line starts with.
    const ids = [...known].sort((x, y) => y.length - x.length);
    given = raw
      .split("\n")
      .map((l) => l.trim())
      .flatMap((l) => {
        const id = ids.find((i) => l.startsWith(`${i}:`));
        const answer = id ? l.slice(id.length + 1).trim() : "";
        return id && answer
          ? [{ id, answer, kind: /^assume\b/i.test(answer) ? "assume" : "fact" }]
          : [];
      });
  }
  if (!given.length)
    return {
      event: "unusable",
      assign: {
        note: "No answer named an open question: give a JSON list of { id, answer, kind } with the ids below.",
      },
    };
  return { event: "answered", assign: { formAnswers: given, note: "", ownerDeclined: false } };
});

// A round of answers runs every analysis again: no redo of States alone is pending.
export const Record = observe({ watch: ["var:rounds", "var:lastRound", "var:lastAsked"] }, (d) => {
  if (d.get("var:rounds") === undefined) return undefined;
  if (d.get("var:lastRound") === true)
    return d.get("var:lastAsked") === true
      ? { event: "recordedLast", assign: { statesRedo: "", lastRound: false } }
      : undefined;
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
  return defaultSpellings(param.default).find((v) =>
    new RegExp(`(^|[^A-Za-z0-9.,])${escapeRe(v)}(?![A-Za-z0-9]|[.,]\\d)`, "i").test(t),
  );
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
const TABLE_FEATURE =
  /\b(spawn|child|children|fan.?out|join|compos|form|message|default|show|display|write|hand|shared|result)/i;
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
    if (new RegExp(`${form}\\s*[!=]=\\s*${v}|${v}\\s*[!=]=\\s*${form}`).test(when))
      return `forms.${f.ask}.value.${f.field} with vars.${f.var}`;
  }
  return undefined;
}
// v1.1 (v1/s1: the lint dropped a comparison the expert had asked for): an answered states:condition:<State> whose
// answer does not name the question's recommended choice (the source's own reading) is the stricter reading, and the
// comparison it asks for is no invented condition. An "assume: …" answer or one naming the recommended choice is not.
const optionWords = (v: unknown) =>
  ` ${String(v ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()} `;
function stricterConditions(answers: any): Map<string, string> {
  const out = new Map<string, string>();
  for (const a of list(answers)) {
    const m = /^states:condition:([A-Za-z0-9_]+)$/.exec(String(a?.id ?? ""));
    if (!m || a?.kind === "assume" || /^\s*assume\b/i.test(String(a?.answer ?? ""))) continue;
    const rec = optionWords(a?.recommended).trim();
    const lenient = rec
      ? optionWords(a?.answer).includes(` ${rec} `) ||
        optionWords(a?.answer).startsWith(` ${rec.split(" ")[0]} `)
      : /^\s*yes\b/i.test(String(a?.answer ?? ""));
    if (!lenient) out.set(m[1], String(a.id));
  }
  return out;
}
function tableProblems(texts: any, answers?: any): string[] {
  const problems: string[] = [];
  const stricter = stricterConditions(answers);
  const residue = texts?.residue;
  if (!residue || residue.unreadable)
    return [
      'out/logs/residue.json is missing or not JSON: { "states": [{ process, state, kind, reason }] }',
    ];
  const leaves = list(texts.leaves);
  const byKey = new Map(leaves.map((l) => [`${l.proc}/${l.state}`, l]));
  const owed = new Map(list(residue.states).map((r) => [`${r?.process}/${r?.state}`, r]));
  for (const [key, r] of owed) {
    const leaf = byKey.get(key);
    if (!leaf) problems.push(`out/logs/residue.json names ${key}, which is no leaf of the charts`);
    if (!RESIDUE_KINDS.includes(String(r?.kind)))
      problems.push(
        `out/logs/residue.json: ${key} has kind "${r?.kind}": the library is tables only, with no code (no rule, built, code or standin kind); express the behaviour in the leaf's table (\${}, defaults, spawn, write, rounds, the re-ask), or record what the tables cannot say as kind "departure" with its reason, and "routes": true when it changes the source's routes`,
      );
    if (norm(r?.reason).length < 12)
      problems.push(`out/logs/residue.json: ${key} gives no reason the tables cannot express it`);
    if (r?.routes !== undefined && typeof r.routes !== "boolean")
      problems.push(`out/logs/residue.json: ${key}'s routes is not true or false`);
    // Any kind: a reason that is a form showing the run's data is ${} and defaults (fz4 s3: the whole residue).
    if (
      /\bforms?\b[^.;]{0,60}\b(shows?|showing|displays?|presents?|lists?)\b[^.;]{0,40}\b(run|request|data|draft|item|variables?|answers?|values?|reason|comment)/i.test(
        norm(r?.reason),
      )
    )
      problems.push(
        advisory(
          `out/logs/residue.json: ${key} gives as its reason that a form shows the run's data: that is \${} in the form's message and fields' descriptions with defaults, and a re-asked form's last comment a variable its send-back rule sets (\${vars.<x>}); write the table and drop the entry`,
        ),
      );
    else if (norm(r?.reason).length >= 12) {
      const p = departureProblem(key, norm(r?.reason));
      if (p) problems.push(advisory(p));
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
  for (const st of list(texts?.sets))
    wrote(String(st?.proc), String(st?.target), String(st?.state));
  for (const leaf of leaves) {
    if (!leaf.agent) continue;
    // v1.1 (v1/s2): `event` too, but only against the states that can come before this one (its incoming routes):
    // an agent leaving the event the last one returned fails its first visit as any unchanged output does.
    const req = [
      ...list(leaf.outputs)
        .filter((o: any) => o.required)
        .map((o: any) => String(o.name)),
      ...list(leaf.fileOutputs)
        .filter((f: any) => f.required)
        .map((f: any) => `file:${f.path}`),
    ];
    for (const name of req) {
      const others = [...(writers.get(`${leaf.proc}/${name}`) ?? [])].filter(
        (s) =>
          s !== leaf.state &&
          (name !== "event" || !Array.isArray(leaf.before) || leaf.before.includes(s)),
      );
      if (others.length)
        problems.push(
          `processes/${leaf.proc}/process.fsm.json: ${leaf.state} requires output ${name.replace(/^file:/, "")}, which ${others.join(", ")} also writes: on a route through it the agent may keep that value and the visit fails ("declared outputs did not change"); make it "required": false and check its value in the rule`,
        );
    }
  }
  for (const leaf of leaves) {
    const key = `${leaf.proc}/${leaf.state}`;
    const where = `processes/${leaf.proc}/process.fsm.json: ${leaf.state}`;
    if (!leaf.table)
      problems.push(
        `${where} has no events table: every leaf has one (the library has no code); what the source says that a table cannot express is a departure in out/logs/residue.json, the leaf keeping its table`,
      );
    if (list(leaf.spawns).length && !leaf.spawn)
      problems.push(
        `${where} lists spawns but declares no spawn: give it a spawn (forEach, key, process, parameters) and join its children in the rules`,
      );
    // A computed shared or files path in a rule: the engine cannot watch it (validate's E1 for shared, fz5/s5 finding 1).
    for (const [i, rule] of list(leaf.table).entries())
      for (const c of list(rule?.computed))
        problems.push(
          `${where}.events[${i}] (${rule?.event}) reads ${c} by a computed path, which a rule cannot watch: compose it with a write (or pass it in a spawn) on entry and test the written file, or join on children`,
        );
    // A form leaf's guard on a field's value: the engine asks the form again when no rule holds, and shows the
    // message of the first rule testing it, so that rule says what a good answer is (no catch-all rule needed).
    if (!leaf.agent && list(leaf.asks).length)
      for (const [i, rule] of list(leaf.table).entries()) {
        const when = String(rule?.when ?? "");
        if (
          /\bforms\.\w+\.value\b/.test(when) &&
          /trim\(|size\(|!=\s*""|[<>]=?|matches\(|startsWith\(|endsWith\(|contains/.test(when) &&
          !rule?.message
        )
          problems.push(
            `${where}.events[${i}] (${rule?.event}) tests a field's value with no message: the engine asks the form again when no rule holds and shows that message, so say what a good answer is ("Give a reason that is not blank.")`,
          );
      }
    // fz7 (fz6/s1: "resubmitted" held only when the edit differed from what was sent back, which the source never
    // says): a rule comparing a form's answer with the variable its defaults pre-fill the field from.
    const answerId = stricter.get(String(leaf.state));
    let compares = false;
    for (const [i, rule] of list(leaf.table).entries()) {
      const p = inventedCondition(String(rule?.when ?? ""), list(leaf.prefilled));
      if (p) compares = true;
      if (p && !answerId)
        problems.push(
          advisory(
            `${where}.events[${i}] (${rule?.event}) compares ${p}, which the form's defaults pre-fill: a rule may not require the person to change what they were shown unless the source says so; drop the comparison (a stricter reading is a Gaps question)`,
          ),
        );
    }
    // v1.1: the expert asked for the stricter reading: the table compares, or a departure says why it cannot.
    if (answerId && list(leaf.prefilled).length && !compares && owed.get(key)?.kind !== "departure")
      problems.push(
        advisory(
          `${where}: the answer ${answerId} asks the stricter reading (the person must change what the form pre-fills), but no rule compares a pre-filled field with its variable: compare them in the rule that sends the work on (an unchanged answer is asked again), or record a departure for ${key} in out/logs/residue.json naming ${answerId}`,
        ),
      );
    if (!leaf.agent || !leaf.table) continue;
    if (!list(leaf.outputs).some((o: any) => o.name === "event"))
      problems.push(
        `${where}: an agent state declares an output event, so the agent names its event and the rules check the evidence`,
      );
    const untyped = list(leaf.outputs)
      .filter((o: any) => !o.schema && o.name !== "event")
      .map((o: any) => o.name); // event: the engine makes it the enum of the table's events
    if (untyped.length)
      problems.push(
        `${where}: outputs ${untyped.join(", ")} have no schema: give each a JSON Schema so the validator type-checks the rules`,
      );
    if (!leaf.rounds)
      problems.push(
        `${where}: an agent table needs rounds ({ max, onExhausted }) for its send-backs`,
      );
    if (!leaf.prompt)
      problems.push(
        `${where}: no prompts/${leaf.state}.md: Detail writes every agent state's prompt`,
      );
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
    const pieces = list(texts?.reads)
      .filter((r) => r?.proc === st?.proc && r?.of !== st?.target)
      .map((r) => String(r?.text ?? ""));
    if (!pieces.some((t) => expr.test(t) || word.test(t)))
      problems.push(
        `processes/${st.proc}/process.fsm.json: ${st.state}.${st.event} sets ${st.target}, which no rule, form text, write, spawn, prompt input or outcome reads: drop the set, or name the state or outcome that reads it`,
      );
  }
  return problems;
}
const FLAT_LEAVES = 12;
const FLAT_ROOT = "the root";
const FLAT_HOLDS = "holds";
const isFlatRoot = (p: string) => / holds \d+ leaves and no composite: /.test(p);
// fz6 (hierarchy): a composite (the root too) has a description and an outcome, which the engine shows every agent
// call inside it; an agent prompt reads only variables it or an ancestor declares as inputs, whose values it then shows.
function hierarchyProblems(texts: any): string[] {
  const problems: string[] = [];
  for (const c of list(texts?.composites)) {
    const missing = [c?.description ? "" : "description", c?.outcome ? "" : "outcome"].filter(
      Boolean,
    );
    if (missing.length)
      problems.push(
        `processes/${c.proc}/process.fsm.json: ${c.top ? "the root" : "composite"} ${c.state} has no ${missing.join(" and no ")}: say what its states do together and what they leave true (every agent call inside it is shown both)`,
      );
    // fz8 (fz6/s5: the root declared no outputs): a composite, the root of the library too, declares what its leaves
    // produce for later states or for the caller (a spawned child's root hands its result back by shared data instead).
    // v1 final (fz7/s3, fz8/s5 evaluations): a spawned child's root declares its result too, as outputs or as the
    // shared paths its manifest exports (what its parent reads back).
    const child = list(texts?.spawned).some((s) => s?.process === c.proc);
    const exports = list(texts?.procs).find((p) => p?.proc === c.proc)?.exports === true;
    if (c.outputs === false && !(c.top && child && exports))
      problems.push(
        `processes/${c.proc}/process.fsm.json: ${c.top ? "the root" : "composite"} ${c.state} declares no outputs: declare as outputs what its leaves write for ${c.top ? (child ? "the parent (or the shared paths it writes in process.json's exports)" : "the caller (the result files and variables)") : "later states"}, "required": false for what an exit leaves unwritten`,
      );
    // v1.3 (v12/s3: thirty leaves under the root, no phase): a root of many leaves and no composite is flat; its states
    // are grouped by the data they share (docs/data-scopes.md), which the plan's phases decide: Validate sends it to Plan.
    if (c.top) {
      const leaves = list(texts?.leaves).filter((l) => l?.proc === c.proc).length;
      const nested = list(texts?.composites).some((k) => k?.proc === c.proc && !k?.top);
      if (leaves > FLAT_LEAVES && !nested)
        problems.push(
          `processes/${c.proc}/process.fsm.json: ${FLAT_ROOT} ${c.state} ${FLAT_HOLDS} ${leaves} leaves and no composite: group the states that share data into phases, each a composite declaring the cells its states share and the outputs it hands on (docs/data-scopes.md); a plan of phases, not one phase of every state`,
        );
    }
    // a composite of one state groups nothing: the state alone, at its parent's level
    if (!c.top && Number(c?.children ?? 0) === 1)
      problems.push(
        `processes/${c.proc}/process.fsm.json: composite ${c.state} holds one state: put that state in its parent's place (group only states that share cells)`,
      );
  }
  // fz8 (fz6/s5): a spawned child's root declares every parameter as an input (its agents are shown the values), and
  // the spawn gives each required one.
  for (const s of list(texts?.spawned)) {
    const child = list(texts?.procs).find((p) => p?.proc === s?.process);
    if (!child) continue;
    const undeclared = list(child.params).filter((n) => !list(child.rootInputs).includes(n));
    if (undeclared.length)
      problems.push(
        `processes/${child.proc}/process.fsm.json: the root of ${child.proc}, which ${s.proc}/${s.state} spawns, does not declare ${undeclared.map((n: string) => `\`${n}\``).join(", ")} as inputs: declare every parameter in the root's inputs.variables, so each agent call inside it is shown its value`,
      );
    const missing = list(child.required).filter((n) => !list(s.given).includes(n));
    if (missing.length)
      problems.push(
        `processes/${s.proc}/process.fsm.json: ${s.state}'s spawn gives ${child.proc} no ${missing.join(", ")}, which its manifest requires: pass what the child's agents need in the spawn's parameters`,
      );
  }
  for (const leaf of list(texts?.leaves)) {
    if (!leaf?.agent) continue;
    const declared = new Set(list(leaf.inputs).map(String));
    const undeclared = list(leaf.reads)
      .map(String)
      .filter((n) => !declared.has(n));
    if (undeclared.length)
      problems.push(
        `processes/${leaf.proc}/prompts/${leaf.state}.md reads ${undeclared.map((n) => `\`${n}\``).join(", ")}, which neither ${leaf.state} nor a state above it declares as an input: declare it in the inputs of ${leaf.state}, or of the composite whose states all need it (the prompt then shows its value)`,
      );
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
    problems.push(
      `processes/${m.proc}/process.fsm.json: ${m.state} sets agent.model "${m.model}": name a tier (agent.tier: ${TIERS.join(", ")}) and an effort (agent.effort: ${EFFORTS.join(", ")}) instead, never a vendor's model`,
    );
  for (const leaf of list(texts?.leaves)) {
    if (!leaf?.agent) continue;
    // v1.3 (v12/s4: Aggregate and FindSpec inherited normal, medium for a lookup): each agent state sets its own.
    const missing = [
      TIERS.includes(String(leaf.ownTier)) ? "" : "agent.tier",
      EFFORTS.includes(String(leaf.ownEffort)) ? "" : "agent.effort",
    ].filter(Boolean);
    if (missing.length)
      problems.push(
        `processes/${leaf.proc}/process.fsm.json: agent state ${leaf.state} sets no ${missing.join(" and no ")} of its own${leaf.tier ? ` (it inherits ${leaf.tier}, ${leaf.effort ?? "no effort"})` : ""}: give every agent state its own tier and effort for its work (small, low: lookups, extraction, copying, checks with clear rules; normal, medium: writing, judging against rules; big, high: design, modelling, code across files), never left inherited`,
      );
  }
  return problems;
}
function chartTextProblems(texts: any, model: any, events: any, answers?: any): string[] {
  if (!texts || !Array.isArray(texts.events))
    return ["out/logs/chart-texts.json is missing: the charts could not be read"];
  const problems: string[] = list(texts.unreadable).map(
    (u) => `cannot read ${u}: write valid JSON`,
  );
  problems.push(...tableProblems(texts, answers));
  problems.push(...unreadSets(texts));
  problems.push(...hierarchyProblems(texts));
  problems.push(...tierProblems(texts));
  // v1.3: an agent's event list is exactly what its rules accept from claims (Detail checks it first).
  problems.push(
    ...agentEventProblems(
      list(texts.leaves).map((l: any) => ({
        proc: l?.proc,
        state: String(l?.state),
        agent: !!l?.agent,
        table: l?.table ?? null,
      })),
    ),
  );
  const names = roleNames(list(model?.cast?.roles));
  const senderOf = new Map(
    list(events?.events).map((e) => [`${e?.state}.${e?.event}`, String(e?.sender ?? "")]),
  );
  const params = [
    ...list(texts.parameters),
    ...list(model?.data?.parameters)
      .filter((p) => p?.default !== undefined)
      .map((p) => ({ name: String(p.name), default: p.default })),
  ].filter((p) => p?.name);
  for (const ev of list(texts.events)) {
    const where = `processes/${ev.proc}/process.fsm.json: ${ev.state}.${ev.event}`;
    const t = String(ev.text ?? "");
    const m = unquoted(t).match(TWO_FACTS);
    if (m)
      problems.push(
        advisory(
          `${where} "${t}" joins two facts ("${m[0]}"): one event per fact, or the fact they share`,
        ),
      );
    const sender = senderOf.get(`${ev.state}.${ev.event}`);
    if (sender && ENGINE_SENDERS.includes(sender) && roleSubject(t, names))
      problems.push(
        advisory(
          `${where} "${t}": sent by ${sender}, so its subject is not a role ("The check found …")`,
        ),
      );
    if (ENGINE_EVENTS.includes(String(ev.event)) && roleSubject(t, names))
      problems.push(`${where} "${t}": an engine failure carries no domain wording`);
  }
  for (const x of [
    ...list(texts.events).map((e) => ({ ...e, what: `${e.state}.${e.event}` })),
    ...list(texts.outcomes).map((o) => ({ ...o, what: `${o.state}'s outcome` })),
  ])
    for (const p of params) {
      const v = namesDefault(String(x.text ?? ""), p);
      if (v)
        problems.push(
          `processes/${x.proc}/process.fsm.json: ${x.what} "${String(x.text).slice(0, 120)}" names ${v}, the default of parameter ${p.name}: name the parameter, not its value`,
        );
    }
  return problems;
}

// After the texts pass: a new chart goes to both build children; a fix of texts only (Verify found nothing but lint
// lines) keeps the code and the paths and goes back to Verify.
// --- fz8 (top-down): Plan, Slice, Detail (a table: the spawn and its join), Merge, Validate, GapReview.

export const Plan = observe(
  { watch: ["file:/model/plan.json", "file:/model/model.json", "var:triesPlan"] },
  (d) =>
    bounded(
      planProblems(json(d.get("file:/model/plan.json")), json(d.get("file:/model/model.json"))),
      d.get("var:triesPlan"),
      "triesPlan",
      "planned",
    ),
);
export const Slice = observe({ watch: ["var:phaseItems"] }, (d) =>
  Array.isArray(d.get("var:phaseItems")) && list(d.get("var:phaseItems")).length
    ? "sliced"
    : undefined,
);

// One counter for the design's rounds (triesDesign): a seam fault, a validator or lint fault, each sends the phases
// at fault back to Detail with their reasons; the third is checkFailed. A fault naming no phase goes to every phase.
function sendBack(
  problems: string[],
  phases: string[],
  stateToPhase: Record<string, string>,
  tries: unknown,
  source: string,
) {
  const byPhase = faultsByPhase(problems, stateToPhase, phases);
  const n = Number(tries ?? 0) + 1;
  const reason = `${source}: ${brief(problems).join("; ")}.`;
  if (n >= 3) return { event: CHECK_FAILED, facts: { reason } };
  const detailReasons = Object.fromEntries(
    Object.entries(byPhase).map(([id, ps]) => [id, `${source}: ${brief(ps).join("; ")}.`]),
  );
  return {
    event: "sendBack",
    facts: { reason },
    assign: { triesDesign: n, detailRedo: Object.keys(byPhase), detailReasons },
  };
}
export const Merge = observe(
  { watch: ["file:/out/logs/merge.json", "file:/model/plan.json", "var:triesDesign"] },
  (d) => {
    const merge = json(d.get("file:/out/logs/merge.json"));
    if (!merge) return undefined;
    const seams = list(merge.seams);
    if (!seams.length) return "merged";
    const phases = phasesOf(json(d.get("file:/model/plan.json"))).map((p) => p.id);
    const byPhase: Record<string, string[]> = {};
    for (const s of seams)
      (byPhase[phases.includes(String(s?.phase)) ? String(s.phase) : "*"] ??= []).push(
        `${s.kind} in ${s.phase}: ${s.detail}`,
      );
    // Each seam goes to its own phase: the problems are worded with the phase, so faultsByPhase keeps them there.
    const problems = Object.entries(byPhase).flatMap(([, ps]) => ps);
    const owner: Record<string, string> = Object.fromEntries(phases.map((p) => [p, p]));
    return sendBack(problems, phases, owner, d.get("var:triesDesign"), "Merge");
  },
);

// The library's check, after the merge: the validator's output (clean: every leaf has its table), the charts' texts
// and tables (ChartTexts' lint), and the whole model's events; faults go to the phases whose states they name. Once
// clean, a departure that changes the source's routes (routes: true) and has no answer yet goes to Gaps, once each.
const departureId = (r: any) => `gap:departure:${r?.process}/${r?.state}`;
export const Validate = observe(
  {
    watch: [
      "file:/out/logs/validate.txt",
      "file:/out/logs/layers.txt",
      "file:/out/logs/residue.json",
      "file:/out/logs/chart-texts.json",
      "file:/out/logs/contested.json",
      "file:/model/model.json",
      "file:/model/events.json",
      "file:/model/plan.json",
      "file:/model/answers.json",
      "var:processes",
      "var:stateToPhase",
      "var:triesDesign",
      "var:triesValidate",
      "var:gapRounds",
      "var:departuresAsked",
      "var:advisories",
      "var:planFaults",
    ],
  },
  (d) => {
    const validate = text(d.get("file:/out/logs/validate.txt"));
    if (!validate.trim())
      return bounded(
        ["out/logs/validate.txt is empty: run the validator on out/processes into it"],
        d.get("var:triesValidate"),
        "triesValidate",
        "valid",
      );
    // v1 final (layered verification): layers 1 and 2 on the merged library, once the validator passes (the layers
    // need a chart the engine normalizes).
    const layers = text(d.get("file:/out/logs/layers.txt"));
    // v1.2: data-scope warnings are advisory, so the static check runs whenever the validator found no error.
    const valid =
      !/^error/m.test(validate) && (/^valid:/m.test(validate) || /^warning /m.test(validate));
    if (valid && !/^static: /m.test(layers))
      return bounded(
        [
          "out/logs/layers.txt holds no static: line: run the static check (check.sh --static out) into it",
        ],
        d.get("var:triesValidate"),
        "triesValidate",
        "valid",
      );
    const residue = json(d.get("file:/out/logs/residue.json"));
    const problems = [
      ...chartProblems(validate, d.get("var:processes"), residue),
      ...chartTextProblems(
        json(d.get("file:/out/logs/chart-texts.json")),
        json(d.get("file:/model/model.json")),
        json(d.get("file:/model/events.json")),
        json(d.get("file:/model/answers.json")),
      ),
      ...eventProblems(
        json(d.get("file:/model/model.json")),
        json(d.get("file:/model/events.json")),
        (json(d.get("file:/out/logs/chart-texts.json"))?.states ?? []).map((s: any) =>
          String(s?.state),
        ),
      ),
      ...(valid ? layerFaults(layers, false).design.map((l) => `static: ${l}`) : []),
    ];
    const plan = json(d.get("file:/model/plan.json"));
    const phases = phasesOf(plan).map((p) => p.id);
    const scope = scopeRouting(
      problems.filter(isScopeWarning),
      plan,
      list(d.get("var:planFaults")).map(String),
    );
    const { keep, recorded } = triage(
      problems.filter((p) => !isScopeWarning(p) && !isFlatRoot(p)),
      json(d.get("file:/out/logs/contested.json"))?.contested,
      Number(d.get("var:triesDesign") ?? 0) + 1 >= 3,
      "Validate",
    );
    // v1.3: a flat root (many leaves, no composite) is the plan's: back to Plan, which groups the states into phases.
    const flat = problems.filter(isFlatRoot);
    if (flat.length)
      return noting(planBack([...flat, ...keep], phases, [], d), recorded, d.get("var:advisories"));
    const all = [...recorded, ...scope.recorded];
    // A phase the plan grouped wrong (D5 on the phase itself) goes to Plan, once per warning; the phases are then all
    // detailed again from the new plan.
    if (scope.toPlan.length)
      return noting(
        planBack([...scope.toPlan, ...keep, ...scope.along], phases, scope.toPlan, d),
        all,
        d.get("var:advisories"),
      );
    // v1.3 (v12/s4: SpecSource, a composite hiding no data, left as an advisory): a D5 on a composite inside a phase
    // goes back to that phase's Detail, once per warning, with the fix: flatten it, or declare what its children share.
    if (scope.toDetail.length) {
      const back = sendBack(
        [...scope.toDetail, ...keep, ...scope.along],
        phases,
        (d.get("var:stateToPhase") as any) ?? {},
        d.get("var:triesDesign"),
        "Check",
      );
      const planFaults = [
        ...new Set([...list(d.get("var:planFaults")).map(String), ...scope.toDetail.map(scopeKey)]),
      ];
      return noting(
        back.event === "sendBack" ? { ...back, assign: { ...back.assign, planFaults } } : back,
        all,
        d.get("var:advisories"),
      );
    }
    // The other data-scope warnings ride along when the design goes back anyway (a fix attempt), else are recorded.
    if (keep.length)
      return noting(
        sendBack(
          [...keep, ...scope.along],
          phases,
          (d.get("var:stateToPhase") as any) ?? {},
          d.get("var:triesDesign"),
          "Check",
        ),
        all,
        d.get("var:advisories"),
      );
    const left = scope.along.map((p) => ({
      stage: "Validate",
      check: p.slice(ADVISORY.length, 400),
      reason: "a data-scope warning (validate --strict): advisory, left for the owner",
    }));
    return noting(validated(d, phases), [...all, ...left], d.get("var:advisories"));
  },
);

// v1.2 (v1/s4: D1 on the root and D5 on a phase, sent to every phase's Detail for three rounds, which could fix
// neither): validate --strict's data-scope warnings are advisory (checks.ts marks them), routed by what they name.
// - D1 on the root or a whole phase: Merge declares every variable two or more states share at their common parent
//   (merge.ts declareSharedCells), so one still standing is beyond it (a file, a read only code makes): recorded.
// - D5 on a whole phase: the plan grouped states that share nothing into it: back to Plan, once per warning; the same
//   warning after Plan's attempt is recorded.
// - v1.3: D5 on a composite inside a phase: back to that phase's Detail with the fix (flatten it, or declare the cells
//   its children share), once per warning; the same warning after Detail's attempt is recorded.
// - Any other (a child's interface, a cell declared too high): along with a send-back that happens anyway, else
//   recorded.
const isScopeWarning = (p: string) => p.startsWith(`${ADVISORY}${DATA_SCOPE}`);
const SCOPE_LINE = /^warning ([DX]\d+) (\S+) (\S+):/;
function scopeRouting(lines: string[], plan: any, planFaults: string[]) {
  const root = String(plan?.process ?? "");
  const phases = phasesOf(plan).map((p) => p.id);
  const toPlan: string[] = [];
  const toDetail: string[] = [];
  const along: string[] = [];
  const recorded: { stage: string; check: string; reason: string }[] = [];
  for (const p of lines) {
    const m = SCOPE_LINE.exec(p.slice(ADVISORY.length + DATA_SCOPE.length));
    const [rule, proc, path] = m ? [m[1], m[2], m[3]] : ["", "", ""];
    const phaseLevel =
      proc === root && phases.length > 1 && phases.some((id) => path === `${root}/${id}`);
    const check = p.slice(ADVISORY.length, 400);
    if (rule === "D1" && proc === root && (path === root || phaseLevel))
      recorded.push({
        stage: "Merge",
        check,
        reason:
          "Merge declares every variable its states share at their common parent; this cell it could not declare (a file, or a read only code makes): advisory",
      });
    else if (rule === "D5" && phaseLevel) {
      if (planFaults.includes(scopeKey(p)))
        recorded.push({
          stage: "Plan",
          check,
          reason: "still standing after Plan regrouped the phases once: advisory",
        });
      else toPlan.push(p);
    } else if (rule === "D5" && proc && path && path !== proc && path.startsWith(`${proc}/`)) {
      const composite = path.split("/").pop();
      if (planFaults.includes(scopeKey(p)))
        recorded.push({
          stage: "Detail",
          check,
          reason: "still standing after its phase's Detail was sent it once: advisory",
        });
      else
        toDetail.push(
          `${p} Fix it in its phase: flatten ${composite} into its parent (its states take its place), or declare in ${composite}'s cells the cells its children share, so that what it hides outweighs what crosses it.`,
        );
    } else along.push(p);
  }
  return { toPlan, toDetail, along, recorded };
}
const scopeKey = (p: string) =>
  (SCOPE_LINE.exec(p.slice(ADVISORY.length + DATA_SCOPE.length)) ?? []).slice(1, 4).join(" ");
// Back to Plan (counted in triesDesign, as a send-back to Detail is): every phase is detailed again from the new plan.
function planBack(
  problems: string[],
  phases: string[],
  toPlan: string[],
  d: { get(k: string): unknown },
) {
  const n = Number(d.get("var:triesDesign") ?? 0) + 1;
  const reason = problems.some(isFlatRoot)
    ? `Check (plan): ${brief(problems).join("; ")}. The library's root holds many states and no phase: split the plan's states into phases by the data they share, each phase naming its shared cells and the outputs it hands on, and keep the rest of the plan.`
    : `Check (plan): ${brief(problems).join("; ")}. A phase groups states that share no data, or that share less than crosses the phase: regroup the phases by what their states share (move the states that share nothing into the phase that uses their data, or merge the phase into a neighbour), and keep the rest of the plan.`;
  if (n >= 3) return { event: CHECK_FAILED, facts: { reason } };
  const planFaults = [
    ...new Set(
      [...list(d.get("var:planFaults")).map(String), ...toPlan.map(scopeKey)].filter(Boolean),
    ),
  ];
  return {
    event: "toPlan",
    facts: { reason },
    assign: {
      triesDesign: n,
      planFaults,
      detailRedo: phases,
      detailReasons: Object.fromEntries(
        phases.map((id) => [id, `Plan changed the phases: ${brief(problems).join("; ")}.`]),
      ),
    },
  };
}
// Validate once its problems are cleared: the departures for the owner, then on to the paths (or the gap review).
function validated(d: { get(k: string): unknown }, phases: string[]) {
  const residue = json(d.get("file:/out/logs/residue.json"));
  {
    const answered = new Set(
      list(json(d.get("file:/model/answers.json"))).map((a) => String(a?.id)),
    );
    const asked = list(d.get("var:departuresAsked")).map(String);
    const open = list(residue?.states)
      .filter((r) => r?.kind === "departure" && r?.routes === true)
      .map(departureId)
      .filter((id) => !answered.has(id) && !asked.includes(id));
    if (open.length)
      return {
        event: "departures",
        facts: {
          reason: `Check: departures that change the source's routes go to the owner first: ${open.join(", ")}.`,
        },
        assign: { departuresAsked: [...asked, ...open], triesValidate: 0, triesDesign: 0 },
      };
    if (Number(d.get("var:gapRounds") ?? 0) >= 1)
      return { event: "checked", assign: { redo: [], triesDesign: 0, triesValidate: 0 } }; // a new library: the paths again where it changed
    // v1 final (fz8/s1: the review found nothing and cost ~$0.36 with its Plan): one workflow in one phase with no
    // seams has no interaction between phases to miss, so the library goes to Make without a gap review.
    const plan = json(d.get("file:/model/plan.json"));
    if (list(plan?.workflows).length <= 1 && phases.length === 1 && !list(plan?.seams).length)
      return {
        event: "single",
        assign: { gapRounds: 1, redo: [], triesValidate: 0, triesDesign: 0 },
      };
    // v1.2 (v1/s5: GapReview cost $0.56 and changed nothing): one phase whose other workflows are children it spawns
    // has no seam but a spawn's parameters (every seam a data seam to or from a child workflow): nothing between
    // phases to miss either.
    const children = new Set(
      list(plan?.workflows)
        .filter((w) => w?.becomes === "child")
        .map((w) => String(w?.key ?? w?.name ?? "")),
    );
    const spawnOnly =
      list(plan?.workflows).every((w) => w?.becomes === "root" || w?.becomes === "child") &&
      list(plan?.seams).every(
        (s) => s?.kind === "data" && (children.has(String(s?.from)) || children.has(String(s?.to))),
      );
    if (phases.length === 1 && children.size && spawnOnly)
      return {
        event: "single",
        assign: { gapRounds: 1, redo: [], triesValidate: 0, triesDesign: 0 },
      };
    return { event: "valid", assign: { triesValidate: 0 } };
  }
}

// The gap review's work list: one list per phase of the plan; a non-empty one sends those phases back once.
function gapProblems(review: any, phases: string[]): string[] {
  if (!review || typeof review !== "object")
    return ["model/gap-review.json is missing or not JSON"];
  const problems: string[] = [];
  const lists = review.phases;
  if (!lists || typeof lists !== "object" || Array.isArray(lists))
    return ['model/gap-review.json has no "phases": { "<phase>": [ … ] }'];
  for (const id of phases)
    if (!Array.isArray(lists[id]))
      problems.push(
        `model/gap-review.json gives phase ${id} no list ([] when it has nothing to do)`,
      );
  for (const id of Object.keys(lists))
    if (!phases.includes(id))
      problems.push(`model/gap-review.json names ${id}, not a phase of the plan`);
  for (const [id, items] of Object.entries(lists))
    for (const it of list(items))
      if (!norm((it as any)?.what))
        problems.push(`model/gap-review.json: an item of ${id} has no what`);
  return problems;
}
export const GapReview = observe(
  {
    watch: [
      "file:/model/gap-review.json",
      "file:/model/plan.json",
      "var:gapRounds",
      "var:triesGap",
    ],
  },
  (d) => {
    const review = json(d.get("file:/model/gap-review.json"));
    const phases = phasesOf(json(d.get("file:/model/plan.json"))).map((p) => p.id);
    const r = bounded(gapProblems(review, phases), d.get("var:triesGap"), "triesGap", "reviewed");
    if (r.event !== "reviewed") return r;
    // v1.1 (fz8/s3: Detail cost $7.87 of $11.95): only an item naming the source lines it rests on sends its phase back.
    const work = Object.entries(review.phases as Record<string, any[]>)
      .map(
        ([id, items]) =>
          [id, list(items).filter((it: any) => list(it?.lines).length)] as [string, any[]],
      )
      .filter(([, items]) => items.length);
    if (work.length && Number(d.get("var:gapRounds") ?? 0) < 1) {
      const detailReasons = Object.fromEntries(
        work.map(([id, items]) => [
          id,
          `Gap review: ${list(items)
            .map(
              (it) =>
                `${norm(it?.kind)}: ${norm(it?.what)}${list(it?.lines).length ? ` (lines ${JSON.stringify(it.lines)})` : ""}`,
            )
            .join("; ")}.`,
        ]),
      );
      const reason = `Gap review: work for ${work.map(([id]) => id).join(", ")}.`;
      return {
        event: "sendBack",
        facts: { reason },
        assign: { gapRounds: 1, triesGap: 0, detailRedo: work.map(([id]) => id), detailReasons },
      };
    }
    return { event: "reviewed", assign: { gapRounds: 1, triesGap: 0, triesDesign: 0, redo: [] } };
  },
);

// The hand cases' writer's join: a chart fault it found goes to Draw with its reason and fix, at most twice in a run;
// after that the cases go on to the check as they are.
function pathsJoin(d: { get(k: string): unknown }, keys: unknown) {
  const r = join(d, keys, "built");
  if (r !== "built" || !list(keys).some((k) => String(k).startsWith("paths-"))) return r;
  const result = json(d.get("shared:/build/paths.json"));
  // v1.1: the writer ran out of time (or failed) and its kept file was checked and published as it stood: the run
  // goes on, RESULT.md naming it (stageFailures) and what the check still found missing.
  if (result?.salvaged && list(keys).includes(`paths-r${result.round}`)) {
    const failures = list(d.get("var:stageFailures"));
    const reason = `${norm(result.salvaged)}; its kept files were published as they stood${list(result.problems).length ? `, the check still finding: ${list(result.problems).slice(0, 4).map(norm).join("; ")}` : ""}`;
    if (!failures.some((f: any) => f?.stage === "Paths" && f?.reason === reason))
      return {
        event: "built",
        assign: { stageFailures: [...failures, { stage: "Paths", reason }] },
      };
  }
  const fault = result?.chartFault;
  const n = Number(d.get("var:chartFaults") ?? 0);
  if (!fault || !norm(fault.reason) || n >= 2) return r;
  const rules = list(fault.rules).map(String).join(", ");
  const reason = `Paths found a chart fault${rules ? ` (rules: ${rules})` : ""}: ${norm(fault.reason)}${norm(fault.fix) ? ` Fix: ${norm(fault.fix)}` : ""}`;
  // The send-back to the hand cases did not end in cases (the writer sent the chart back): not one to compare with.
  return {
    event: "chartFault",
    facts: { reason },
    assign: { chartFaults: n + 1, lastSendBack: null },
  };
}
export const Build = observe(
  {
    watch: [
      "job:*",
      "var:buildPending",
      "var:chartFaults",
      "var:stageFailures",
      "shared:/failures/paths.md",
      "shared:/build/paths.json",
    ],
  },
  (d) => pathsJoin(d, d.get("var:buildPending")),
);
export const Assemble = observe({ watch: ["var:libraryDigest", "var:pathFiles"] }, (d) =>
  d.get("var:libraryDigest") !== undefined && Array.isArray(d.get("var:pathFiles"))
    ? "assembled"
    : undefined,
);
export const Measure = observe({ watch: ["var:measured"] }, (d) =>
  d.get("var:measured") === true ? "measured" : undefined,
);

// --- Verify, Report, Outcome

// A send-back out of Prove (to the chart's design or to the hand cases), counted in verifyRounds: the third round ends
// the run unverified, and so does the same send-back as the last one over the same library (the stage sent back
// changed nothing).
function proveSendBack(
  d: any,
  fault: string,
  lines: string[],
  reason: string,
  extra: Record<string, unknown> = {},
) {
  const rounds = Number(d.get("var:verifyRounds") ?? 0) + 1;
  const send = {
    fault,
    lines: [...lines].sort(),
    digest: String(d.get("var:libraryDigest") ?? ""),
  };
  const last = d.get("var:lastSendBack") as any;
  // v1.3: what still stands when the rounds run out is listed for RESULT.md (an end no path proves, a failing line).
  const old = list(d.get("var:advisories"));
  const standing = [
    ...old,
    ...lines
      .filter((l) => !old.some((o: any) => o?.check === l))
      .map((l) => ({
        stage: "Verify",
        check: l,
        reason:
          "still standing when the check's rounds ran out: the library is exported unverified",
      })),
  ];
  if (
    last &&
    last.fault === send.fault &&
    last.digest === send.digest &&
    JSON.stringify(last.lines) === JSON.stringify(send.lines)
  )
    return {
      event: "roundsOut",
      facts: {
        reason: `Check: the same send-back to ${send.fault} again, with nothing changed in the library since the last one: unverified. ${reason}`,
      },
      assign: { verified: false, verifyRounds: rounds, advisories: standing },
    };
  if (rounds >= 3)
    return {
      event: "roundsOut",
      facts: { reason },
      assign: { verified: false, verifyRounds: rounds, advisories: standing },
    };
  return {
    event: ROUTE_BY_FAULT[fault],
    facts: { reason },
    assign: { verifyRounds: rounds, redo: REDO_BY_FAULT[fault], lastSendBack: send, ...extra },
  };
}

// The static check ran once this round (check.sh --static --paths out, v1.2): Check only makes sure its output is there.
export const Check = observe(
  {
    watch: [
      "file:/out/logs/check/summary.txt",
      "file:/out/logs/check/exit.txt",
      "file:/out/logs/check/exits.txt",
      "var:triesCheck",
    ],
  },
  (d) =>
    bounded(
      [
        ...(/^static: /m.test(text(d.get("file:/out/logs/check/summary.txt")))
          ? []
          : [
              "out/logs/check/summary.txt holds no static: line: copy out/logs/check/static.txt there (check.sh --static --paths out writes it)",
            ]),
        ...(text(d.get("file:/out/logs/check/exit.txt")).trim()
          ? []
          : ["out/logs/check/exit.txt is missing: write the check's exit status"]),
        // v1.3: the default run (check.sh out) after the static check, and both exit codes.
        ...(/^default: exit \d+/m.test(text(d.get("file:/out/logs/check/exits.txt")))
          ? []
          : [
              "out/logs/check/exits.txt holds no `default: exit <n>` line: run check.sh out (default layers, every path) after the static check and write both exit codes",
            ]),
      ],
      d.get("var:triesCheck"),
      "triesCheck",
      "checked",
    ),
);
// v1 final: the check ran out of time (fz7c/s1: 65 minutes, no export). The handler kept what it had; Report exports it.
export const CheckTimedOut = observe({ watch: ["var:checkTimedOut"] }, (d) =>
  d.get("var:checkTimedOut") !== undefined ? "outOfTime" : undefined,
);
// v1.1: a failed stage recorded (its handler ran first) goes on to Measure (Measure's own failure to Report).
const recorded = (d: { get(k: string): unknown }) =>
  list(d.get("var:stageFailures")).length && d.get("var:verified") === false
    ? "stopped"
    : undefined;
export const DrawFailed = observe({ watch: ["var:stageFailures", "var:verified"] }, recorded);
export const BuildFailed = observe({ watch: ["var:stageFailures", "var:verified"] }, recorded);
export const ProveFailed = observe({ watch: ["var:stageFailures", "var:verified"] }, recorded);
export const MeasureFailed = observe({ watch: ["var:stageFailures", "var:verified"] }, recorded);

// v1.1 (static verification): no agent judges the result. The static check's errors name the states they are found
// in, so each goes back to the Detail of the phase owning it (VALID, REACH, RULE, DATA alike); a rule it could not
// prove without a hand case goes to the hand cases' writer once per rule (casesAsked), and afterwards stays a recorded
// advisory; the smoke path failing (the walker's input not taking the route the engine runs) is the chart's too, sent
// with its line. Warnings go to RESULT.md.
const SMOKE_BAD = /^smoke: (FAIL|NOT ENDED|REFUSED|AMBIGUOUS)\b.*$/m;
// check.sh --static --paths (static.mjs): `  PASS paths/gen-<end>.json  <what> (...)`, `  FAIL …: <line>`, `  not generated <what> (<reason>)`.
const PATH_FAIL = /^\s+FAIL\s+paths\/\S+\.json\b/;
const PATH_NOT_MADE = /^\s+not generated\s/;
// v1.3 (v12/s3, v12/s4: `verified` true with no path the receiver could run): the check's verdict comes from the exit
// codes of what the receiver runs, on out/ (the folder Report exports): `check.sh --static --paths out` and
// `check.sh out` (default layers, every path of out/paths/). A run line or layer line is routed by whose it is; an
// exit code no line explains goes to the chart with the run's last lines. Then every reachable end that is no engine's
// needs a passing path, a happy one among them: an end none reaches goes to Paths, which writes the hand path and the
// stand-in rows the generator could not. After three rounds (or the same send-back over an unchanged library) the run
// ends unverified, never formalized.
const ENGINE_ENDS = ["failed", "timedOut", "childFailed", "checkFailed"];
const UNHAPPY =
  /^(declin|reject|refus|fail|timedOut|timeout|checkFailed|childFailed|abandon|cancel|expired|withdraw|unconfirm|missing|outOfScope|stopped|escalat)/i;
const RUN_MARK = /^check\.sh out \(default layers, every path\): exit (\d+)\s*$/m;
const RUN_BAD = /^(FAIL|NOT ENDED|REFUSED|AMBIGUOUS)\s+(\S+)/;
const RUN_PASS = /^PASS\s+(\S+)\s+\((\w+)\)/;
const LAYER_LINE = /^(ROUTE|RULE)\s+[A-Z][A-Z ]*?\s{2,}\S|^(ROUTE|RULE) [A-Z]+( [A-Z]+)? \S/;
function exitsOf(t: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const l of t.split("\n")) {
    const m = /^(static --paths|default|mapping): exit (\d+)\s*$/.exec(l.trim());
    if (m) out[m[1]] = Number(m[2]);
  }
  return out;
}
// The ends a passing path must reach: the static check's (reachable ends of the root, its --json), else the root's
// ends as Merge drew them (chart-texts.json), the engine's left out.
function endsToProve(staticJson: any, texts: any): string[] {
  const fromStatic = list(staticJson?.paths?.ends).map(String);
  return [...new Set(fromStatic.length ? fromStatic : list(texts?.ends).map(String))].filter(
    (e) => e && !ENGINE_ENDS.includes(e),
  );
}
export const Verify = observe(
  {
    watch: [
      "file:/out/logs/check/summary.txt",
      "file:/out/logs/check/exits.txt",
      "file:/out/logs/check/static.json",
      "file:/out/logs/chart-texts.json",
      "var:verifyRounds",
      "var:libraryDigest",
      "var:lastSendBack",
      "var:stateToPhase",
      "var:casesAsked",
      "var:pathFiles",
      "var:advisories",
    ],
  },
  (d) => {
    const summary = text(d.get("file:/out/logs/check/summary.txt"));
    if (/^STAGE FAILED|^CHECK TIMED OUT/m.test(summary))
      return {
        event: "roundsOut",
        facts: { reason: "Check: the check did not finish." },
        assign: { verified: false },
      };
    const mark = RUN_MARK.exec(summary);
    const staticPart = mark ? summary.slice(0, mark.index) : summary;
    const runPart = mark ? summary.slice(mark.index + mark[0].length) : "";
    const exits = exitsOf(text(d.get("file:/out/logs/check/exits.txt")));
    const runLines = runPart.split("\n").map((l) => l.trimEnd());
    // The default run's layers (check.sh out stops at LAYERS FAILED): its RULE lines read as the static check's.
    const layersFailed = runLines.some((l) => /^LAYERS FAILED/.test(l));
    const layerLines = layersFailed ? runLines.filter((l) => LAYER_LINE.test(l)) : [];
    const asStatic = layerLines.filter((l) => l.startsWith("RULE")).map((l) => `ERROR ${l}`);
    const { design, cases, scope } = layerFaults([staticPart, ...asStatic].join("\n"));
    const routeLines = layerLines
      .filter((l) => l.startsWith("ROUTE"))
      .map((l) => `check.sh out: ${l.replace(/\s{2,}/g, " ")}`);
    // A generated path failing (--static --paths, or the default run) is the chart's; a hand path failing is its
    // writer's (the path or its stand-in rows), which reports a chart fault when the chart is wrong.
    const pathsFailed = staticPart
      .split("\n")
      .filter((l) => PATH_FAIL.test(l))
      .map((l) => `paths: ${l.trim()}`);
    const runBad = runLines.filter((l) => RUN_BAD.test(l));
    const genBad = runBad
      .filter((l) => /^gen-/.test(RUN_BAD.exec(l)?.[2] ?? ""))
      .map((l) => `check.sh out: ${l.replace(/\s{2,}/g, " ")}`);
    const handBad = runBad
      .filter((l) => !/^gen-/.test(RUN_BAD.exec(l)?.[2] ?? ""))
      .map((l) => `check.sh out: ${l.replace(/\s{2,}/g, " ")}`);
    const notMade = staticPart
      .split("\n")
      .filter((l) => PATH_NOT_MADE.test(l) || /^paths: not generated/.test(l))
      .map((l) => l.trim());
    const assembled = list(d.get("var:pathFiles")).includes("out/processes/cases.json");
    const asked = list(d.get("var:casesAsked")).map(String);
    const caseKey = (l: string) => /NO CASE (\S+): (\w+):/.exec(l)?.slice(1, 3).join(":") ?? l;
    const stillErrors = assembled
      ? cases.filter((l) => l.startsWith("ERROR") && asked.includes(caseKey(l)))
      : [];
    const smoke = SMOKE_BAD.exec(staticPart)?.[0];
    const faults = [
      ...new Set([
        ...design,
        ...stillErrors,
        ...(smoke ? [smoke] : []),
        ...pathsFailed,
        ...routeLines,
        ...genBad,
      ]),
    ];
    // An exit code no line explains: the chart's, with the last lines of what ran.
    const tail = (t: string) =>
      t
        .split("\n")
        .filter((l) => l.trim())
        .slice(-3)
        .map((l) => l.trim())
        .join(" / ");
    const unexplained =
      !faults.length && !handBad.length && !cases.some((l) => l.startsWith("ERROR"))
        ? [
            ...(exits["static --paths"]
              ? [
                  `check.sh --static --paths out exited ${exits["static --paths"]}: ${tail(staticPart)}`,
                ]
              : []),
            ...(exits.default ? [`check.sh out exited ${exits.default}: ${tail(runPart)}`] : []),
            ...(exits.default === undefined || !mark
              ? [
                  "check.sh out (the default layers and every path) did not run: Check writes its exit to out/logs/check/exits.txt and its output after the static check's",
                ]
              : []),
          ]
        : [];
    const chart = [...faults, ...unexplained];
    if (chart.length) {
      const stateToPhase = (d.get("var:stateToPhase") as Record<string, string>) ?? {};
      const phases = [...new Set(Object.values(stateToPhase).map(String))];
      const byPhase = faultsByPhase(chart, stateToPhase, phases);
      const detailReasons = Object.fromEntries(
        Object.entries(byPhase).map(([id, ps]) => [
          id,
          `Check: ${brief(ps).join("; ")}. Change the states these lines name so that the finding no longer holds, as the source says.`,
        ]),
      );
      return proveSendBack(
        d,
        "chart",
        chart,
        `Check: ${brief(chart).join("; ")}. A fault of the chart, found by the check the export's receiver runs: change the states these lines name so that the finding no longer holds, as the source says.`,
        { detailRedo: Object.keys(byPhase), detailReasons },
      );
    }
    const fresh = cases.filter((l) => !assembled || !asked.includes(caseKey(l)));
    if (fresh.length)
      return proveSendBack(
        d,
        "paths",
        fresh,
        `Check (static): ${brief(fresh).join("; ")}. Write in out/processes/cases.json a case for each rule named, with the inputs that make it hold and the event it sends.`,
        { casesAsked: [...new Set([...asked, ...fresh.map(caseKey)])] },
      );
    if (handBad.length)
      return proveSendBack(
        d,
        "paths",
        handBad,
        `Check: ${brief(handBad).join("; ")}. A hand path of out/paths/ fails: fix the path or the stand-in rows it plays (out/processes/<Process>/scripted/standins.json), or report a chart fault when the chart cannot take the route the source gives.`,
      );
    // Every reachable end proved by a passing path in the folder exported, a happy one among them.
    const passed = new Map<string, string>();
    for (const l of runLines) {
      const m = RUN_PASS.exec(l);
      if (m && !passed.has(m[2])) passed.set(m[2], m[1]);
    }
    const ends = endsToProve(
      json(d.get("file:/out/logs/check/static.json")),
      json(d.get("file:/out/logs/chart-texts.json")),
    );
    const missing = ends.filter((e) => !passed.has(e));
    const happy = [...passed.keys()].some((e) => !ENGINE_ENDS.includes(e) && !UNHAPPY.test(e));
    const unproved = [
      ...missing.map((e) => `no passing path ends on ${e}`),
      ...(happy || missing.some((e) => !UNHAPPY.test(e))
        ? []
        : ["no passing path reaches a happy end"]),
    ];
    if (!ends.length)
      unproved.push(
        "the root's reachable ends are unknown (out/logs/check/static.json and out/logs/chart-texts.json name none)",
      );
    if (unproved.length) {
      const want = missing.length ? missing : ends.filter((e) => !UNHAPPY.test(e));
      return proveSendBack(
        d,
        "paths",
        unproved,
        `Check (paths): ${brief(unproved).join("; ")}. Write a hand path for each end no passing path reaches: ${want.join(", ") || "the happy end"}. Each is out/paths/<end>.json (process, params, expect the end, route, files), with the rows its agent states play in out/processes/<Process>/scripted/standins.json (gated to the path: when.path), for whatever the generator could not build.`,
      );
    }
    // Only a check whose every exit is 0 verifies (the exit codes are the verdict).
    const old = list(d.get("var:advisories"));
    const left = [
      ...cases.map((l) => ({
        stage: "Verify",
        check: l,
        reason: "the static check could not prove it, even with the hand cases",
      })),
      ...scope.map((l) => ({
        stage: "Verify",
        check: l,
        reason: "a data-scope warning (validate --strict): advisory, left for the owner",
      })),
      ...notMade.map((l) => ({
        stage: "Verify",
        check: l,
        reason:
          "the path generator could not make this path; every end is proved by a passing path all the same",
      })),
    ].filter((a) => !old.some((o: any) => o?.check === a.check));
    return {
      event: "verified",
      assign: { verified: true, ...(left.length ? { advisories: [...old, ...left] } : {}) },
    };
  },
);

// v1.3 (v12/s3: "static: ok" while check.sh <export> exited 1): the commands the receiver runs, run by Report on the
// exported folder; their exit codes decide the outcome (Outcome), and RESULT.md quotes them.
const EXPORT_COMMANDS = ["default", "static --paths", "mapping"];
function exportProblems(exportCheck: string, result: string): string[] {
  const exits = exitsOf(exportCheck);
  const missing = EXPORT_COMMANDS.filter((c) => exits[c] === undefined);
  if (missing.length)
    return [
      `out/logs/export-check.txt holds no ${missing.map((c) => `\`${c}: exit <n>\``).join(", ")} line: run check.sh <target>, check.sh --static --paths <target> and check.sh --mapping <target> on the export and write each exit code`,
    ];
  const problems: string[] = [];
  if (!/^## Export check/m.test(result))
    problems.push(
      "RESULT.md has no ## Export check section quoting out/logs/export-check.txt (the exit code of each command run on the export)",
    );
  else
    for (const c of EXPORT_COMMANDS)
      if (!result.includes(`${c}: exit ${exits[c]}`))
        problems.push(`RESULT.md's ## Export check does not quote \`${c}: exit ${exits[c]}\``);
  if (EXPORT_COMMANDS.some((c) => exits[c] !== 0) && !/^## Unverified/m.test(result))
    problems.push(
      "a command run on the export exited non-zero: RESULT.md needs a ## Unverified section naming it, and the run ends unverified",
    );
  return problems;
}
function reportProblems(
  mapping: string,
  result: string,
  lint: string,
  summary: string,
  model: any,
  answers: any,
  exportedTo: unknown,
  target: unknown,
  failures: unknown = [],
  processes: unknown = ["?"],
  advisories: unknown = [],
  exportCheck = "",
): string[] {
  const problems: string[] = [];
  // v1.1: each failed stage named under ## Stage failures (the work exported unverified).
  const failed = list(failures);
  if (failed.length && !/^## Stage failures/m.test(result))
    problems.push(
      `RESULT.md has no ## Stage failures section: name each failed stage (${failed.map((f: any) => f?.stage).join(", ")}) with its reason, and say the work so far is exported unproved`,
    );
  else
    for (const f of failed)
      if (
        !result
          .split(/^## Stage failures/m)[1]
          ?.split(/^## /m)[0]
          ?.includes(String(f?.stage))
      )
        problems.push(`RESULT.md's ## Stage failures does not name ${f?.stage}`);
  // v1.1 (v1/s1: RESULT.md quoted the layers Validate ran, not the final check's): the static check's count line and
  // smoke line are the final summary's, and every error line it holds is named.
  for (const l of summary
    .split("\n")
    .filter((l) => /^(static|smoke|paths): /.test(l) || /^ERROR\s/.test(l)))
    if (!norm(result).includes(norm(l).slice(0, 160)))
      problems.push(
        `RESULT.md's ## Verification does not quote the final check's line "${norm(l).slice(0, 120)}" (out/logs/check/summary.txt)`,
      );
  // v1.1: the advisory checks no stage settled, each listed for the owner.
  if (list(advisories).length && !/^## Contested checks/m.test(result))
    problems.push(
      `RESULT.md has no ## Contested checks section: list each of advisories (${list(advisories).length}) with its stage, check and reason`,
    );
  // No library (Draw failed before Merge): nothing to lint, MAPPING.md holds what the model names.
  const noLibrary = !list(processes).length;
  // The exported summary is current: the check's MAPPING.md lines (written before MAPPING.md existed) replaced by the lint's.
  const stale = summary
    .split("\n")
    .filter((l) => /^MAPPING\.md/.test(l) && !/^MAPPING\.md: ok/.test(l));
  if (stale.length)
    problems.push(
      `out/logs/check/summary.txt still holds the check's MAPPING.md lines ("${stale[0].slice(0, 80)}"): replace them with out/logs/mapping.txt's`,
    );
  else if (!noLibrary && !/^MAPPING\.md: ok/m.test(summary))
    problems.push("out/logs/check/summary.txt does not hold the lint's MAPPING.md: ok");
  if (/^MAPPING\.md(: missing| lacks)/m.test(result))
    problems.push(
      "RESULT.md quotes the summary from before MAPPING.md: quote the current out/logs/check/summary.txt",
    );
  if (!mapping.trim()) problems.push("out/MAPPING.md is empty");
  if (!result.trim()) problems.push("out/RESULT.md is empty");
  // v1 final (data scopes): the processes' interactions, read off the definitions (cli sequence), as a Mermaid diagram.
  else if (
    !/^## Sequence/m.test(result) ||
    !/```mermaid\s*\n(%%[^\n]*\n)?sequenceDiagram/.test(result)
  )
    problems.push(
      "RESULT.md has no ## Sequence section holding `node <fsmCli> sequence out/processes` in a ```mermaid block",
    );
  for (const e of list(model?.states?.ends))
    if (!mapping.includes(`\`${e?.name}\``))
      problems.push(`MAPPING.md does not name the end \`${e?.name}\``);
  for (const l of list(model?.states?.loops)) {
    const named = [l?.from, l?.back].every((s) =>
      new RegExp(`\\b${String(s).replace(/[^A-Za-z0-9_]/g, "")}\\b`).test(mapping),
    );
    if (!named)
      problems.push(`MAPPING.md does not name the loop from ${l?.from} back to ${l?.back}`);
  }
  for (const a of list(answers))
    if (!result.includes(String(a?.id)))
      problems.push(
        `RESULT.md does not list the question ${a?.id} with its answer, kind and who answered`,
      );
  // fz8 (small fixes, fz7/s1): a merged duplicate is listed once, in its kept question's row, never as a row of its own.
  for (const a of list(answers))
    if (
      a?.mergedWith &&
      result.split("\n").some((l) => l.replace(/`/g, "").startsWith(`| ${a.id} |`))
    )
      problems.push(
        `RESULT.md lists ${a.id} as a row of its own: it was merged with ${a.mergedWith}, so name it in that row's id cell (\`${a.mergedWith} (also ${a.id})\`)`,
      );
  if (!noLibrary && !/MAPPING\.md: ok/.test(lint))
    problems.push(
      `out/logs/mapping.txt does not hold "MAPPING.md: ok": ${norm(lint).slice(0, 200) || "empty"}`,
    );
  if (norm(exportedTo).replace(/\/+$/, "") !== norm(target).replace(/\/+$/, ""))
    problems.push(`exportedTo is "${norm(exportedTo)}", not the target`);
  if (!noLibrary) problems.push(...exportProblems(exportCheck, result));
  return problems;
}

export const Report = observe(
  {
    watch: [
      "file:/out/MAPPING.md",
      "file:/out/RESULT.md",
      "file:/out/logs/mapping.txt",
      "file:/out/logs/check/summary.txt",
      "file:/model/model.json",
      "file:/model/answers.json",
      "var:exportedTo",
      "var:target",
      "var:triesReport",
      "var:stageFailures",
      "var:processes",
      "var:advisories",
      "file:/out/logs/export-check.txt",
    ],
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
        d.get("var:stageFailures"),
        d.get("var:processes") ?? [],
        d.get("var:advisories"),
        text(d.get("file:/out/logs/export-check.txt")),
      ),
      d.get("var:triesReport"),
      "triesReport",
      "reported",
    ),
);

// v1.1: a stage that failed (its work kept and checked as it stood) leaves the run unverified, whatever the paths say.
// v1.3: and only when every command the receiver runs passed on the export (out/logs/export-check.txt).
export const Outcome = observe(
  { watch: ["var:verified", "var:stageFailures", "file:/out/logs/export-check.txt"] },
  (d) => {
    const exits = exitsOf(text(d.get("file:/out/logs/export-check.txt")));
    const exported = EXPORT_COMMANDS.every((c) => exits[c] === 0);
    return d.get("var:verified") === true && !list(d.get("var:stageFailures")).length && exported
      ? "formalized"
      : "unverified";
  },
);
