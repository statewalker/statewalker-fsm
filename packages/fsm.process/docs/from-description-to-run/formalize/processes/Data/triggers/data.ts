// Data's triggers: the analysis is checked in code; a failed check goes back with its reason.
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

function dataProblems(data: any, inv: any): string[] {
  if (
    !data ||
    !Array.isArray(data.parameters) ||
    !Array.isArray(data.variables) ||
    !Array.isArray(data.files)
  )
    return [
      "model/data.json is not { parameters: [...], variables: [...], files: [...], questions: [...] }",
    ];
  const problems: string[] = [];
  const ids = itemIds(inv);
  const params = new Set(list(data.parameters).map((p) => String(p?.name)));
  for (const p of list(data.parameters))
    if (!norm(p?.name) || !norm(p?.type))
      problems.push(`a parameter lacks name or type: ${JSON.stringify(p).slice(0, 80)}`);
  for (const x of [...list(data.variables), ...list(data.files)]) {
    const name = norm(x?.name ?? x?.path);
    if (!name) {
      problems.push("a variable or file has neither name nor path");
      continue;
    }
    if (!Array.isArray(x?.producedBy) || !Array.isArray(x?.usedBy)) {
      problems.push(`${name} lacks producedBy or usedBy lists`);
      continue;
    }
    for (const s of [...x.producedBy, ...x.usedBy])
      if (!ids.has(String(s)))
        problems.push(`${name} names ${s}, which is no item of the inventory`);
    if (x.usedBy.length && !x.producedBy.length && !params.has(name))
      problems.push(`${name} is used but neither produced nor a parameter`);
    if (x.producedBy.length && !x.usedBy.length && x.result !== true)
      problems.push(`${name} is produced but neither used nor marked result: true`);
  }
  return [...problems, ...questionProblems(data.questions)];
}
export const ListData = observe(
  { watch: ["file:/model/data.json", "file:/model/inventory.json", "var:tries"] },
  (d) =>
    bounded(
      dataProblems(json(d.get("file:/model/data.json")), json(d.get("file:/model/inventory.json"))),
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
