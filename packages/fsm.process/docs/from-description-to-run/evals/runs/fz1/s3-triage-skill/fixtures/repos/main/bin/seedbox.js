#!/usr/bin/env node
import { frostDay } from "../src/frost.js";
import { packetsNeeded } from "../src/packets.js";
import { byName, bySowingDate } from "../src/sort.js";
import { reminders } from "../src/water.js";
import { seeds } from "../src/seeds.js";

const [command, ...args] = process.argv.slice(2);
if (command === "frost") console.log(frostDay(Number(args[0]), args[1]));
else if (command === "list") {
  const order = args[args.indexOf("--order") + 1] === "sowing" ? bySowingDate : byName;
  for (const s of [...seeds].sort(order)) console.log(`${s.sow}  ${s.name}`);
} else if (command === "packets") console.log(packetsNeeded(Number(args[0])));
else if (command === "water") {
  const beds = args.slice(1).map((a) => ({ crop: a.split(":")[0], bed: a.split(":")[1] }));
  for (const line of reminders(args[0], beds)) console.log(line);
} else {
  console.error("usage: seedbox frost|list|packets|water …");
  process.exitCode = 2;
}
