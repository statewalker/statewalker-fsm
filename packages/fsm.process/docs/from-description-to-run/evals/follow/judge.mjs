#!/usr/bin/env node
// judge.mjs <run> [cut]: the deviations each side names, marked by a blind judge (big tier). The sides are letters that
// change from case to case. Writes results/<run>/judged-<cut>.json; MACHINE=machine2 judges the repaired driver instead.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { arr, ask, obj, pool, spent, text } from "../from-artefacts/ask.mjs";
import { casesAt } from "../from-artefacts/score.mjs";
import { deviationsAt } from "../from-artefacts/truth/expected.mjs";
import { matched } from "./compare.mjs";
import { CUTS } from "./cuts.mjs";

const here = import.meta.dirname;
const run = process.argv[2];
const cut = process.argv[3] ?? "T3";
const T = CUTS[cut];
const read = (f) => readFileSync(join(here, f), "utf8");
const MACHINE = process.env.MACHINE ?? "machine";
const SIDES = ["reader", "facts", MACHINE];
const mark = MACHINE === "machine" ? "" : `-${MACHINE}`;
const { map } = matched(run);
const said = {};
for (const side of SIDES) {
  said[side] = {};
  for (const [c, r] of Object.entries(JSON.parse(read(`results/${run}/${side}.json`))[cut]))
    if (map[c]) said[side][map[c]] = r;
}
const PROCESS = {
  onboarding: read("../scenarios/s8-onboarding/source.md"),
  purchase: read("../from-artefacts/results/settled/purchase-settled.md"),
};
const marks = obj({
  letter: text,
  named: arr({ type: "integer" }),
  wrong: arr(text),
  useful: { type: "integer" },
  idle: { type: "integer" },
});
const SCHEMA = obj({ cases: arr(obj({ case: text, sides: arr(marks) })) });
const order = {};
const out = {};

function eventLine({ reports, item, at, ...more }) {
  const seen = !reports.length
    ? "never reported"
    : reports[0].at > T
      ? "not reported yet"
      : `reported ${reports[0].at.slice(0, 10)}`;
  return `  ${at.slice(0, 10)} ${item} ${Object.keys(more).length ? JSON.stringify(more) : ""} (${seen})`;
}
function caseText(c, i) {
  const letters = SIDES.map((_, k) => SIDES[(k + i * 2 + Number(run)) % 3]);
  order[c.id] = letters;
  const key = deviationsAt(c, T).map((d, k) => `  ${k + 1}. ${d.what ?? d}`);
  const reports = letters.map((side, k) => {
    const lines = (said[side][c.id]?.deviations ?? []).map((d) => `  - ${d.what}`);
    return `Report ${"ABC"[k]} names:\n${lines.join("\n") || "  nothing"}`;
  });
  return [
    `<case id="${c.id}">`,
    `${c.name}${c.start ? `, first agreed start 2027-${c.start}` : `, ${c.total} euros`}`,
    "What really happened:",
    ...c.events.filter((e) => e.at <= T).map(eventLine),
    "Deviations that a report must name:",
    ...(key.length ? key : ["  none"]),
    ...reports,
    "</case>",
  ].join("\n");
}
await pool(["onboarding", "purchase"], 2, async (kind) => {
  const cases = casesAt(cut).filter((c) => c.kind === kind);
  const prompt = `Three reports (A, B, C) followed the running cases of an office process, from mails, sheets and calendars. The letters stand for other makers in every case. You mark only what each report names as **deviations**: where the case left the written process, or where something went wrong that somebody must know.

<process>
${PROCESS[kind]}
</process>

The moment is ${T}. For every case and each of A, B, C return: \`named\`: the numbers of the deviations on the list that the report names in substance; \`wrong\`: its statements that are not true of what really happened, or that call a deviation what the process allows (quote each in a few words); \`useful\`: how many of its other statements are true and worth somebody's attention; \`idle\`: how many are true but nobody needs them. Every statement falls in exactly one of the four. Do not reward length.

${cases.map(caseText).join("\n\n")}`;
  const r = await ask(`judge-${run}/${cut}/${kind}${mark}`, prompt, SCHEMA, {
    tier: "big",
    effort: "medium",
  });
  for (const c of r.value.cases) {
    out[c.case] = {};
    for (const s of c.sides)
      out[c.case][order[c.case]["ABC".indexOf(s.letter)]] = {
        named: s.named,
        wrong: s.wrong,
        useful: s.useful,
        idle: s.idle,
      };
  }
});
const sum = {};
const known = casesAt(cut);
for (const side of SIDES) {
  const s = { key: 0, named: 0, wrong: 0, useful: 0, idle: 0 };
  for (const c of known) {
    s.key += deviationsAt(c, T).length;
    const y = out[c.id]?.[side];
    if (!y) continue;
    s.named += new Set(y.named).size;
    s.wrong += y.wrong.length;
    s.useful += y.useful;
    s.idle += y.idle;
  }
  sum[side] = s;
}
writeFileSync(
  join(here, "results", run, `judged-${cut}${mark}.json`),
  JSON.stringify({ sum, cases: out }, null, 1),
);
console.log(run, cut, JSON.stringify(sum), `spent $${spent().toFixed(2)}`);
