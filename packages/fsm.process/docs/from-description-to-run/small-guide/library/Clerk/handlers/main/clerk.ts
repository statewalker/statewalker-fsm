import { call, change } from "../../lib/facts.ts";
import { load } from "../../lib/records.ts";
import { settle } from "../../lib/rules.ts";

export const Read = (ctx) =>
  void call(ctx, "read", "read", { n: ctx.variables.n }, `read:${ctx.variables.n}`);
export async function Settle(ctx) {
  const { n, lines } = ctx.variables;
  const r = await load(ctx);
  if (!r.inbox[n].settled)
    for (const [file, id, to] of settle(r, n, lines)) await change(ctx, file, id, to);
  await change(ctx, "inbox", n, (e) => ({
    ...e,
    settled: true,
    ...(e.kind === "message" ? { lines } : {}),
  }));
}
