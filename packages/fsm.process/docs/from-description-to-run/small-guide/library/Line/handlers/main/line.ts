import { change } from "../../lib/facts.ts";
import { load, once } from "../../lib/records.ts";
import { holders, planOf, stageOf } from "../../lib/rules.ts";

const mine = (ctx, to) => change(ctx, "lines", ctx.variables.line, to);
const at = ({ stage, visit = 1, since = 0 }) => ({ stage, visit, since });
export async function Ready(ctx) {
  const plan = planOf(await load(ctx));
  const first = plan?.storylines.find((l) => l.id === ctx.variables.line).stages[0].id;
  await mine(ctx, (l) => ({ ...l, ...at({ stage: first, ...ctx.variables }), is: "waiting" }));
}
export async function Over(ctx) {
  await mine(ctx, (l) => ({ ...l, ...at(ctx.variables), is: "over" }));
}
export async function Open(ctx) {
  const r = await load(ctx);
  const { line } = ctx.variables;
  const { stage: id, visit, since } = r.lines[line];
  const s = stageOf(planOf(r), line, id);
  const n = Math.max(...Object.keys(r.inbox).map(Number));
  const times = (r.lines[line].times?.[id] ?? []).filter((v) => v !== visit).length + 1;
  await mine(ctx, (l) => ({
    ...l,
    stage: id,
    visit,
    since,
    is: "open",
    times: { ...l.times, [id]: [...new Set([...(l.times?.[id] ?? []), visit])] },
  }));
  if (s.rounds && times > s.rounds)
    return once(ctx, "desk", `${line}.${visit}`, {
      kind: "rounds",
      why: `"${s.goal}" has had its ${s.rounds} round(s)`,
      line,
      stage: id,
    });
  const { after, before, by, remind = 1 } = s.limit ?? {};
  for (const who of s.asks ? holders(r, s.asks) : []) {
    const key = `${line}.${visit}.${who}`;
    await once(ctx, "owed", key, {
      who,
      line,
      visit,
      what: s.ask,
      after,
      before,
      by,
      reminders: remind,
    });
    await once(ctx, "post", key, {
      to: who,
      kind: "ask",
      says: s.ask,
      goal: s.goal,
      owed: key,
      n,
      final: s.final,
    });
  }
  for (const [i, t] of (s.tells ?? []).entries())
    for (const to of new Set(t.to.flatMap((role) => holders(r, role))))
      await once(ctx, "post", `${line}.${visit}.tell${i}.${to}`, {
        to,
        kind: "news",
        says: t.what,
        goal: s.goal,
        n,
        final: s.final,
      });
}
