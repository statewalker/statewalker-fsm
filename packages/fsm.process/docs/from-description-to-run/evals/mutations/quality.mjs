#!/usr/bin/env node
// quality.mjs <scenario> <model.json> <out.json>: a cheap reading of a model against its scenario: each expectation met
// or not, demands of the source left out, things invented, events that are no single fact, outcomes nobody can check.
// It ranks variants of one scenario; it is no evaluation. A blind reader: it is told nothing of the variant.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// a fourth argument: the ground a grilling session settled, which holds as the source does
const [scenario, file, out, ground] = process.argv.slice(2);
const at = join(dirname(fileURLToPath(import.meta.url)), "../scenarios", scenario);
const m = JSON.parse(readFileSync(file, "utf8"));
// what only tests use says nothing of the process, and would tell the variants apart
const bare = (v) => {
  if (Array.isArray(v)) return v.map(bare);
  if (!v || typeof v !== "object") return v;
  const skip = new Set(["example", "counterExample", "fake", "trial", "src"]);
  return Object.fromEntries(
    Object.entries(v)
      .filter(([k]) => !skip.has(k))
      .map(([k, x]) => [k, bare(x)]),
  );
};
const lines = (v, pad = "") => {
  const flat = JSON.stringify(v);
  if (flat.length < 160 || !v || typeof v !== "object") return flat;
  const inner = `${pad} `;
  const all = Array.isArray(v)
    ? v.map((x) => inner + lines(x, inner))
    : Object.entries(v).map(([k, x]) => `${inner}${JSON.stringify(k)}: ${lines(x, inner)}`);
  return Array.isArray(v) ? `[\n${all.join(",\n")}\n${pad}]` : `{\n${all.join(",\n")}\n${pad}}`;
};
const list = (of) => ({ type: "array", items: of });
const obj = (props) => ({
  type: "object",
  properties: props,
  required: Object.keys(props),
  additionalProperties: false,
});
const text = { type: "string" };
const schema = obj({
  expectations: list(
    obj({ item: text, verdict: { type: "string", enum: ["met", "partly", "missing"] }, why: text }),
  ),
  omitted: list(obj({ source: text, why: text })),
  invented: list(obj({ step: text, why: text })),
  events: list(obj({ event: text, why: text })),
  outcomes: list(obj({ step: text, why: text })),
  faults: list(
    obj({ step: text, severity: { type: "string", enum: ["high", "medium", "low"] }, why: text }),
  ),
});
const prompt = `You judge a model of a written process: the steps, people, decisions, loops and ends a compiler will turn into a runnable state machine. Judge from the three texts below alone; use no tool but the one that returns your answer.

- **expectations**: one entry for each bullet of the expectations that speaks of the process (skip those about test paths), split where a bullet holds several separate demands: met, partly or missing.
- **omitted**: each demand of the source (work, a check, a limit, who decides, an order, a wait, an end) the model does not carry anywhere. A demand noted under departures, outOfScope or questions is not omitted.
- **invented**: steps, people or ends the source does not ask for, beyond a decline, a failure or a timeout.
- **events**: event descriptions that join two facts, or say what happens next instead of what happened.
- **outcomes**: step outcomes that no one could find false, or that only repeat the description.
- **faults**: anything else that makes a run go wrong: a wrong comparison or limit, an event leading to the wrong step or end, a value read before it is written or left stale, an instruction that contradicts the source.

The compiler sees to these, so they are no findings: a spawn's key on a later round (it adds the round), the text of ends and entity states, reads marked optional with a question mark, how a missing file reads (as empty).

Name only what you can point at; an empty list is a good answer.

<source>
${readFileSync(join(at, "source.md"), "utf8")}${ground ? `\n\nSettled with the process's owner, and holding as the text does (where the two differ, the owner is right):\n\n${readFileSync(ground, "utf8")}` : ""}
</source>

<expectations>
${readFileSync(join(at, "expectations.md"), "utf8")}
</expectations>

<model>
${lines(bare(m))}
</model>
`;
const r = spawnSync(
  "claude",
  // biome-ignore format: one flag and its value a line reads no better
  ["-p", "--model", process.env.QUALITY_MODEL ?? "sonnet", "--tools", "", "--json-schema", JSON.stringify(schema), "--output-format", "json"],
  {
    input: prompt,
    encoding: "utf8",
    maxBuffer: 1 << 28,
    cwd: mkdtempSync(join(tmpdir(), "quality-")),
    timeout: 600_000,
  },
);
const got = [JSON.parse(r.stdout)]
  .flat()
  .filter((x) => x.type === "result")
  .pop();
const a = got.structured_output ?? JSON.parse(got.result);
const n = (v) => a.expectations.filter((x) => x.verdict === v).length;
const share = (n("met") + n("partly") / 2) / Math.max(1, a.expectations.length);
const row = {
  share: Math.round(share * 1000) / 10,
  omitted: a.omitted.length,
  invented: a.invented.length,
  events: a.events.length,
  outcomes: a.outcomes.length,
  high: a.faults.filter((f) => f.severity === "high").length,
  faults: a.faults.length,
  cost: Math.round(got.total_cost_usd * 1000) / 1000,
};
writeFileSync(out, `${JSON.stringify({ row, ...a }, null, 1)}\n`);
console.log(JSON.stringify(row));
