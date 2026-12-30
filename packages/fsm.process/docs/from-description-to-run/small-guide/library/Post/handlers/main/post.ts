import { call, change } from "../../lib/facts.ts";
import { load, once } from "../../lib/records.ts";
import { foreign } from "../../lib/rules.ts";

const draft = (ctx, to) => change(ctx, "drafts", ctx.variables.draft, to);
export async function Write(ctx) {
  const { draft: id, person, items, hint } = ctx.variables;
  await once(ctx, "drafts", id, { to: person, items, ...(hint ? { hint } : {}) });
  call(ctx, "write", "write", { draft: id }, `write:${id}`);
}
export async function Check(ctx) {
  const { draft: id, text, missing } = ctx.variables;
  const r = await load(ctx);
  const d = r.drafts[id];
  const odd = foreign(text, r, ctx.now());
  await draft(ctx, (x) => ({
    ...x,
    text,
    warnings: [
      ...(odd.length ? [`stands nowhere in the records: ${odd.join(", ")}`] : []),
      ...(missing ? [`the writer does not know: ${missing}`] : []),
    ],
    ...(odd.length && !x.hint ? { is: "again" } : {}),
  }));
  if (d.items.some((i) => r.post[i].final) && !(odd.length && !d.hint))
    call(ctx, "check", "check", { draft: id }, `check:${id}`);
}
export const Lead = (ctx) =>
  draft(ctx, (d) => ({
    ...d,
    ready: true,
    warnings: ctx.variables.found ? [...new Set([...d.warnings, ctx.variables.found])] : d.warnings,
  }));
export const Withdraw = (ctx) => draft(ctx, (d) => (d.is ? d : { ...d, is: "old" }));
export const Send = (ctx) =>
  void call(ctx, "send", "send", { draft: ctx.variables.draft }, `send:${ctx.variables.draft}`);
async function over(ctx, is, mark) {
  const r = await load(ctx);
  const { draft: id, at } = ctx.variables;
  for (const i of r.drafts[id].items) {
    await change(ctx, "post", i, (p) => ({ ...p, [mark]: id }));
    // The limit runs from here, also for a question the lead held back: somebody has to look at it again.
    if (r.post[i].owed)
      await change(ctx, "owed", r.post[i].owed, (o) => (o.asked ? o : { ...o, asked: at }));
  }
  await draft(ctx, (d) => ({ ...d, is, at }));
}
export const Sent = (ctx) => over(ctx, "sent", "sent");
export const Dropped = (ctx) => over(ctx, "dropped", "dropped");
