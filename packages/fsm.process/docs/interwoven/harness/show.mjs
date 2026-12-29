#!/usr/bin/env node
// show.mjs <process> <folder> <case id> [change] [word]: one case, what came in, what the reference and the design did.
import { casesOf, load, score } from "./cases.mjs";
import { playCase } from "./host.mjs";
import { design } from "./score.mjs";
import { iso } from "./time.mjs";

const [proc, folder, id, changed, word] = process.argv.slice(2);
const p = await load(proc);
const seed = Number(/\d+/.exec(id)[0]);
const rules = changed === "change" ? p.CHANGED : undefined;
const [c] = await casesOf(p, seed % 2 ? seed : seed - 1, seed % 2 ? 1 : 2, rules).then((l) =>
  l.filter((x) => x.scenario.id === id),
);
const { runtime } = await design(folder);
const seen = await playCase({ play: p.play, silent: p.silent, scenario: c.scenario, runtime });
const r = await score(p, c, runtime);
const line = (who) => (x) => ({ at: x.at, t: `${who} ${x.op} ${JSON.stringify(x.input)}` });
const both = [...c.seen.records.map(line("R")), ...seen.records.map(line(" D"))];
const all = [
  ...seen.heard.map((e) => ({ at: e.at, t: `-> ${e.type} ${JSON.stringify(e.payload)}` })),
  ...both,
].sort((a, b) => a.at - b.at);
for (const x of all) if (!word || x.t.includes(word)) console.log(iso(x.at), x.t.slice(0, 200));
console.log(r.faults, r.broken, r.problems, c.scenario.faults);
