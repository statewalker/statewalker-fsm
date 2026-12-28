// The review of a compiled library by readers who did not write it, one for each part, none seeing another's:
//   contracts   the source and the owner's answers against the contracts of all processes, with nothing of their insides
//   <Process>   one process as it was generated against its own contract, with the contracts of the processes it starts
//               (black boxes), and nothing of the source
// A contract is what a process promises: its goal, acceptance criteria, parameters, ends and results. Critical findings
// and those with a simple fix go to the writer at once, the rest is listed in RESULT.md.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Json, Model } from "./model.ts";

export type Severity = "critical" | "high" | "medium" | "low";
export type ReviewFinding = {
  severity: Severity;
  /** Whether its fix is a small change in one place. */
  simple: boolean;
  /** `Process/State`, or the process. */
  where: string;
  text: string;
  /** The words it goes against, verbatim: the source's, or the contract's. Empty where a process contradicts itself. */
  source: string;
  fix: string;
};
export type Reviewed = {
  round: number;
  part: string;
  fix: ReviewFinding[];
  open: ReviewFinding[];
  /** Quote words their reader was not given: nobody acts on them. */
  unfounded: ReviewFinding[];
};

/** The part that reads the source against the contracts. */
export const CONTRACTS = "contracts";

const one = (t: unknown) => String(t ?? "").replace(/\s*\n\s*/g, " ⏎ ");

/** The same JSON with short values on one line: the files hold a value a line, and a reader's tool cuts long ones. */
export function packed(v: Json, pad = ""): string {
  const flat = JSON.stringify(v);
  if (flat.length + pad.length <= 160 || !v || typeof v !== "object") return flat;
  const inner = `${pad} `;
  const items = Array.isArray(v)
    ? v.map((x) => inner + packed(x, inner))
    : Object.entries(v).map(([k, x]) => `${inner}${JSON.stringify(k)}: ${packed(x, inner)}`);
  const [open, close] = Array.isArray(v) ? "[]" : "{}";
  return `${open}\n${items.join(",\n")}\n${pad}${close}`;
}

const readJson = (file: string): Json => JSON.parse(readFileSync(file, "utf8"));
const processesOf = (work: string) => {
  const root = join(work, "processes");
  return existsSync(root)
    ? readdirSync(root)
        .filter((x) => existsSync(join(root, x, "process.fsm.json")))
        .sort()
    : [];
};

/** What a process promises whoever starts it, and nothing of how it keeps it. */
export function contractOf(work: string, name: string): Json {
  const at = join(work, "processes", name);
  const chart = readJson(join(at, "process.fsm.json"));
  const manifest = readJson(join(at, "process.json"));
  return {
    process: name,
    description: chart.description,
    goal: chart.goal,
    outcome: chart.outcome,
    acceptance: (chart.acceptance ?? []).map((c: Json) => ({
      says: c.says,
      ...(c.when ? { when: c.when } : {}),
    })),
    parameters: manifest.parameters,
    ends: chart.ends ?? [],
    results: chart.outputs ?? {},
    ...(manifest.imports ? { imports: manifest.imports } : {}),
    ...(manifest.exports ? { exports: manifest.exports } : {}),
  };
}

const startedBy = (s: Json): string[] => [
  ...(s.spawns ?? []).map((x: Json) => (typeof x === "string" ? x : x.process)),
  ...(s.states ?? []).flatMap(startedBy),
];

/** The parts of a library's review. */
export const partsOf = (work: string) => [CONTRACTS, ...processesOf(work)];

/** What the reader of one part is given, by path. */
export function materialOf(work: string, m: Model, part: string): Record<string, string> {
  const list = (names: string[]) => `${packed(names.map((x) => contractOf(work, x)))}\n`;
  if (part === CONTRACTS)
    return {
      "source.md": readFileSync(join(work, "source.md"), "utf8"),
      "answers.md": answersText(m),
      "contracts.json": list(processesOf(work)),
    };
  const at = join(work, "processes", part);
  const chart = readJson(join(at, "process.fsm.json"));
  const out: Record<string, string> = {
    "contract.json": `${packed(contractOf(work, part))}\n`,
    "process.fsm.json": `${packed(chart)}\n`,
  };
  const started = [...new Set(startedBy(chart))].sort();
  if (started.length) out["started-processes.json"] = list(started);
  const prompts = join(at, "prompts");
  // one file, each prompt as it is: an agent state's inputs are named files
  const all = (existsSync(prompts) ? readdirSync(prompts).sort() : []).map(
    (f) =>
      `<prompt file="prompts/${f}">\n${readFileSync(join(prompts, f), "utf8").trimEnd()}\n</prompt>\n`,
  );
  if (all.length) out["prompts.md"] = all.join("\n");
  return out;
}

