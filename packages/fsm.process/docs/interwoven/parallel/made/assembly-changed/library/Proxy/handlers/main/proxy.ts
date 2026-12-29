import { change } from "../../lib/facts.ts";
import { tell } from "../../lib/mail.ts";

const mine = (ctx, to) => change(ctx, "proxies", ctx.variables.member, to);
const ended = (l, n, at) => l.map((p) => (p.end ? p : { ...p, end: n, endAt: at }));
/** The one place where proxies for the same holder are decided against each other: nobody holds more than two. */
export async function Deciding(ctx) {
  const { member, given } = ctx.variables;
  await mine(ctx, (p = { list: [] }, all) => {
    if (p.decided >= given.n) return p;
    const held = Object.entries(all).filter(([m, o]) => m !== member && o.list.some((x) => x.to === given.to && !x.end)).length;
    if (given.no || held >= 2) return { ...p, decided: given.n };
    return { decided: given.n, list: [...ended(p.list, given.n, given.at), { to: given.to, n: given.n, at: given.at }] };
  });
}
export const TellAccepted = (ctx) => tell(ctx, "mail", ctx.variables.member, "proxy-accepted", null, ctx.variables.seen);
export const TellRefused = (ctx) => tell(ctx, "mail", ctx.variables.member, "proxy-refused", null, ctx.variables.seen);
const end = (ctx) => mine(ctx, (p) => ({ ...p, list: ended(p.list, ctx.variables.seen, ctx.variables.endAt) }));
export const TakeBack = end;
export async function Void(ctx) {
  await end(ctx);
  await tell(ctx, "mail", ctx.variables.member, "proxy-void", null, ctx.variables.seen);
}
export const Leave = end;
