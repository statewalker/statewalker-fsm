#!/usr/bin/env node
// reviewers.ts <strategy> <library> <out.json>: one way of reviewing a compiled library, on a library with planted
// faults (or with none). Every reader gets its texts in the prompt, answers once, and never sees expectations.md.
//   parts    the source against the contracts, each process against its own contract (the frozen way's material)
//   whole    one reader: the source and all processes
//   cases    one reader plays concrete cases of the source through the processes, step by step
//   vote     `parts` by the small tier, three times each; a finding two of three name stands
//   follow   three readers, each following one kind of thread through every process to its end: what people say,
//            what is promised or bounded, what the work finds or makes
//   follow-small   the same threads read by the small tier, twice each; every finding stands
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CONTRACTS, materialOf, partsOf } from "../../formalize3/compiler/review.ts";

const [strategy, library, out] = process.argv.slice(2);
const MODEL = process.env.REVIEW_MODEL ?? "sonnet";
const PROMPTS = join(import.meta.dirname, "../../formalize3/processes/ReviewPart/prompts");
// biome-ignore lint/suspicious/noExplicitAny: JSON
type Json = any;
const SMALL = ["vote", "follow-small"].includes(strategy);
type Finding = {
  severity: string;
  simple: boolean;
  where: string;
  text: string;
  source: string;
  fix: string;
};

const m = JSON.parse(readFileSync(join(library, "model.json"), "utf8"));
const text = { type: "string" };
const schema = {
  type: "object",
  required: ["findings"],
  additionalProperties: false,
  properties: {
    findings: {
      type: "array",
      items: {
        type: "object",
        required: ["severity", "simple", "where", "text", "source", "fix"],
        additionalProperties: false,
        properties: {
          severity: { type: "string", enum: ["critical", "high", "medium", "low"] },
          simple: { type: "boolean" },
          where: text,
          text,
          source: text,
          fix: text,
        },
      },
    },
  },
};
const inline = (files: Record<string, string>) =>
  Object.entries(files)
    .map(([p, t]) => `<file path="${p}">\n${t.trimEnd()}\n</file>`)
    .join("\n\n");
const ask = (prompt: string, model: string) =>
  new Promise<{ findings: Finding[]; cost: number; sec: number }>((done, fail) => {
    const t = Date.now();
    const cwd = mkdtempSync(join(tmpdir(), "review-"));
    // biome-ignore format: one flag and its value a line reads no better
    const c = spawn("claude", ["-p", "--model", model, "--tools", "", "--json-schema", JSON.stringify(schema), "--output-format", "json"], { cwd });
    let said = "";
    c.stdout.on("data", (b) => {
      said += b;
    });
    c.on("close", () => {
      try {
        const r = [JSON.parse(said)].flat().find((x: Json) => x.type === "result");
        const a = r.structured_output ?? JSON.parse(r.result);
        done({
          findings: a.findings,
          cost: r.total_cost_usd,
          sec: Math.round((Date.now() - t) / 1000),
        });
      } catch (e) {
        fail(new Error(`${(e as Error).message}: ${said.slice(0, 300)}`));
      }
    });
    c.stdin.end(prompt);
  });

const parts = partsOf(library).map((part) => {
  const how = readFileSync(
    join(PROMPTS, part === CONTRACTS ? "JudgeContracts.md" : "JudgeProcess.md"),
    "utf8",
  );
  return {
    part,
    prompt: `${how}\nThe files follow; you have no tool but the one that returns your answer.\n\n${inline(materialOf(library, m, part))}\n`,
  };
});
const everything = () => {
  const files: Record<string, string> = {};
  for (const part of partsOf(library))
    for (const [p, t] of Object.entries(materialOf(library, m, part)))
      if (part === CONTRACTS ? p !== "contracts.json" : !/^started/.test(p))
        files[part === CONTRACTS ? p : `${part}/${p}`] = t;
  return inline(files);
};
const answer = `- \`severity\`: \`critical\` when a run acts against the source on a common route; \`high\` in a case that will happen; \`medium\` in a rare one; \`low\` for the rest.
- \`simple\`: true when the fix is a small change in one place.
- \`where\`: \`Process/State\`. \`text\`: what is wrong and what a run then does, in two or three sentences. \`source\`: the source's words it goes against, copied exactly, or "". \`fix\`: a sentence.
Give no more than twelve; an empty list is a good answer. Follow the route that shows a finding before you give it, and drop it when you cannot. Naming and style are no findings.`;
const about =
  '`process.fsm.json` holds a hierarchical state machine: its states, their data, their events (`when`, `set` and templates are CEL code that decides) and its `transitions` (`[from, event, to]`; `""` as the target leaves the phase or the process). `prompts.md` holds what each agent state is told.';
