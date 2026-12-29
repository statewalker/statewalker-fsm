// The reference against itself, with trouble: the cases, the host and the key hold together. node selftest.mjs <process> [n] [change]
import { casesOf, dropped, load, score } from "./cases.mjs";
import { handlers } from "./runtimes.mjs";

const [name, n = "200", change] = process.argv.slice(2);
const p = await load(name);
const rules = change ? p.CHANGED : undefined;
const cases = await casesOf(p, 1, Number(n), rules);
let bad = 0;
const tags = {};
const ops = {};
for (const c of cases) {
  const r = await score(p, c, handlers(p.reference(rules)));
  for (const t of new Set(c.scenario.tags)) tags[t] = (tags[t] ?? 0) + 1;
  for (const l of new Set(c.want.map((x) => x.key.split(" ").slice(0, 2).join(" "))))
    ops[l] = (ops[l] ?? 0) + 1;
  if (!r.right) {
    bad++;
    if (bad < 6) console.log(JSON.stringify(r, null, 1));
  }
}
console.log({
  dropped,
  cases: cases.length,
  bad,
  events: Math.round(cases.reduce((s, c) => s + c.seen.heard.length, 0) / cases.length),
});
console.log(tags, ops);
