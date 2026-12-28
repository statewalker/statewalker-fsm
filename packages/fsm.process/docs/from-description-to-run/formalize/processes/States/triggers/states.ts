// States's triggers: the analysis is checked in code; a failed check goes back with its reason.
import { observe } from "@statewalker/fsm.process/triggers";

const REVISE = "revise";
const CHECK_FAILED = "checkFailed";
const text = (v: unknown): string => (typeof v === "string" ? v : "");
const json = (v: unknown): any => {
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

// The bounded check: a counter for the checked state, reset when it succeeds; the third failure is checkFailed.
function bounded(problems: string[], tries: unknown, ok: string) {
  if (!problems.length) return { event: ok, assign: { tries: 0 } };
  const n = Number(tries ?? 0) + 1;
  const reason = `Check: ${brief(problems).join("; ")}.`;
  return n >= 3
    ? { event: CHECK_FAILED, facts: { reason } }
    : { event: REVISE, facts: { reason }, assign: { tries: n } };
}

// Questions every analysis may ask: { id, about, source?, question, options?, default? }, ids unique.
// fz8 (small fixes): a refusal names each missing key, and a key written in about's place (fz4-fz7: from, items).
function questionProblems(qs: unknown): string[] {
  if (qs === undefined) return ["questions is missing: give [] when nothing is open"];
  if (!Array.isArray(qs)) return ["questions is not a list"];
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const q of qs) {
    const missing = ["id", "about", "question"].filter((k) => !norm(q?.[k]));
    const instead = ["from", "items", "item", "refs", "ids"].filter((k) => q?.[k] !== undefined);
    if (missing.length)
      problems.push(
        `question ${norm(q?.id) || JSON.stringify(q).slice(0, 60)} has no ${missing.join(", ")}${missing.includes("about") && instead.length ? ` (it gives ${instead.join(", ")}: the key is "about", the item, state, role or system id it concerns)` : ""}: each question is { "id", "about", "source", "question", "options", "default" }`,
      );
    if (seen.has(String(q?.id))) problems.push(`question id ${q?.id} is used twice`);
    seen.add(String(q?.id));
    if (q?.options !== undefined && !Array.isArray(q.options))
      problems.push(`question ${q?.id}'s options is not a list`);
  }
  return problems;
}
const itemsOf = (inv: any, kind: string) =>
  list(inv?.items)
    .filter((i) => i?.kind === kind)
    .map((i) => String(i.id));
const itemIds = (inv: any) => new Set(list(inv?.items).map((i) => String(i?.id)));

export const Prepare = observe({ watch: ["file:/model/answers.json"] }, (d) =>
  d.get("file:/model/answers.json") !== undefined ? "prepared" : undefined,
);

// A loop needs no bound when it runs through a person (every round waits on a person's state, which has a way
// out of the loop: approve, decline) or when an owner's answer says it has no limit (the answer's id names the
// loop item, or the loop's noLimit names the answer). A loop with no person (an agent's revise, a retry) is bounded.
const NO_LIMIT =
  /\b(no (round )?limit|unlimited|no bound|unbounded|as often as|as many times as|any number of)\b/i;
function personLoop(loop: any, states: any[]): boolean {
  const inLoop = [String(loop?.from), String(loop?.back)];
  return states.some(
    (s) =>
      inLoop.includes(String(s?.id)) &&
      s?.kind === "person" &&
      list(s?.next).some((n) => !inLoop.includes(String(n?.to))),
  );
}
function noLimitAnswer(loop: any, answers: any[]): boolean {
  const item = String(loop?.item ?? "");
  const named = (id: string) =>
    id === String(loop?.noLimit ?? "") ||
    (item !== "" && new RegExp(`(^|[^A-Za-z0-9])${item}([^A-Za-z0-9]|$)`).test(id));
  return list(answers).some(
    (a) => named(String(a?.id ?? "")) && NO_LIMIT.test(String(a?.answer ?? "")),
  );
}

