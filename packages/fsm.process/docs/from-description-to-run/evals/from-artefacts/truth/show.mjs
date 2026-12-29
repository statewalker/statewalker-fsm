#!/usr/bin/env node
// show.mjs: the expected state of every case at each moment, to read
import { readFileSync } from "node:fs";
import { CUTS, cases, deviationsAt, expected, known } from "./expected.mjs";

const plan = JSON.parse(readFileSync(`${import.meta.dirname}/plan.json`, "utf8"));
for (const [cut, T] of Object.entries(CUTS)) {
  const on = cases.filter((c) => c.set === "running" && known(c, plan, T));
  console.log(`\n== ${cut} ${T}: ${on.length} cases`);
  for (const c of on) {
    const e = expected(c, T);
    const done = Object.entries(e.items)
      .map(([k, v]) => `${k}=${v.state}`)
      .join(" ");
    console.log(
      `${c.id} ${c.name} [${e.status}] ${done} ${JSON.stringify(e.values)}\n    -> ${e.actions.map((a) => `${a.who}:${a.action} ${a.due}${a.late ? " LATE" : ""}`).join("; ")} (maybe ${[...e.maybe]}) unseen ${e.unseen.map((u) => u.item)} dev ${deviationsAt(c, T).length}`,
    );
  }
}
