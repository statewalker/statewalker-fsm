// dev.ts: the driver tried on the closed cases, with facts made by hand from the hidden truth: what is wrong here is the
// driver's or the machine's fault, not the reader's. The running cases are not looked at while the driver is made.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { follow, library } from "./follow.ts";

// biome-ignore lint/suspicious/noExplicitAny: JSON
type Json = any;
const here = process.env.FOLLOW_DIR!;
const { cases, expected, deviationsAt } = await import(
  join(here, "../from-artefacts/truth/expected.mjs")
);
const { scoreCase } = await import(join(here, "../from-artefacts/score.mjs"));
const { MODELS } = await import(join(here, "models.mjs"));
const { report, VIEWS } = await import(join(here, "view.mjs"));
const { oracle } = await import(join(here, "oracle.mjs"));
const [kind, set, only] = process.argv.slice(3);
const CUTS: string[] =
  set === "history"
    ? [
        "2027-01-22T18:00",
        "2027-01-29T18:00",
        "2027-02-10T18:00",
        "2027-02-19T18:00",
        "2027-03-05T18:00",
        "2027-03-26T18:00",
      ]
    : ["2027-04-16T18:00", "2027-05-07T18:00", "2027-05-28T18:00"];
const bundles = await library(join(process.env.LIBS!, kind, "processes"));
let right = 0;
let total = 0;
const jobs: Json[] = [];
for (const c of cases.filter(
  (x: Json) => x.kind === kind && x.set === set && (!only || x.id === only),
))
  for (const T of CUTS) if (oracle(c, T).length) jobs.push([c, T]);
const lines: string[] = [];
await Promise.all(
  Array.from({ length: Number(process.env.JOBS ?? 3) }, async () => {
    for (let j = jobs.shift(); j; j = jobs.shift()) {
      const [c, T] = j;
      const facts = oracle(c, T);
      try {
        const r = await follow(MODELS[kind], bundles, facts, T, VIEWS[kind]);
        const rep = report(kind, MODELS[kind], r, facts, T.slice(0, 10));
        const s = scoreCase(c, T, rep);
        right += s.right;
        total += s.total;
        const bad = [
          ...s.wrong,
          ...s.actionWrong.map((a: string) => `+${a}`),
          ...s.actionMissing.map((a: string) => `-${a}`),
          ...s.lateWrong,
          ...s.dueWrong,
        ];
        lines.push(
          `${c.id} ${T.slice(5, 10)} ${bad.length ? bad.join("; ") : "ok"}${only ? `\n   ${r.moves.map((m) => `${m.kind[0]}:${m.step}.${m.event}${m.outOfOrder ? "!order" : ""}${m.late ? "!late" : ""}`).join(" ")}\n   open ${JSON.stringify(r.open)} then ${JSON.stringify(r.then)} end ${r.ended}` : ""}${rep.deviations.length || deviationsAt(c, T).length ? `\n      dev: ${rep.deviations.map((d: Json) => d.what).join(" | ")}` : ""}`,
        );
      } catch (e) {
        lines.push(`${c.id} ${T.slice(5, 10)} FAILED ${(e as Error).stack?.slice(0, 400)}`);
      }
    }
  }),
);
void expected;
console.log(lines.sort().join("\n"));
console.log(`${kind} ${set}: ${right} of ${total} statements right`);
process.exit(0);