const THREADS = {
  words: `**what people say**: each request, answer, choice, reason, note and refusal. From the source and the forms, list every one a person can give, on each answer a form allows, blank ones too. Follow each: which cell keeps it, on this answer and on the others of the same form; what later step reads it; whether it reaches everybody the source says must act on it or be told. A value lost, overwritten, kept from an earlier round, or read by nobody is a finding; so is an answer the next steps do not carry out`,
  bounds: `**what is promised or bounded**: each limit, count, deadline, wait, order ("before", "never", "only after"), permission and exception. List every one of the source. Follow each: where it is counted or tested; what the value is at the first round, at the bound, after a stop and when the loop is entered again; what happens on silence. Follow every failure and every early exit also: what is then left undone, and whether the steps after it act as if it were done`,
  results: `**what the work finds or makes**: each document, verdict, list, record, message and change outside. List every one the source asks for. Follow each: who makes it and from what; on which routes it is missing or old; which record must name it, on the failed routes too; who must be shown it before they decide, and whether they are. Something done outside and then forgotten by the run is a finding; so is a report that says something was done where it was not`,
};
const follow = Object.entries(THREADS).map(([part, what]) => ({
  part,
  prompt: `A written process (\`source.md\`, with \`answers.md\` from its owner) was turned into the processes below. ${about}\n\nOther readers judge the rest. You follow one kind of thread through all the processes, from where it starts to its end: ${what}.\n\nWork thread by thread, on the rare routes as on the common one: the plain route has been tested.\n\n${answer}\n\n${everything()}\n`,
}));
const prompts: Record<string, { part: string; prompt: string }[]> = {
  parts,
  whole: [
    {
      part: "whole",
      prompt: `A written process (\`source.md\`, with \`answers.md\` from its owner) was turned into the processes below. ${about} Judge whether they do what the source asks: work, checks, limits, people, orders, waits and ends, on every route, and whether they contradict themselves.\n\n${answer}\n\n${everything()}\n`,
    },
  ],
  cases: [
    {
      part: "cases",
      prompt: `A written process (\`source.md\`, with \`answers.md\` from its owner) was turned into the processes below. ${about}\n\nFrom the source alone, make up eight concrete cases with names, amounts and dates that between them reach every end, every limit from both sides, every refusal, every silence and every loop to its bound. For each, say to yourself what the source wants to happen; then play it through the processes state by state, with the values each cell holds, and compare. Report only where the two differ.\n\n${answer}\n\n${everything()}\n`,
    },
  ],
  vote: [1, 2, 3].flatMap(() => parts),
  follow,
  "follow-small": [1, 2].flatMap(() => follow),
};
const got = await Promise.all(
  prompts[strategy].map(async (p) => ({
    part: p.part,
    ...(await ask(p.prompt, SMALL ? "haiku" : MODEL)),
  })),
);
let findings = got.flatMap((g) => g.findings);
if (strategy === "vote") {
  // two readers name the same state: the finding stands, once
  const state = (f: Finding) => f.where.split(/[\s,:(]/)[0];
  const by = new Map<string, Set<number>>();
  got.forEach((g, i) => {
    for (const f of g.findings) by.set(state(f), (by.get(state(f)) ?? new Set()).add(i));
  });
  // of the readers who named it, the one with most to say of it speaks: a state may hold two faults
  findings = [...by].flatMap(([s, who]) => {
    if (who.size < 2) return [];
    const of = [...who].map((i) => got[i].findings.filter((f) => state(f) === s));
    return of.sort((x, y) => y.length - x.length)[0];
  });
}
const row = {
  strategy,
  model: SMALL ? "haiku" : MODEL,
  library: library.split("/").at(-1),
  cost: Math.round(got.reduce((n, g) => n + g.cost, 0) * 1000) / 1000,
  sec: Math.max(...got.map((g) => g.sec)),
  findings: findings.length,
};
writeFileSync(out, `${JSON.stringify({ row, findings }, null, 1)}\n`);
console.log(JSON.stringify(row));
