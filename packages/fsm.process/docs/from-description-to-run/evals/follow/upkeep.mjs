// upkeep.mjs: what the daily reading of new artefacts cost, and how many cases had news on a day
import { readFileSync } from "node:fs";

for (const r of ["1", "2"]) {
  const F = JSON.parse(readFileSync(`results/${r}/facts.json`));
  const A = JSON.parse(readFileSync("../from-artefacts/material/running.json"));
  const at = Object.fromEntries(A.map((a) => [a.id, a.at.slice(0, 10)]));
  const s = new Set();
  for (const f of F.facts) s.add(f.case + at[f.artefact]);
  const wk = {};
  for (const p of F.perDay) {
    const w = p.day < "2027-04-17" ? "T1" : p.day < "2027-05-08" ? "T2" : "T3";
    (wk[w] ??= []).push(p.usd);
  }
  console.log(
    r,
    "case-days with news",
    s.size,
    "days",
    F.perDay.length,
    Object.entries(wk).map(
      ([k, x]) =>
        k +
        " " +
        (x.reduce((a, b) => a + b) / x.length).toFixed(3) +
        "/day, total " +
        x.reduce((a, b) => a + b).toFixed(2),
    ),
  );
}
