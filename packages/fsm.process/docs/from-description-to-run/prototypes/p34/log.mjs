// log.mjs <costs.json> <final-check.txt> "<calls>" <tag> <scenario> <out LOG.md>
import { readFileSync, writeFileSync } from "node:fs";
const [cf, fc, callsArg, tag, sc, out] = process.argv.slice(2);
const c = JSON.parse(readFileSync(cf, "utf8"));
const calls = callsArg.split(" ");
let cost = 0, sec = 0, checks = 0, checkSh = 0;
const rows = [];
for (const k of calls) {
  const x = c[k];
  if (!x) continue;
  cost += x.own; sec += x.sec; checks += x.checks; checkSh += x.checkSh;
  rows.push(`| ${k} | 1 | ${x.sec} | $${x.own.toFixed(4)} | ${x.models.join(", ")} | ${x.error ? "error" : "ok"} |`);
}
const last = readFileSync(fc, "utf8").trim().split("\n").pop();
const how = tag === "P3"
  ? "one writer call, the expert, one resumed fix call in which the writer runs check.sh itself (D's prompt-2)"
  : "one writer call, the expert, then at most two resumed fix rounds fed the driver's short findings (one line each); the writer ran only compile.ts --check, the driver ran every check";
writeFileSync(out, `# LOG: prototype ${tag}, ${sc}

This run was made by the prototype driver (\`prototypes/p34/p34.sh\`): D's pipeline with the extended model, ${how}. The writer worked in a folder outside the checkout, with a copy of the D folder and nothing of \`evals/\`. Costs are each call's own (a resumed or forked call's total less its base's). Validate and check runs below are the writer's.

| stage | calls | sec | cost (own) | models | exit |
| --- | --- | --- | --- | --- | --- |
${rows.join("\n")}

- machine time: ${sec} s; agent calls: ${rows.length}; cost: $${cost.toFixed(2)}
- validate attempts (the writer's compile.ts --check runs): ${checks}
- check runs (the writer's check.sh runs): ${checkSh}
- final check by the driver: ${last}
`);
