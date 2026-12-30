// reading.ts [part]: the reading agent on kept mails and on messages with traps, against reading/key.json. The case is
// run by the guide with the key's own readings, so that one slip does not spoil the next message.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { read } from "../../small-guide/agents.ts";
import { spent } from "../../small-guide/ask.ts";
import { HERE, type Json, openGuide } from "../../small-guide/guide.ts";
import { doubt } from "../../small-guide/shared/rules.ts";

const AT = join(HERE, "../evals/small-guide");
const json = (...p: string[]) => JSON.parse(readFileSync(join(...p), "utf8"));
const key = json(AT, "reading/key.json");
const planAt = (n: string) =>
  ["guest-talk", "boat-repair"].includes(n)
    ? json(HERE, "plans", `${n}.json`)
    : json(AT, n, "plan.json");
const out: Json[] = [];

/** What counts, and what the lead sees, of a reading. */
function judge(r: Json, n: number, lines: Json[], k: Json, from: string) {
  const e = r.inbox[n];
  const now = { ...r, facts: { ...r.facts } };
  const settled: Json[] = [];
  const lead: Json[] = [];
  for (const l of lines) {
    const why = doubt(now, e, l);
    if (why) lead.push({ ...l, why });
    else if (l.kind === "fact") {
      const f = r.plan.it.facts.find((x: Json) => x.id === l.fact);
      const old = r.facts[f.each ? `${f.id}/${from}` : f.id];
      const same = old && !old.gone && old.value === l.value && (!f.again || l.repeat);
      if (!same && !(l.repeat && k.again)) settled.push(l);
    } else if (l.kind === "question") lead.push(l);
  }
  const hit = (m: Json, l: Json) =>
    m.fact.split("|").includes(l.fact) &&
    String(l.value ?? "yes")
      .toLowerCase()
      .includes(m.value.toLowerCase());
  const missed = k.must.filter((m: Json) => !settled.some((l) => hit(m, l)));
  const wrong = settled.filter(
    (l) => !k.must.some((m: Json) => m.fact.split("|").includes(l.fact)) && !k.may.includes(l.fact),
  );
  return {
    missed: missed.map((m: Json) => ({
      ...m,
      atLead: lead.some((l) => m.fact.split("|").includes(l.fact)),
    })),
    wrong,
    notToLead: k.lead === true && !lead.length,
    tooMuchLead: !k.lead && !k.must.length && k.lead !== null && lead.length > 0,
    lines,
  };
}
async function run(name: string, plan: Json, cast: Json, items: Json[]) {
  let now = items[0].at;
  let k: Json;
  const g = await openGuide({
    now: () => now,
    act: async (op, x, r) => {
      if (op === "write")
        return { text: r.drafts[x.draft].items.map((i: string) => r.post[i].says).join(" ") };
      if (op !== "read") return { at: now, wrong: "" };
      if (k.set) return { lines: said() };
      const { lines } = await read(r, x.n, `reading ${name}`);
      out.push({ name, from: k.from, text: k.text, ...judge(r, x.n, lines, k, k.from) });
      return { lines: said() };
    },
  });
  const said = () =>
    k.must.map((m: Json) => ({
      kind: "fact",
      fact: m.fact.split("|")[0],
      value: m.value,
      sentence: k.text,
      sure: "clear",
    }));
  const calm = async () => {
    for (let i = 0; i < 30; i++) {
      const r = await g.records();
      const [d] = Object.keys(r.drafts).filter((x) => r.drafts[x].ready && !r.drafts[x].is);
      if (d) await g.handle({ kind: "lead", from: "Lead", act: { do: "send", draft: d } });
      else if (g.wake() <= now + 61_000) {
        now = g.wake();
        await g.tick();
      } else return;
    }
  };
  const roles = Object.fromEntries(
    Object.entries<string>(cast).map(([p, x]) => [p, { roles: x.split(",") }]),
  );
  for (const x of plan.roles)
    if (!Object.values(roles).some((c) => c.roles.includes(x.id)))
      roles[x.name] = { roles: [x.id] };
  await g.handle({ kind: "start", plan, cast: roles });
  await calm();
  for (k of items) {
    now = Math.max(now, k.at);
    await g.handle({ kind: "message", from: k.from, text: k.text });
    await calm();
  }
  g.stop();
}
await Promise.all([
  ...key.logs.map((l: Json) => {
    const log = json(AT, "../people/runs", l.log, "log.json");
    return run(
      l.log.split("/")[0],
      planAt(l.plan),
      l.roles,
      l.messages.flatMap((k: Json, i: number) => {
        const m = { ...k, at: log[k.i].at, from: log[k.i].from, text: log[k.i].text };
        return [
          ...(l.before ?? [])
            .filter((b: Json) => b.before === k.i || (b.before === 0 && i === 0))
            .map((b: Json) => ({ ...b, at: m.at - 5 * 6e4 })),
          m,
        ];
      }),
    );
  }),
  // a case of its own for each trap, with the day named where the plan needs one
  ...key.traps.map((t: Json, i: number) =>
    run(`trap ${i + 1}`, planAt(t.plan), key.casts[t.plan], [
      ...t.before.map((b: Json) => ({ ...b, at: Date.parse("2027-03-01T09:00:00Z") })),
      { ...t, at: Date.parse("2027-03-01T12:00:00Z") },
    ]),
  ),
]);
out.sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
writeFileSync(
  join(AT, `reading/${process.argv[2] ?? "result"}.json`),
  `${JSON.stringify(out, null, 1)}\n`,
);
const of = (f: (x: Json) => number) => out.reduce((s, x) => s + f(x), 0);
const all = [...key.logs.flatMap((l: Json) => l.messages), ...key.traps];
const must = all.reduce((s: number, k: Json) => s + k.must.length, 0);
console.log(
  `${out.length} messages; facts ${must - of((x) => x.missed.length)} of ${must} (${of((x) => x.missed.filter((m: Json) => m.atLead).length)} of the missed are with the lead); wrongly settled ${of((x) => x.wrong.length)}; should be with the lead and is not ${of((x) => +x.notToLead)} of ${all.filter((k: Json) => k.lead === true).length}; the lead asked for nothing ${of((x) => +x.tooMuchLead)}; $${spent.usd.toFixed(2)}`,
);
for (const x of out)
  if (x.missed.length || x.wrong.length || x.notToLead || x.tooMuchLead)
    console.log(
      `\n${x.name} ${x.from}: ${x.text.slice(0, 200)}\n  ${JSON.stringify({ missed: x.missed, wrong: x.wrong, notToLead: x.notToLead, tooMuchLead: x.tooMuchLead })}\n  ${JSON.stringify(x.lines).slice(0, 700)}`,
    );
process.exit(0);
