#!/usr/bin/env node
// fit.mjs <model.json> <vision.json> <out.json>: how far a model does what the owner has in mind where the text is
// silent: each fact the owner wrote down before the first question is held, not said, or gone against. A blind reader.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [file, vision, out] = process.argv.slice(2);
const { facts } = JSON.parse(readFileSync(vision, "utf8"));
const skip = new Set(["example", "counterExample", "fake", "trial", "src"]);
const bare = (v) =>
  Array.isArray(v)
    ? v.map(bare)
    : v && typeof v === "object"
      ? Object.fromEntries(
          Object.entries(v)
            .filter(([k]) => !skip.has(k))
            .map(([k, x]) => [k, bare(x)]),
        )
      : v;
const schema = {
  type: "object",
  required: ["facts"],
  additionalProperties: false,
  properties: {
    facts: {
      type: "array",
      items: {
        type: "object",
        required: ["n", "verdict", "why"],
        additionalProperties: false,
        properties: {
          n: { type: "integer" },
          verdict: { type: "string", enum: ["held", "partly", "silent", "against"] },
          why: { type: "string" },
        },
      },
    },
  },
};
const prompt = `Below is a model of a process (steps, people, decisions, loops, ends) and numbered facts its owner holds of it. For each fact, say from the model alone whether a run of it would keep the fact: \`held\` (its steps, rules, forms or instructions make it so), \`partly\`, \`silent\` (nothing in the model speaks of it), \`against\` (a run would do otherwise). One entry a fact, \`why\` in one sentence naming the step.

<facts>
${facts.map((f, i) => `${i + 1}. ${f}`).join("\n")}
</facts>

<model>
${JSON.stringify(bare(JSON.parse(readFileSync(file, "utf8"))), null, 1)}
</model>
`;
// biome-ignore format: one flag and its value a line reads no better
const r = spawnSync("claude", ["-p", "--model", process.env.QUALITY_MODEL ?? "sonnet", "--tools", "", "--json-schema", JSON.stringify(schema), "--output-format", "json"], { input: prompt, encoding: "utf8", maxBuffer: 1 << 28, cwd: mkdtempSync(join(tmpdir(), "fit-")), timeout: 600_000 });
const got = [JSON.parse(r.stdout)]
  .flat()
  .filter((x) => x.type === "result")
  .pop();
const a = got.structured_output ?? JSON.parse(got.result);
const n = (v) => a.facts.filter((x) => x.verdict === v).length;
const row = {
  facts: a.facts.length,
  held: n("held"),
  partly: n("partly"),
  silent: n("silent"),
  against: n("against"),
  cost: Math.round(got.total_cost_usd * 1000) / 1000,
};
writeFileSync(out, `${JSON.stringify({ row, ...a }, null, 1)}\n`);
console.log(JSON.stringify(row));