const STATE_KINDS = ["person", "agent", "code", "decision", "wait", "rest", "perItem", "parallel"];
const NEEDS_ROLE = ["person", "agent", "wait", "rest", "perItem", "parallel"];
function statesProblems(m: any, inv: any, answers: any[] = []): string[] {
  if (!m || !Array.isArray(m.states) || !Array.isArray(m.ends) || !Array.isArray(m.loops))
    return [
      "model/states.json is not { states: [...], ends: [...], loops: [...], conflicts: [...], questions: [...] }",
    ];
  const problems: string[] = [];
  const states = list(m.states);
  const ends = list(m.ends);
  const ids = new Set(states.map((s) => String(s?.id)));
  const endNames = new Set(ends.map((e) => String(e?.name)));
  const has = (xs: any[], id: string) => xs.some((x) => list(x?.from).map(String).includes(id));
  for (const s of states) {
    if (!/^[A-Z][A-Za-z0-9]*$/.test(String(s?.id ?? "")))
      problems.push(`state id "${s?.id}" is not PascalCase`);
    if (!STATE_KINDS.includes(s?.kind))
      problems.push(`state ${s?.id} has kind "${s?.kind}", not one of ${STATE_KINDS.join(", ")}`);
    if (NEEDS_ROLE.includes(s?.kind) && !norm(s?.role))
      problems.push(`state ${s?.id} (${s?.kind}) has no role`);
    if (s?.kind !== "rest" && !norm(s?.outcome)) problems.push(`state ${s?.id} has no outcome`);
    if (!norm(s?.holds?.label))
      problems.push(
        `state ${s?.id} has no holds.label: the entity's stage while in it ({ label, facts })`,
      );
    if (s?.holds && !Array.isArray(s.holds.facts))
      problems.push(`state ${s?.id}'s holds.facts is not a list (give [] for a pure label)`);
    if (!norm(s?.process)) problems.push(`state ${s?.id} names no process`);
    if (!Array.isArray(s?.next)) problems.push(`state ${s?.id} has no next list`);
    for (const n of list(s?.next))
      if (!ids.has(String(n?.to)) && !endNames.has(String(n?.to)))
        problems.push(`state ${s?.id} goes to "${n?.to}", neither a state nor an end`);
  }
  // Two states in sequence never hold the same facts: if nothing observable changed, they are one state.
  const factsOf = (s: any) =>
    [
      norm(s?.holds?.label).toLowerCase(),
      ...list(s?.holds?.facts)
        .map((h) => norm(h).toLowerCase())
        .sort(),
    ].join("|");
  const byId = new Map(states.map((s) => [String(s?.id), s]));
  for (const s of states)
    for (const n of list(s?.next)) {
      const t = byId.get(String(n?.to));
      if (t && t !== s && factsOf(t) && factsOf(t) === factsOf(s))
        problems.push(
          `${s.id} and ${t.id} follow each other with the same holds (label and facts): merge them, or name what changes`,
        );
    }
  for (const kind of ["step", "decision", "wait"])
    for (const id of itemsOf(inv, kind))
      if (!has(states, id)) problems.push(`${kind} item ${id} has no state`);
  for (const id of itemsOf(inv, "end"))
    if (!has(ends, id)) problems.push(`end item ${id} has no end`);
  for (const e of ends)
    if (!norm(e?.name) || !norm(e?.requires))
      problems.push(`end ${e?.name} lacks name or requires`);
  for (const id of itemsOf(inv, "loop")) {
    const loop = list(m.loops).find((l) => String(l?.item) === id);
    if (!loop) problems.push(`loop item ${id} has no loop`);
    else if (loop.bound === null || loop.bound === undefined) {
      if (!personLoop(loop, states) && !noLimitAnswer(loop, answers))
        problems.push(
          `loop ${id} has no bound: a loop no person can leave (an agent's revise, a retry) needs a whole number of rounds; only a loop through a person, or one an answer says has no limit, may give bound null`,
        );
    } else if (!(Number.isInteger(Number(loop.bound)) && Number(loop.bound) > 0))
      problems.push(
        `loop ${id}'s bound is not a whole number of rounds (give null for a loop through a person with no limit)`,
      );
  }
  if (m.conflicts !== undefined && !Array.isArray(m.conflicts))
    problems.push("conflicts is not a list");
  return [...problems, ...questionProblems(m.questions)];
}
export const ListStates = observe(
  {
    watch: [
      "file:/model/states.json",
      "file:/model/inventory.json",
      "file:/model/answers.json",
      "var:tries",
    ],
  },
  (d) =>
    bounded(
      statesProblems(
        json(d.get("file:/model/states.json")),
        json(d.get("file:/model/inventory.json")),
        list(json(d.get("file:/model/answers.json"))),
      ),
      d.get("var:tries"),
      "listed",
    ),
);

export const Publish = observe({ watch: ["var:published"] }, (d) =>
  d.get("var:published") ? "published" : undefined,
);
export const Stopped = observe({ watch: ["var:stopped"] }, (d) =>
  d.get("var:stopped") !== undefined ? "checkFailed" : undefined,
);
// timedOut is no failure: to fail the parent, a leaf returns failed at once.
export const TimedOut = observe({ watch: ["state:visit"] }, () => "failed");
