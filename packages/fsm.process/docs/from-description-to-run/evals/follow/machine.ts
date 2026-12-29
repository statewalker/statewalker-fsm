// machine.ts <run>: the third side. The same facts, played into the state machine by code; no AI call.
// Writes results/<run>/$OUT.json (machine: the driver as it was at the blind run; machine2: repaired after it): { cut: { caseId: report } }, and the seconds it took.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Fact, follow, library } from "./follow.ts";

// biome-ignore lint/suspicious/noExplicitAny: JSON
type Json = any;
const here = process.env.FOLLOW_DIR!;
const { MODELS } = await import(join(here, "models.mjs"));
const { report, VIEWS } = await import(join(here, "view.mjs"));
const { CUTS } = await import(join(here, "cuts.mjs"));
const run = process.argv[3];
const only = process.argv[4];
const dir = join(here, "results", run);
const { cases, facts } = JSON.parse(readFileSync(join(dir, "facts.json"), "utf8"));
const bundles: Json = {};
for (const kind of Object.keys(MODELS))
  bundles[kind] = await library(join(process.env.LIBS!, kind, "processes"));
const jobs: Json[] = [];
for (const [cut, T] of Object.entries(CUTS) as [string, string][])
  for (const c of cases) {
    const mine = facts
      .filter((f: Json) => f.case === c.id && f.reported < T)
      .map((f: Json, id: number) => ({ ...f, id }));
    if (mine.length && (!only || only === c.id)) jobs.push({ cut, T, c, mine });
  }
const reports: Json = {};
const sec: Json = {};
await Promise.all(
  Array.from({ length: Number(process.env.JOBS ?? 3) }, async () => {
    for (let j = jobs.shift(); j; j = jobs.shift()) {
      const { cut, T, c, mine } = j as { cut: string; T: string; c: Json; mine: Fact[] };
      const t = Date.now();
      try {
        const r = await follow(MODELS[c.kind], bundles[c.kind], mine, T, VIEWS[c.kind]);
        reports[cut] ??= {};
        reports[cut][c.id] = report(c.kind, MODELS[c.kind], r, mine, T.slice(0, 10));
        if (only)
          console.log(
            `${cut}\n  ${r.moves.map((m) => `${m.kind[0]}:${m.step}.${m.event}${m.fact ? `(${m.fact.artefact})` : ""}`).join(" ")}\n  open ${JSON.stringify(r.open)}\n  then ${JSON.stringify(r.then)}\n  unfit ${r.unfit.map((f) => `${f.step}.${f.answer} ${f.what}`).join(" | ")}`,
          );
      } catch (e) {
        console.log(`${run} ${cut} ${c.id} FAILED ${(e as Error).stack?.slice(0, 300)}`);
      }
      sec[cut] = (sec[cut] ?? 0) + (Date.now() - t) / 1000;
    }
  }),
);
if (!only)
  writeFileSync(
    join(dir, `${process.env.OUT ?? "machine2"}.json`),
    JSON.stringify(reports, null, 1),
  );
console.log(`${run} machine: seconds of work ${JSON.stringify(sec)}`);
process.exit(0);
