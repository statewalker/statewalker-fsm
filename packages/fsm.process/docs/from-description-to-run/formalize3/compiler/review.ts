// The review of a compiled library by somebody who did not write it: what they are given (the source, the owner's
// answers, and the charts as a text made from the compiled files, never from the model) and what is done with each
// finding: critical ones and those with a simple fix go to the writer at once, the rest is listed in RESULT.md.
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
  /** The source's words it is about, verbatim; empty for a contradiction inside the library. */
  source: string;
  fix: string;
};
export type Reviewed = {
  round: number;
  fix: ReviewFinding[];
  open: ReviewFinding[];
  /** Quote words the source does not have: nobody acts on them. */
  unfounded: ReviewFinding[];
};

const one = (t: unknown) => String(t ?? "").replace(/\s*\n\s*/g, " ⏎ ");
const json = (v: unknown) => JSON.stringify(v);
/** Fields every state has that say nothing of the process. */
const SKIP = new Set(["key", "states", "transitions", "events", "table", "cells"]);

/** A chart as text: each state once, nested, with its goal, criteria, data, rules and where each event leads. */
function chartText(chart: Json): string[] {
  const L: string[] = [];
  const names = (d: Json) => [
    ...(d?.files ?? []).map((x: Json) => x.path),
    ...(d?.variables ?? []).map((x: Json) => x.name),
  ];
  // a cell is described once, where it is first met
  const described = new Set<string>();
  const cells = (label: string, d: Json, pad: string) => {
    for (const x of [...(d?.files ?? []), ...(d?.variables ?? [])]) {
      const name = x.path ?? x.name;
      if (described.has(name) || name === "event") continue;
      described.add(name);
      L.push(
        `${pad}${label} ${name}: ${one(x.description)}${x.schema ? ` ${json(x.schema)}` : ""}`,
      );
    }
  };
  const walk = (s: Json, moves: Json[], depth: number) => {
    const pad = "  ".repeat(depth);
    const composite = s.states?.length;
    L.push(
      `${pad}${depth ? "state" : "process"} ${s.key}${composite && depth ? " (a phase)" : ""}`,
    );
    const p = `${pad}  `;
    cells("cell", s.cells, p);
    cells("cell", s.inputs, p);
    cells("cell", s.outputs, p);
    for (const [k, v] of Object.entries(s)) {
      if (SKIP.has(k)) continue;
      if (k === "acceptance")
        for (const c of v as Json[])
          L.push(
            `${p}must hold: ${one(c.says)}${c.when ? ` (when ${one(c.when)})` : ""} — ${one(c.how)}`,
          );
      else if (k === "inputs") L.push(`${p}reads: ${names(v).join(", ")}`);
      else if (k === "outputs")
        L.push(
          `${p}writes: ${
            names(v)
              .filter((x) => x !== "event")
              .join(", ") || "-"
          }`,
        );
      else if (k === "write")
        for (const w of v as Json[])
          L.push(
            `${p}writes the file ${one(w.path)}${w.shared ? " (shared)" : ""}${w.when ? ` when ${one(w.when)}` : ""}: ${one(w.content)}`,
          );
      else L.push(`${p}${k}: ${typeof v === "string" ? one(v) : json(v)}`);
    }
    const to = (e: string) => {
      const m =
        moves.find(([from, ev]) => from === s.key && ev === e) ??
        moves.find(([from, ev]) => from === s.key && ev === "*");
      return m ? m[2] || "out" : "handled above";
    };
    const rules = s.events ?? s.table ?? [];
    const told = new Set<string>();
    for (const r of Array.isArray(rules)
      ? rules
      : Object.entries(rules).map(([event, x]) => ({
          event,
          ...(typeof x === "string" ? { description: x } : (x as Json)),
        }))) {
      told.add(r.event);
      const { event, description, when, set, reason, ...rest } = r;
      L.push(
        `${p}${event} → ${to(event)}: ${one(description)}${when && when !== "true" ? ` | when ${one(when)}` : ""}${set ? ` | set ${json(set)}` : ""}${reason ? ` | reason ${one(reason)}` : ""}${Object.keys(rest).length ? ` | ${json(rest)}` : ""}`,
      );
    }
    for (const [from, ev, target] of moves)
      if (from === s.key && !told.has(ev)) L.push(`${p}${ev} → ${target || "out"}`);
    if (composite) {
      const first = (s.transitions ?? []).find((t: Json) => t[0] === "");
      L.push(`${p}starts at ${first?.[2]}`);
      for (const c of s.states) walk(c, s.transitions ?? [], depth + 1);
    }
  };
  walk(chart, [], 0);
  return L;
}

