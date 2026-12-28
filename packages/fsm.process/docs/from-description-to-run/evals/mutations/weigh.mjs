#!/usr/bin/env node
// weigh.mjs <library> <out.json> <name=findings.json>…: which of the reviewers' findings are real. All of them go, mixed and
// unnamed, to one careful reader who follows each through the library, groups those that say the same, and says how
// grave it is. Then each way of reviewing is counted: real faults found, false ones, those only it found.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CONTRACTS, materialOf, partsOf } from "../../formalize3/compiler/review.ts";

const [library, out, ...named] = process.argv.slice(2);
const m = JSON.parse(readFileSync(join(library, "model.json"), "utf8"));
const all = named.flatMap((n) => {
  const [who, file] = n.split("=");
  return JSON.parse(readFileSync(file, "utf8")).findings.map((f) => ({
    who,
    where: f.where ?? f.step,
    text: f.text ?? f.why,
  }));
});
// the same order each time, and none that tells who said what
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
all.sort((a, b) => hash(a.text) - hash(b.text));
const files = {};
for (const part of partsOf(library))
  for (const [p, t] of Object.entries(materialOf(library, m, part)))
    if (part === CONTRACTS ? p !== "contracts.json" : !/^started/.test(p))
      files[part === CONTRACTS ? p : `${part}/${p}`] = t;
const schema = {
  type: "object",
  required: ["verdicts"],
  additionalProperties: false,
  properties: {
    verdicts: {
      type: "array",
      items: {
        type: "object",
        required: ["id", "why", "real", "severity", "fault"],
        additionalProperties: false,
        properties: {
          id: { type: "integer" },
          why: { type: "string" },
          real: { type: "boolean" },
          severity: { type: "string", enum: ["critical", "high", "medium", "low"] },
          fault: { type: "integer" },
        },
      },
    },
  },
};
const prompt = `A written process (\`source.md\`, with \`answers.md\` from its owner) was turned into the state machines below. Several reviewers read them. Decide of each finding whether it is **real**: follow the route it speaks of through the files, state by state, and see whether the run does what the finding says, and whether that goes against the source or against the machine's own contract. Many are wrong: a rule elsewhere already prevents it, the source allows it, or it is a matter of taste. Doubt each until the files show it.

For each finding give: \`why\` (the states, rules or values that show it, in one or two sentences); \`real\`; \`severity\`: \`critical\` when a run acts against the source on a common route, \`high\` in a case that will happen, \`medium\` in a rare one, \`low\` for the rest; \`fault\`: the smallest id among the findings that name the same fault (its own id when it is alone). Give a verdict on every id.

<findings>
${all.map((f, i) => `${i + 1}. [${f.where}] ${f.text}`).join("\n")}
</findings>

${Object.entries(files)
  .map(([p, t]) => `<file path="${p}">\n${t.trimEnd()}\n</file>`)
  .join("\n\n")}
`;
const r = spawnSync(
  "claude",
  [
    "-p",
    "--model",
    process.env.WEIGH_MODEL ?? "opus",
    "--tools",
    "",
    "--json-schema",
    JSON.stringify(schema),
    "--output-format",
    "json",
  ],
  {
    input: prompt,
    encoding: "utf8",
    cwd: mkdtempSync(join(tmpdir(), "weigh-")),
    maxBuffer: 1 << 28,
  },
);
const said = [JSON.parse(r.stdout)].flat().find((x) => x.type === "result");
const verdicts = (said.structured_output ?? JSON.parse(said.result)).verdicts;
const rows = all.map((f, i) => ({
  id: i + 1,
  ...f,
  ...(verdicts.find((v) => v.id === i + 1) ?? { real: null }),
}));
const real = new Map();
for (const f of rows) if (f.real) real.set(f.fault, (real.get(f.fault) ?? new Set()).add(f.who));
const count = Object.fromEntries(
  named.map((n) => {
    const who = n.split("=")[0];
    const mine = rows.filter((f) => f.who === who);
    return [
      who,
      {
        real: [...real.values()].filter((s) => s.has(who)).length,
        alone: [...real.values()].filter((s) => s.size === 1 && s.has(who)).length,
        grave: new Set(
          mine
            .filter((f) => f.real && ["critical", "high"].includes(f.severity))
            .map((f) => f.fault),
        ).size,
        wrong: mine.filter((f) => f.real === false).length,
      },
    ];
  }),
);
const row = {
  faults: real.size,
  unjudged: rows.filter((f) => f.real === null).length,
  count,
  cost: said.total_cost_usd,
};
writeFileSync(out, `${JSON.stringify({ row, findings: rows }, null, 1)}\n`);
console.log(JSON.stringify(row));
