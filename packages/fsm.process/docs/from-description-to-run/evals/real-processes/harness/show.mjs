#!/usr/bin/env node
// show.mjs <judged.json>…: what a judge found short, one line each
import { readFileSync } from "node:fs";

for (const f of process.argv.slice(2)) {
  const j = JSON.parse(readFileSync(f, "utf8"));
  console.log(
    `# ${f}\nstructure (${j.structure.right}): ${j.structure.participants} — ${j.structure.why}`,
  );
  for (const x of [...j.interactions, ...j.others])
    if (!["kept", "held"].includes(x.verdict))
      console.log(`${x.id} ${x.verdict} [${x.where}] ${x.why}`);
  for (const x of j.open) console.log(`${x.id} ${x.verdict}: ${x.why}`);
  for (const x of j.invented) console.log(`invented (${x.harm}) ${x.what} — ${x.why}`);
  for (const x of j.faults) console.log(`${x.grave ? "GRAVE" : "fault"} [${x.where}] ${x.what}`);
}
