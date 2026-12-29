import { call, change } from "../../lib/facts.ts";
import { mail } from "../../lib/mail.ts";

const key = ({ variables: { basket, nth } }) => `${basket}-${nth}`;
const mine = (ctx, is) => change(ctx, "payments", key(ctx), (p) => ({ ...p, id: ctx.variables.payment, at: ctx.variables.askedAt, is }));

export function Ask(ctx) {
  const { basket, amount } = ctx.variables;
  call(ctx, "ask", "payments.request", { basket, amount }, `pay:${key(ctx)}`);
}
export const Open = (ctx) => mine(ctx, "open");
export function TellRejected(ctx) {
  const { basket, email, payment } = ctx.variables;
  mail(ctx, "mail", email, "payment-rejected", basket, payment);
}
export const Rejected = (ctx) => mine(ctx, "rejected");
export const Stop = (ctx) => void call(ctx, "stop", "payments.stop", { payment: ctx.variables.payment }, `stop:${ctx.variables.payment}`);
export const Stopped = (ctx) => mine(ctx, "stopped");
/** The one place where money and a cancel, a give-up or other money decide against each other: the first wins. */
export async function Money(ctx) {
  const me = key(ctx);
  const { payment, askedAt, refusedAt = Infinity } = ctx.variables;
  // When we first heard of this money: its notice, or the refusal to stop it. Kept from the first time.
  const said = JSON.parse((await ctx.shared.read("said-payments.json"))?.content ?? "{}")[payment];
  const heardAt = Math.min(said?.confirmedAt ?? Infinity, refusedAt);
  await change(ctx, "payments", me, (p) => ({ heardAt, ...p, id: payment, at: askedAt, is: "confirmed" }));
  await change(ctx, "orders", ctx.variables.basket, (o) => {
    if (o.is === "paying") return { ...o, is: "paid", paidWith: me };
    if (o.is === "dropped" && !o.noGoods?.includes(me)) return { ...o, is: "reviving", paidWith: me };
    return o;
  });
}
export const Taken = (ctx) => mine(ctx, "taken");
export function Refund(ctx) {
  const { basket, amount, email, payment, silent } = ctx.variables;
  call(ctx, "refund", "payments.refund", { payment, amount }, `refund:${payment}`);
  if (!silent) mail(ctx, "mail", email, "money-back", basket, payment);
}
export const Returned = (ctx) => mine(ctx, "returned");
