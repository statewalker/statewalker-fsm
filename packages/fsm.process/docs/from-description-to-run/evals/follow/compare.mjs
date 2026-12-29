#!/usr/bin/env node
// compare.mjs [V] [side]: every side of every run against the hidden truth, by code: links, statements, next steps,
// agreement of the two runs, cost. A case of a run is the true case most of its mails belong to.
// Writes results/compare.json.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { agreement, casesAt, scoreCase } from "../from-artefacts/score.mjs";
import { CUTS } from "./cuts.mjs";

const here = import.meta.dirname;
const has = (f) => existsSync(join(here, f));
const read = (f) => JSON.parse(readFileSync(join(here, f), "utf8"));
const TRUE = read("../from-artefacts/truth/links.json");
const RUNNING = new Set(read("../from-artefacts/material/running.json").map((a) => a.id));
const SIDES = ["reader", "facts", "machine", "machine2"];
const pct = (a, b) => `${((100 * a) / b).toFixed(1)}%`;

/** The true case behind each case of a run, and how good the links are */
export function matched(run) {
  const { cases, links } = read(`results/${run}/facts.json`);
  const votes = {};
  for (const [a, mine] of Object.entries(links))
    for (const c of mine)
      for (const t of TRUE[a]?.cases ?? []) {
        votes[c] ??= {};
        votes[c][t] = (votes[c][t] ?? 0) + 1 / TRUE[a].cases.length;
      }
  const all = cases.flatMap((c) =>
    Object.entries(votes[c.id] ?? {}).map(([t, n]) => ({ c: c.id, t, n })),
  );
  const map = {};
  const taken = new Set();
  for (const { c, t } of all.sort((x, y) => y.n - x.n)) {
    if (map[c] || taken.has(t)) continue;
    map[c] = t;
    taken.add(t);
  }
  const l = { right: 0, wrong: [], missed: [] };
  for (const [a, x] of Object.entries(TRUE)) {
    if (!RUNNING.has(a)) continue;
    const said = (links[a] ?? []).map((c) => map[c] ?? c);
    for (const c of said)
      if (x.cases.includes(c)) l.right++;
      else l.wrong.push(`${a}>${c}`);
    for (const c of x.cases) if (!said.includes(c)) l.missed.push(`${a}>${c}`);
  }
  return {
    map,
    links: l,
    extra: cases.filter((c) => !map[c.id]).map((c) => `${c.id} ${c.name}`),
    cases: cases.length,
  };
}

function main() {
  const verbose = process.argv[2] === "V";
  const of = {};
  const out = { links: {}, sides: {}, agreement: {}, cost: {} };
  for (const run of ["1", "2"].filter((r) => has(`results/${r}/facts.json`))) {
    const m = matched(run);
    out.links[run] = {
      cases: m.cases,
      extra: m.extra,
      right: m.links.right,
      wrong: m.links.wrong,
      missed: m.links.missed,
    };
    console.log(
      `run ${run}: ${m.cases} cases, not real or double: ${m.extra.join(", ") || "none"}; links right ${m.links.right}, wrong ${m.links.wrong.length}, missed ${m.links.missed.length}`,
    );
    if (verbose)
      console.log(`  wrong ${m.links.wrong.join(" ")}\n  missed ${m.links.missed.join(" ")}`);
    for (const side of SIDES) {
      const f = `results/${run}/${side}.json`;
      if (!has(f)) continue;
      const r = read(f);
      for (const cut of Object.keys(CUTS)) {
        if (!r[cut]) continue;
        const mine = Object.fromEntries(
          Object.entries(r[cut])
            .filter(([c]) => m.map[c])
            .map(([c, x]) => [m.map[c], x]),
        );
        of[`${side}/${cut}`] ??= {};
        of[`${side}/${cut}`][run] = mine;
        const sum = {
          cases: 0,
          whole: 0,
          right: 0,
          total: 0,
          invented: 0,
          actions: 0,
          actionRight: 0,
          actionWrong: 0,
          actionDone: 0,
          lateWrong: 0,
          dueWrong: 0,
        };
        for (const c of casesAt(cut)) {
          const s = scoreCase(c, CUTS[cut], mine[c.id]);
          sum.cases++;
          for (const k of Object.keys(sum))
            if (k !== "cases" && k !== "whole") sum[k] += Array.isArray(s[k]) ? s[k].length : s[k];
          const bad = [
            ...s.wrong,
            ...s.actionWrong.map((a) => `+${a}`),
            ...s.actionMissing.map((a) => `-${a}`),
            ...s.lateWrong,
          ];
          if (!bad.length) sum.whole++;
          else if (verbose && (!process.argv[3] || process.argv[3] === side))
            console.log(
              `  ${run} ${side} ${cut} ${c.id} ${c.name}: ${[...bad, ...s.dueWrong].join("; ")}`,
            );
        }
        out.sides[`${run}/${side}/${cut}`] = sum;
        console.log(
          `run ${run} ${side.padEnd(7)} ${cut}: ${sum.right} of ${sum.total} right (${pct(sum.right, sum.total)}), invented ${sum.invented}; next steps ${sum.actionRight} of ${sum.actions}, wrong ${sum.actionWrong} (already done ${sum.actionDone}), late wrong ${sum.lateWrong}, due wrong ${sum.dueWrong}; cases without any fault ${sum.whole} of ${sum.cases}`,
        );
      }
      if (has(`results/${run}/cost-${side}.json`))
        out.cost[`${run}/${side}`] = Object.fromEntries(
          Object.entries(read(`results/${run}/cost-${side}.json`)).map(([cut, x]) => [
            cut,
            {
              usd: Object.values(x).reduce((s, y) => s + y.usd, 0),
              sec: Object.values(x).reduce((s, y) => s + y.sec, 0),
            },
          ]),
        );
    }
  }
  for (const [k, r] of Object.entries(of)) {
    if (!r["1"] || !r["2"]) continue;
    let same = 0;
    let all = 0;
    for (const c of Object.keys(r["1"])) {
      if (!r["2"][c]) continue;
      const [s, a] = agreement(r["1"][c], r["2"][c]);
      same += s;
      all += a;
    }
    out.agreement[k] = [same, all];
    console.log(`two runs agree, ${k}: ${same} of ${all} (${pct(same, all)})`);
  }
  for (const [k, x] of Object.entries(out.cost))
    console.log(
      `cost ${k}: ${Object.entries(x)
        .map(([c, y]) => `${c} $${y.usd.toFixed(2)}`)
        .join(", ")}`,
    );
  writeFileSync(join(here, "results/compare.json"), JSON.stringify(out, null, 1));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
