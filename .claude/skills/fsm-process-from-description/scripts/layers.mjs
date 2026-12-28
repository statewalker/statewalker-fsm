// The layers check.sh runs before any path: routes (layer 1, routes.mjs) and rules (layer 2, cases.mjs), then the
// data-flow crossings no path proves (paths-needed.mjs). One load of the library for all three.
//   node layers.mjs <work> [--routes] [--cases] [--paths-needed] [--no-replay] [--out <dir>]
// No layer named: all three. Prints one line per finding (`ROUTE <kind> <where>: <reason>`, `RULE <kind> <leaf>: <case
// and reason>`), a status line per layer (`routes: ok (…)`, `cases: ok (…)`), indented information (rules no case
// reaches, pairs no trace takes, `paths-needed: …` and its NEEDED crossings), and exits 1 when a layer has a finding.
// --out <dir>: writes routes.json, cases.json and paths-needed.json there (Formalize's Paths reads them).
// --no-replay: no trace replay (check.sh's first pass: the traces in logs/check are the last run's, of an older chart).
// --replay-only: only the replay of logs/check's traces (check.sh's last pass, after the paths wrote them).
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { casesOf, rankCaseFindings } from "./cases.mjs";
import { branchLine, crossingLine, pathsNeeded } from "./paths-needed.mjs";
import { findingLine, loadLibrary, routesOf } from "./routes.mjs";

const argv = process.argv.slice(2);
const work = resolve(argv[0] ?? ".");
const named = ["--routes", "--cases", "--paths-needed"].filter((f) => argv.includes(f));
const want = (f) => !named.length || named.includes(f);
const out = argv.includes("--out") ? resolve(argv[argv.indexOf("--out") + 1]) : undefined;
if (out) mkdirSync(out, { recursive: true });
const save = (name, data) =>
  out && writeFileSync(join(out, name), `${JSON.stringify(data, null, 1)}\n`);
// routes.json without every route (each process's covering routes, its loops and the pairs no trace takes)
const compact = (r) => ({
  findings: r.findings,
  traces: r.traces,
  processes: Object.fromEntries(
    Object.entries(r.processes).map(([n, o]) => [
      n,
      {
        pairs: o.pairs,
        reachablePairs: o.reachablePairs,
        ends: o.ends,
        routes: o.routes.length,
        cover: o.cover,
        coverWithFailures: o.coverWithFailures,
        cycles: o.cycles,
        traces: o.traces,
        unproved: o.unproved,
      },
    ]),
  ),
});
let status = 0;
let loaded;
try {
  loaded = await loadLibrary(work);
} catch (e) {
  console.log(`ROUTE CHART       ${work}: the library does not load: ${e.message}`);
  process.exit(1);
}
let t = performance.now();
const routes = routesOf(work, loaded, { replay: !argv.includes("--no-replay") });
if (argv.includes("--replay-only")) {
  // check.sh's last step: the traces this run wrote, replayed by the walker (a mismatch: the walker and the engine disagree)
  const mism = routes.findings.filter((f) => f.kind === "REPLAY");
  for (const f of mism) console.log(findingLine(f));
  for (const [n, o] of Object.entries(routes.processes))
    if (o.traces && o.unproved.length)
      console.log(
        `  unproved  ${n}: ${o.unproved.length} of ${o.reachablePairs} pair(s) no path's trace takes, each on a covering route: ${o.unproved
          .map((p) => p.slice(n.length + 1))
          .slice(0, 12)
          .join(", ")}${o.unproved.length > 12 ? " …" : ""}`,
      );
  save("routes.json", compact(routes));
  process.exit(mism.length ? 1 : 0);
}
if (want("--routes")) {
  for (const f of routes.findings) console.log(findingLine(f));
  const facts = Object.entries(routes.processes).map(
    ([n, o]) => `${n} ${o.reachablePairs} pairs, ${o.cover.length} covering routes`,
  );
  console.log(
    `routes: ${routes.findings.length ? `${routes.findings.length} finding(s)` : "ok"} (${facts.join("; ")}${routes.traces ? `; ${routes.traces} traces replayed` : ""}; ${Math.round(performance.now() - t)} ms)`,
  );
  if (routes.traces)
    for (const [n, o] of Object.entries(routes.processes))
      if (o.traces && o.unproved.length)
        console.log(
          `  unproved  ${n}: ${o.unproved.length} pair(s) no path's trace takes (on the covering routes): ${o.unproved
            .map((p) => p.slice(n.length + 1))
            .slice(0, 12)
            .join(", ")}${o.unproved.length > 12 ? " …" : ""}`,
        );
  save("routes.json", compact(routes));
  if (routes.findings.length) status = 1;
}
if (want("--cases")) {
  t = performance.now();
  const cases = casesOf(work, loaded, routes);
  // the severities static.mjs gives (rankCaseFindings): errors stop the check, an unproved NO CASE is a warning
  const ranked = rankCaseFindings(work, loaded, routes, cases);
  const errors = ranked.findings.filter((f) => f.severity === "error");
  for (const f of errors) console.log(findingLine(f));
  console.log(
    `cases: ${errors.length ? `${errors.length} finding(s)` : "ok"} (${cases.totals.leaves} table leaves, ${cases.totals.cases} cases, ${cases.totals.handCases} from cases.json${ranked.produced ? `; ${ranked.produced} events produced only with route data` : ""}; ${Math.round(performance.now() - t)} ms)`,
  );
  for (const f of ranked.findings.filter((f) => f.severity !== "error"))
    console.log(`  warning   ${f.kind} ${f.where}: ${f.reason}`);
  for (const w of ranked.warnings) console.log(`  ${w.kind.padEnd(9)} ${w.where}: ${w.reason}`);
  save("cases.json", { ...cases, findings: ranked.findings, warnings: ranked.warnings });
  if (errors.length) status = 1;
}
if (want("--paths-needed")) {
  const pn = pathsNeeded(work, loaded, routes);
  console.log(
    `  paths-needed: ${pn.crossings.length} crossings, ${pn.crossings.length - pn.needed.length} covered, ${pn.needed.length} no path checks; keep ${pn.keep.length} of ${pn.paths.length} paths: ${pn.keep.join(", ")}`,
  );
  for (const c of pn.needed) console.log(`  ${crossingLine(c)}`);
  console.log(
    `  branches: ${pn.branches.length} decision branches, ${pn.branches.length - pn.untakenBranches.length} taken by a path`,
  );
  for (const b of pn.untakenBranches) console.log(`  ${branchLine(b)}`);
  save("paths-needed.json", pn);
}
process.exit(status);
