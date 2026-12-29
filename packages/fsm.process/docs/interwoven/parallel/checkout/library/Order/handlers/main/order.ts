import { call, change } from "../../lib/facts.ts";
import { mail } from "../../lib/mail.ts";

const mine = (ctx, to) => change(ctx, "orders", ctx.variables.basket, to);
/** A decision on the order: only from this state, so that the first of two wins. */
const decide = (ctx, from, to) => mine(ctx, (o) => (o.is === from ? { ...o, ...to } : o));
function hold(ctx) {
  const { basket, items, holds } = ctx.variables;
  call(ctx, "hold", "warehouse.hold", { basket, items: items.map(({ sku, qty }) => ({ sku, qty })) }, `hold:${basket}:${holds}`);
}

export const Wished = (ctx) => mine(ctx, () => ({ is: "wished", press: ctx.variables.press, pressedBy: ctx.variables.by }));
export const NotWished = (ctx) => mine(ctx, (o) => (o ? { ...o, is: "none" } : o));
export const Take = (ctx) => change(ctx, "baskets", ctx.variables.basket, (b) => (b?.is ? b : { is: "taken" }));
export const Hold = hold;
export function TellShort(ctx) {
  const { basket, email, holds, missing } = ctx.variables;
  mail(ctx, "mail", email, "goods-short", basket, `${basket}:${holds}`, { missing });
}
export const GiveBack = (ctx) => change(ctx, "baskets", ctx.variables.basket, (b) => (b?.is === "taken" ? {} : b));

export function Money(ctx) {
  const { basket } = ctx.variables;
  for (const nth of [1, 2, 3]) ctx.spawn(`payment-${nth}`, { process: "Payment", parameters: { basket, nth } });
  ctx.spawn("parcel", { process: "Parcel", parameters: { basket } });
}
export async function Paying(ctx) {
  const { email, items, asked = 1 } = ctx.variables;
  const amount = items.reduce((sum, i) => sum + i.qty * i.price, 0);
  await mine(ctx, (o) => (o.is === "wished" ? { is: "paying", email, amount, asked: 1 } : o.is === "paying" ? { ...o, asked } : o));
}
export const LastCall = (ctx) => decide(ctx, "paying", { lastCall: true });
export const CallOff = (ctx) => decide(ctx, "paying", { is: "cancelled" });
export const Drop = (ctx) => decide(ctx, "paying", { is: "dropped" });
export async function Undo(ctx) {
  const { basket, email, hold } = ctx.variables;
  const { is } = JSON.parse((await ctx.shared.read("orders.json")).content)[basket];
  call(ctx, "free", "warehouse.free", { hold }, `free:${hold}`);
  mail(ctx, "mail", email, is === "dropped" ? "order-dropped" : "cancelled", basket, basket);
}
export async function Write(ctx) {
  const { basket, email } = ctx.variables;
  const { amount, paidWith } = JSON.parse((await ctx.shared.read("orders.json")).content)[basket];
  const payment = JSON.parse((await ctx.shared.read("payments.json")).content)[paidWith].id;
  call(ctx, "write", "orders.write", { basket, email, amount, payment }, `order:${basket}`);
}
export async function Confirm(ctx) {
  const { basket, email } = ctx.variables;
  mail(ctx, "mail", email, "order-confirmed", basket, basket);
}
export const Bought = (ctx) => mine(ctx, (o) => ({ ...o, order: ctx.variables.order }));
export const Over = (ctx) => mine(ctx, (o) => ({ ...o, told: true }));
export const HoldAgain = hold;
export const Revive = (ctx) => decide(ctx, "reviving", { is: "paid", told: false });
export const NoGoods = (ctx) => mine(ctx, (o) => (o.is === "reviving" ? { ...o, is: "dropped", noGoods: [...(o.noGoods ?? []), o.paidWith] } : o));
