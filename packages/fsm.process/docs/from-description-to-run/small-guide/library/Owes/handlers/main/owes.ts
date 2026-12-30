import { change } from "../../lib/facts.ts";
import { load, once } from "../../lib/records.ts";

export async function Chase(ctx) {
  const { owed: id, nth } = ctx.variables;
  const r = await load(ctx);
  const o = r.owed[id];
  const n = Math.max(...Object.keys(r.inbox).map(Number));
  if (nth <= o.reminders)
    await once(ctx, "post", `${id}.again${nth}`, {
      to: o.who,
      kind: "reminder",
      says: o.what,
      owed: id,
      n,
    });
  else
    await once(ctx, "desk", `${id}.late${nth}`, {
      kind: "late",
      owed: id,
      who: o.who,
      what: o.what,
      why: `no answer from ${o.who}${o.reminders ? `, though reminded` : ""}`,
    });
  // The next limit runs from the moment the reminder is out; with the lead, from what the lead says.
  await change(ctx, "owed", id, (x) =>
    (x.reminded ?? 0) >= nth
      ? x
      : {
          ...x,
          reminded: nth,
          asked: undefined,
          due: undefined,
          after: x.after ?? "1d",
          ...(nth > x.reminders ? { handed: true } : {}),
        },
  );
}
