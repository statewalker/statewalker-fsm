// The review of a compiled library by readers who did not write it, none seeing another's findings. Each reads the source,
// the owner's answers and every process as it was generated, and nothing the writer says of it, and follows one kind of
// thread through all the processes to its end:
//   words     what people say: requests, answers, reasons, refusals
//   bounds    what is promised or bounded: limits, deadlines, orders, exceptions
//   results   what the work finds or makes: documents, decisions, records, messages
// Most grave faults lie between two states or processes, each right by itself. Critical and high findings and those with a
// simple fix go to the writer at once, the rest is listed in RESULT.md.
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
  /** The source's words it goes against, verbatim. Empty where the processes contradict themselves. */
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

/** What each reader follows. */
export const THREADS: Record<string, string> = {
  words:
    "**What people say**: each request, answer, choice, reason, note and refusal. From the source and the forms, list every one a person can give, on each answer a form allows, blank ones too. Follow each: which cell keeps it, on this answer and on the others of the same form; what later step reads it; whether it reaches everybody the source says must act on it or be told. A value lost, overwritten, kept from an earlier round, or read by nobody is a finding; so is an answer the next steps do not carry out.",
  bounds:
    '**What is promised or bounded**: each limit, count, deadline, wait, order ("before", "never", "only after"), permission and exception. List every one of the source. Follow each: where it is counted or tested; what the value is at the first round, at the bound, after a stop and when the loop is entered again; what happens on silence. Follow every failure and every early exit also: what is then left undone, and whether the steps after it act as if it were done.',
  results:
    "**What the work finds or makes**: each document, verdict, list, record, message and change outside. List every one the source asks for. Follow each: who makes it and from what; on which routes it is missing or old; which record must name it, on the failed routes too; who must be shown it before they decide, and whether they are. Something done outside and then forgotten by the run is a finding; so is a report that says something was done where it was not. So is what a step finds still wrong or left out, when it ends in a note and no decision reads it: the run then ends as done, with the remainder in its own report.",
};

/** Added to the words where storylines live side by side. */
const SIDE_BY_SIDE =
  " Processes here live at the same time and hear of each other through shared facts (`facts/…` in the rules): also follow each fact from whoever writes it to every process and person it concerns, **whatever they wait for at that moment**: who does not hear it, or is not told, though it changes what they do, pay or may expect; who among the people the source names has no step, door or telling at all; what is announced as settled before all who must agree have; which silence stops others. `Desk…` (one for each role that is told something), `Door…` (what may be said at any time) and `Share` (writes a fact) are the compiler's own: their rules are right, look only at what is said in them.";
export const threadOf = (part: string, m: Model) =>
  part === "words" && m.facts?.length ? THREADS[part] + SIDE_BY_SIDE : THREADS[part];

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

/** The parts of a library's review: one for each kind of thread. */
export const partsOf = (work: string) => (processesOf(work).length ? Object.keys(THREADS) : []);

/** What every reader is given, by path. */
export function materialOf(work: string, m: Model): Record<string, string> {
  // the compiler's own process that writes a fact says nothing about this one
  const library = processesOf(work).flatMap((name) => {
    if (m.facts?.length && name === "Share") return [];
    const at = join(work, "processes", name);
    const prompts = join(at, "prompts");
    const files: [string, string][] = [
      ["contract.json", packed(contractOf(work, name))],
      ["process.fsm.json", packed(readJson(join(at, "process.fsm.json")))],
      ...(existsSync(prompts) ? readdirSync(prompts).sort() : []).map((f): [string, string] => [
        `prompts/${f}`,
        readFileSync(join(prompts, f), "utf8").trimEnd(),
      ]),
    ];
    return files.map(([p, text]) => `<file path="${name}/${p}">\n${text}\n</file>\n`);
  });
  return {
    "source.md": readFileSync(join(work, "source.md"), "utf8"),
    "answers.md": answersText(m),
    "library.md": library.join("\n"),
  };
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
    else if (["critical", "high"].includes(f.severity) || f.simple) out.fix.push(f);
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
        `[${idOf(r, i)}] ${f.severity}, ${f.where}: ${one(f.text)}${f.source ? ` The source: "${one(f.source)}".` : ""} Suggested: ${one(f.fix)}\n`,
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
    "Three readers who did not write the library read the source and every process as generated, each following one kind of thread to its end: what people say (words), what is promised or bounded (bounds), what the work finds or makes (results).",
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
