#!/usr/bin/env node
// read.mjs <run> <side> <cut>…: the two sides that are AI readers. Each case is read anew: the written process, today's
// date and the case's artefacts (side `reader`) or the dated facts taken from them once (side `facts`).
// Writes results/<run>/<side>.json: { cut: { caseId: report } }, and what each view cost to cost-<side>.json.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ask, pool, spent } from "../from-artefacts/ask.mjs";
import { explain, schemaOf } from "../from-artefacts/report.mjs";
import { EVIDENCE, show } from "../from-artefacts/show.mjs";
import { CUTS } from "./cuts.mjs";

const here = import.meta.dirname;
const [run, side, ...cuts] = process.argv.slice(2);
const read = (f) => readFileSync(join(here, f), "utf8");
const PROCESS = {
  onboarding: read("../scenarios/s8-onboarding/source.md"),
  purchase: read("../from-artefacts/results/settled/purchase-settled.md"),
};
const { cases, links, facts } = JSON.parse(read(`results/${run}/facts.json`));
const artefacts = JSON.parse(read("../from-artefacts/material/running.json"));
const file = join(here, "results", run, `${side}.json`);
const bill = join(here, "results", run, `cost-${side}.json`);
const old = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {});
const reports = old(file);
const costs = old(bill);
const fact = (f) =>
  `- ${f.happened}${f.reported.startsWith(f.happened) ? "" : ` (reported ${f.reported.slice(0, 10)})`} ${f.what} "${f.quote}" [${f.artefact}]${f.standing === "new" ? "" : ` (${f.standing})`}`;

const jobs = [];
for (const cut of cuts)
  for (const c of cases) {
    const T = CUTS[cut];
    const mine = artefacts.filter((a) => a.at < T && links[a.id]?.includes(c.id));
    if (!mine.length) continue;
    const known = facts.filter((f) => f.case === c.id && f.reported < T);
    const material =
      side === "reader"
        ? `Everything that came in about this case:\n\n${mine.map(show).join("\n\n")}`
        : `The dated facts of this case, taken from mails, sheets and calendars, each with the words that show it and the id of its artefact:\n\n<facts>\n${known.map(fact).join("\n")}\n</facts>`;
    const day = new Date(`${T.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-GB", {
      weekday: "long",
      timeZone: "UTC",
    });
    const prompt = `You follow one running case of an office process and say how it stands.\n\n<process>\n${PROCESS[c.kind]}\n</process>\n\n${EVIDENCE}\n\nThe case is **${c.name}** (${c.more}). An artefact may speak of other cases too: leave those out. It is now ${day} ${T.replace("T", " ")}.\n\nReport:\n${explain(c.kind)}\n\n${material}`;
    jobs.push({ cut, c, prompt });
  }
await pool(jobs, 6, async ({ cut, c, prompt }) => {
  const r = await ask(`${side}-${run}/${cut}/${c.id}`, prompt, schemaOf(c.kind));
  (reports[cut] ??= {})[c.id] = r.value;
  (costs[cut] ??= {})[c.id] = { usd: r.usd, sec: r.sec, in: r.in, out: r.out };
});
writeFileSync(file, JSON.stringify(reports, null, 1));
writeFileSync(bill, JSON.stringify(costs, null, 1));
for (const cut of cuts) {
  const x = Object.values(costs[cut]);
  console.log(
    `${run} ${side} ${cut}: ${x.length} cases, $${x.reduce((s, y) => s + y.usd, 0).toFixed(2)}, ${x.reduce((s, y) => s + y.sec, 0)}s; spent $${spent().toFixed(2)}`,
  );
}
