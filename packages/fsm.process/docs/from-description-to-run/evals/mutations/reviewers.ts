#!/usr/bin/env node
// (The isolated review it was first measured against, one reader of the contracts and one of each process, and small
// readers who vote, are at commit 3dfcaf9d.)
// reviewers.ts <strategy> <library> <out.json>: one way of reviewing a compiled library, on a library with planted
// faults (or with none). Every reader gets its texts in the prompt, answers once, and never sees expectations.md.
//   whole    one reader: the source and all processes
//   cases    one reader plays concrete cases of the source through the processes, step by step
//   follow   three readers, each following one kind of thread through every process to its end: what people say,
//            what is promised or bounded, what the work finds or makes
//   follow-small   the same threads read by the small tier, twice each; every finding stands
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { materialOf, THREADS } from "../../formalize3/compiler/review.ts";

const [strategy, library, out] = process.argv.slice(2);
const MODEL = process.env.REVIEW_MODEL ?? "sonnet";
// biome-ignore lint/suspicious/noExplicitAny: JSON
type Json = any;
const SMALL = strategy === "follow-small";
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

const everything = () => inline(materialOf(library, m));
const answer = `- \`severity\`: \`critical\` when a run acts against the source on a common route; \`high\` in a case that will happen; \`medium\` in a rare one; \`low\` for the rest.
- \`simple\`: true when the fix is a small change in one place.
- \`where\`: \`Process/State\`. \`text\`: what is wrong and what a run then does, in two or three sentences. \`source\`: the source's words it goes against, copied exactly, or "". \`fix\`: a sentence.
Give no more than twelve; an empty list is a good answer. Follow the route that shows a finding before you give it, and drop it when you cannot. Naming and style are no findings.`;
const about =
  '`process.fsm.json` holds a hierarchical state machine: its states, their data, their events (`when`, `set` and templates are CEL code that decides) and its `transitions` (`[from, event, to]`; `""` as the target leaves the phase or the process). `prompts.md` holds what each agent state is told.';
const follow = Object.entries(THREADS).map(([part, what]) => ({
  part,
  prompt: `A written process (\`source.md\`, with \`answers.md\` from its owner) was turned into the processes below. ${about}\n\nOther readers judge the rest. You follow one kind of thread through all the processes, from where it starts to its end: ${what}.\n\nWork thread by thread, on the rare routes as on the common one: the plain route has been tested.\n\n${answer}\n\n${everything()}\n`,
}));
const prompts: Record<string, { part: string; prompt: string }[]> = {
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
  follow,
  "follow-small": [1, 2].flatMap(() => follow),
};
const got = await Promise.all(
  prompts[strategy].map(async (p) => ({
    part: p.part,
    ...(await ask(p.prompt, SMALL ? "haiku" : MODEL)),
  })),
);
const findings = got.flatMap((g) => g.findings);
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