/** What the owner settled: a reviewer who does not know would call their decisions mistakes. */
export const answersText = (m: Model): string =>
  (m.answers ?? [])
    .map((a: Json) => {
      const q = (m.questions ?? []).find((x: Json) => x.id === a.id);
      return `- ${a.question ?? q?.question ?? a.id}: ${a.answer}\n`;
    })
    .join("") || "The owner was asked nothing.\n";

/** The reviews' findings the writer judges wrong. */
export const contested = (m: Model, part: string): string =>
  (m.departures ?? [])
    .filter((d) => d.finding?.startsWith("review:") && d.finding.split(".")[1] === part)
    .map((d) => `- [${d.finding}] ${d.why}\n`)
    .join("") || "Nothing.\n";

const plain = (t: string) =>
  t
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const RANK: Severity[] = ["critical", "high", "medium", "low"];

/** Who acts on each finding. */
export function sorted(
  findings: ReviewFinding[],
  given: string,
  round: number,
  part: string,
): Reviewed {
  const has = plain(given);
  const out: Reviewed = { round, part, fix: [], open: [], unfounded: [] };
  for (const f of [...findings].sort(
    (a, b) => RANK.indexOf(a.severity) - RANK.indexOf(b.severity),
  )) {
    // a quote may leave words out: every part between dots must be there
    const parts = f.source
      .split(/…|\.\.\.|\[[^\]]*\]/)
      .map(plain)
      .filter(Boolean);
    if (!parts.every((x) => has.includes(x))) out.unfounded.push(f);
    else if (f.severity === "critical" || f.simple) out.fix.push(f);
    else out.open.push(f);
  }
  return out;
}

const idOf = (r: Reviewed, i: number) => `review:${r.round}.${r.part}.${i + 1}`;

/** A review's findings as the writer gets them, one a line. */
export const reviewText = (r: Reviewed): string =>
  r.fix
    .map(
      (f, i) =>
        `[${idOf(r, i)}] ${f.severity}, ${f.where}: ${one(f.text)}${f.source ? ` ${r.part === CONTRACTS ? "The source" : "The contract"}: "${one(f.source)}".` : ""} Suggested: ${one(f.fix)}\n`,
    )
    .join("");

/** Whether the writer contests everything a review sent back: there is nothing to look at again. */
export const allContested = (m: Model, r: Reviewed) =>
  r.fix.every((_, i) => (m.departures ?? []).some((d) => d.finding === idOf(r, i)));

/** The reviews of a library, in the order of their rounds. */
export function reviewsOf(work: string): Reviewed[] {
  const logs = join(work, "logs");
  return (existsSync(logs) ? readdirSync(logs) : [])
    .filter((f) => /^review-\d+-\w+\.json$/.test(f))
    .map((f): Reviewed => readJson(join(logs, f)))
    .sort((a, b) => a.round - b.round || (a.part < b.part ? -1 : 1));
}

/** RESULT.md's part on the reviews. */
export function reviewReport(reviews: Reviewed[]): string[] {
  const L = ["## Review", ""];
  if (!reviews.length) return [...L, "The library was not reviewed.", ""];
  const line = (f: ReviewFinding) =>
    `- ${f.severity} \`${f.where}\`: ${one(f.text)}${f.source ? ` (it says: "${one(f.source)}")` : ""} Suggested: ${one(f.fix)}`;
  L.push(
    "One reader compared the source with the contracts of the processes (goal, acceptance criteria, parameters, ends, results), seeing nothing of their insides. One reader for each process compared it, as generated, with its own contract, seeing neither the source nor the insides of the processes it starts.",
    "",
    "| round | read | sent to the writer | left open | dropped (quote what is not there) |",
    "| --- | --- | --- | --- | --- |",
    ...reviews.map(
      (r) =>
        `| ${r.round} | ${r.part} | ${r.fix.length} | ${r.open.length} | ${r.unfounded.length} |`,
    ),
    "",
  );
  const last = Math.max(...reviews.map((r) => r.round));
  const sent = reviews.flatMap((r) => r.fix);
  if (sent.length) L.push("Sent to the writer:", "", ...sent.map(line), "");
  if (reviews.some((r) => r.round === last && r.fix.length))
    L.push("What the last round sent back was then checked by code only.", "");
  const open = reviews.flatMap((r) => r.open);
  if (open.length) L.push("Open, each worth an issue:", "", ...open.map(line), "");
  return L;
}