/** Every process of a compiled library as one text: its parameters, its chart, and its agents' instructions. */
export function libraryText(work: string): string {
  const root = join(work, "processes");
  const L: string[] = [
    "# The processes",
    "",
    'Each state is shown once. `event → target` is where an event leads ("out": it leaves the phase or the process, under that name). `when` and `set` are the code (CEL) that decides it. Text after "writes the file" is the template the code fills.',
    "",
  ];
  for (const name of existsSync(root) ? readdirSync(root).sort() : []) {
    const at = join(root, name);
    const chart = join(at, "process.fsm.json");
    if (!existsSync(chart)) continue;
    const manifest = JSON.parse(readFileSync(join(at, "process.json"), "utf8"));
    L.push(`## ${name}`, "", `parameters: ${json(manifest.parameters?.properties ?? {})}`, "");
    L.push(...chartText(JSON.parse(readFileSync(chart, "utf8"))), "");
    const prompts = join(at, "prompts");
    for (const f of existsSync(prompts) ? readdirSync(prompts).sort() : [])
      L.push(
        `### What the agent of ${name}/${f.replace(/\.md$/, "")} is told`,
        "",
        readFileSync(join(prompts, f), "utf8").trim(),
        "",
      );
  }
  return `${L.join("\n")}\n`;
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
export const contested = (m: Model): string =>
  (m.departures ?? [])
    .filter((d) => d.finding?.startsWith("review:"))
    .map((d) => `- [${d.finding}] ${d.why}\n`)
    .join("") || "Nothing.\n";

const plain = (t: string) =>
  t
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const RANK: Severity[] = ["critical", "high", "medium", "low"];

/** Who acts on each finding. */
export function sorted(findings: ReviewFinding[], source: string, round: number): Reviewed {
  const has = plain(source);
  const out: Reviewed = { round, fix: [], open: [], unfounded: [] };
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

/** A review's findings as the writer gets them, one a line. */
export const reviewText = (r: Reviewed): string =>
  r.fix
    .map(
      (f, i) =>
        `[review:${r.round}.${i + 1}] ${f.severity}, ${f.where}: ${one(f.text)}${f.source ? ` The source: "${one(f.source)}".` : ""} Suggested: ${one(f.fix)}\n`,
    )
    .join("");

/** The reviews of a library, first to last. */
export function reviewsOf(work: string): Reviewed[] {
  const out: Reviewed[] = [];
  for (let n = 1; existsSync(join(work, `logs/review-${n}.json`)); n++)
    out.push(JSON.parse(readFileSync(join(work, `logs/review-${n}.json`), "utf8")));
  return out;
}

/** RESULT.md's part on the reviews. */
export function reviewReport(reviews: Reviewed[]): string[] {
  const L = ["## Review", ""];
  if (!reviews.length) return [...L, "The library was not reviewed.", ""];
  const line = (f: ReviewFinding) =>
    `- ${f.severity} \`${f.where}\`: ${one(f.text)}${f.source ? ` (source: "${one(f.source)}")` : ""} Suggested: ${one(f.fix)}`;
  L.push(
    `${reviews.length} review(s), each in a conversation of its own that saw only the source, the owner's answers and the compiled processes.`,
    "",
  );
  for (const r of reviews) {
    const last = r === reviews.at(-1);
    L.push(
      `Review ${r.round}: ${r.fix.length} finding(s) sent to the writer, ${r.open.length} left open${r.unfounded.length ? `, ${r.unfounded.length} dropped (they quote words the source does not have)` : ""}.${last && r.fix.length ? " What this last review sent back was then checked by code only." : ""}`,
      ...r.fix.map((f) => `${line(f)}`),
      "",
    );
  }
  const open = reviews.flatMap((r) => r.open);
  if (open.length) L.push("Open, each worth an issue:", "", ...open.map(line), "");
  return L;
}
